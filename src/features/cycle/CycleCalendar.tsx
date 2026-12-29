import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { FadeInLeft, FadeInRight, useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { Card } from '@/ui/Surface';
import { Press } from '@/ui/Press';
import { Text } from '@/ui/Text';
import { useSpoken, useTr } from '@/lib/i18n';
import { IconButton } from '@/ui/IconButton';
import { ChevronLeft, ChevronRight } from '@/ui/icons';
import { useTheme } from '@/theme/ThemeProvider';
import { addDays, daysInMonth, pad, today } from '@/lib/dates';
import type { CycleState, CycleView } from '@/lib/cycle';
import type { CyclePredictions } from '@/services/endpoints';
import { tap } from '@/lib/haptics';
import { spring } from '@/theme/tokens';

const WEEK = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** Swells once when the day becomes something else: a period day logged, or taken away. */
function Swell({ on, children }: { on: string; children: ReactNode }) {
  const s = useSharedValue(1);
  const still = useReducedMotion();
  const was = useRef(on);
  useEffect(() => {
    if (was.current !== on && !still) s.value = withSequence(withTiming(0.8, { duration: 90 }), withSpring(1, { ...spring.flick, dampingRatio: 0.5 }));
    was.current = on;
  }, [on, s, still]);
  const a = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return <Animated.View style={a}>{children}</Animated.View>;
}

/**
 * Month view. Four things can be true of a day, and each is told apart by
 * shape and lightness as well as colour, so it reads without hue:
 *   period      solid rose        (logged flow, or counted from her last start)
 *   predicted   dashed rose ring  (the server's window, or the local estimate)
 *   fertile     teal wash         (six days; the ovulation day is solid teal)
 *   today       dark ring
 * A small dot marks a day she logged symptoms.
 */
export function CycleCalendar({ cycle, view, ml, onDay, guesses = true }: { cycle: CycleState; view: CycleView; ml?: CyclePredictions; onDay: (date: string) => void; guesses?: boolean }) {
  const tr = useTr();
  const say = useSpoken();
  const { c } = useTheme();
  const t = today();
  const [ty, tm] = t.split('-').map(Number);
  const [ym, setYm] = useState({ y: ty, m: tm - 1 });
  // Which way the next month comes in. Nothing slides the first time.
  const [way, setWay] = useState(0);

  const sets = useMemo(() => {
    const logged = new Set(Object.entries(cycle.loggedDays).filter(([, v]) => v.flow && v.flow !== 'none').map(([k]) => k));
    const predicted = new Set(!guesses ? [] : ml?.ready && ml.predictedDays ? ml.predictedDays : view.predictedDays);
    const fertile = new Set(!guesses ? [] : ml?.ready && ml.fertileDays ? ml.fertileDays : view.fertileDays);
    return { period: new Set([...view.periodDays, ...logged]), predicted, fertile, ovulation: !guesses ? null : ml?.ready ? ml.ovulationDate : view.ovulationDate };
  }, [cycle.loggedDays, view, ml, guesses]);

  const lead = new Date(ym.y, ym.m, 1).getDay();
  const n = daysInMonth(ym.y, ym.m);
  const cells: (string | null)[] = [...Array.from({ length: lead }, () => null), ...Array.from({ length: n }, (_, i) => `${ym.y}-${pad(ym.m + 1)}-${pad(i + 1)}`)];
  while (cells.length % 7) cells.push(null);
  const step = (d: number) => { setWay(d); const x = new Date(ym.y, ym.m + d, 1); setYm({ y: x.getFullYear(), m: x.getMonth() }); };
  // The arrows buzz by themselves, a swipe does not.
  const swiped = (d: number) => { tap(); step(d); };

  // Sideways only, so the page still scrolls under a thumb that starts on the calendar.
  const swipe = Gesture.Pan().activeOffsetX([-18, 18]).failOffsetY([-12, 12]).onEnd((e) => {
    'worklet';
    if (Math.abs(e.translationX) > 48 || Math.abs(e.velocityX) > 500) scheduleOnRN(swiped, e.translationX < 0 ? 1 : -1);
  });

  return (
    <Card padded={false} style={{ paddingHorizontal: 8, paddingTop: 8, paddingBottom: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <IconButton icon={ChevronLeft} label="Previous month" onPress={() => step(-1)} />
        <Text variant="titleSm" accessibilityRole="header">{MONTHS[ym.m]} {ym.y}</Text>
        <IconButton icon={ChevronRight} label="Next month" onPress={() => step(1)} />
      </View>
      <View style={{ flexDirection: 'row' }}>
        {WEEK.map((w) => <Text key={w} variant="labelSm" color="inkSubtle" align="center" style={{ flex: 1, height: 24 }}>{tr(w) === w ? w[0] : tr(w)}</Text>)}
      </View>
      <GestureDetector gesture={swipe}>
      <Animated.View key={`${ym.y}-${ym.m}`} entering={way ? (way > 0 ? FadeInRight : FadeInLeft).duration(240) : undefined} style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {cells.map((date, i) => {
          if (!date) return <View key={i} style={{ width: '14.2857%', height: 46 }} />;
          const isPeriod = sets.period.has(date);
          const isPred = !isPeriod && sets.predicted.has(date);
          const isOv = date === sets.ovulation;
          const isFertile = !isPeriod && sets.fertile.has(date);
          const isToday = date === t;
          const future = date > t;
          const symptoms = cycle.loggedDays[date]?.symptoms?.length;
          const bg = isPeriod ? c.brand : isOv ? c.fertile : isFertile ? c.fertileSoft : 'transparent';
          const fg = isPeriod ? c.onBrand : isOv ? c.onTone : isFertile ? c.fertile : future ? c.ink : c.inkSubtle;
          const d = Number(date.slice(8));
          const status = isPeriod ? 'period' : isOv ? 'ovulation' : isFertile ? 'fertile window' : isPred ? 'predicted period' : '';
          return (
            <Press
              key={date}
              accessibilityRole="button"
              accessibilityLabel={say(`${d} ${MONTHS[ym.m]}${status ? `, ${status}` : ''}${symptoms ? ', symptoms logged' : ''}${isToday ? ', today' : ''}`)}
              onPress={() => { if (!future) { tap(); onDay(date); } }}
              disabled={future}
              style={{ width: '14.2857%', height: 46, alignItems: 'center', justifyContent: 'center' }}
            >
              <Swell on={`${isPeriod}${symptoms ?? 0}`}>
              <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: bg, alignItems: 'center', justifyContent: 'center', borderWidth: isToday ? 2 : isPred ? 1.5 : 0, borderStyle: isPred && !isToday ? 'dashed' : 'solid', borderColor: isToday ? c.ink : c.brand }}>
                <Text variant="body" weight={isPeriod || isOv || isToday ? 'bold' : 'medium'} style={{ color: fg, fontVariant: ['tabular-nums'] }}>{d}</Text>
                {symptoms ? <View style={{ position: 'absolute', bottom: 4, width: 4, height: 4, borderRadius: 2, backgroundColor: isPeriod ? c.onBrand : c.brand }} /> : null}
              </View>
              </Swell>
            </Press>
          );
        })}
      </Animated.View>
      </GestureDetector>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14, paddingHorizontal: 10, paddingTop: 6 }}>
        {[
          { l: 'Period', s: { backgroundColor: c.brand } },
          { l: 'Fertile', s: { backgroundColor: c.fertileSoft, borderWidth: 1.5, borderColor: c.fertile } },
          { l: 'Predicted', s: { borderWidth: 1.5, borderStyle: 'dashed' as const, borderColor: c.brand } },
        ].slice(0, guesses ? 3 : 1).map((x) => (
          <View key={x.l} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <View style={[{ width: 10, height: 10, borderRadius: 5 }, x.s]} />
            <Text variant="labelSm" weight="regular" color="inkMuted">{x.l}</Text>
          </View>
        ))}
      </View>
    </Card>
  );
}

export const nextWindow = (v: CycleView, ml?: CyclePredictions) => ml?.ready && ml.nextPeriod
  ? { start: ml.nextPeriod.windowStart, end: ml.nextPeriod.windowEnd, likely: ml.nextPeriod.likely, personalized: ml.nextPeriod.personalized, confidence: ml.nextPeriod.confidence }
  : v.nextPeriod ? { start: v.nextPeriod, end: addDays(v.nextPeriod, 2), likely: v.nextPeriod, personalized: false, confidence: 'low' as const } : null;
