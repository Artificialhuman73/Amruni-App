import { useEffect, useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Stop } from 'react-native-svg';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { Press } from '@/ui/Press';
import { Text } from '@/ui/Text';
import { MoodMark } from '@/ui/bloom/MoodMark';
import { BANDS, labelOf } from '@/ui/bloom/bloomMath';
import { fmt, dayNum, today } from '@/lib/dates';
import { tap } from '@/lib/haptics';
import { motion } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';
import type { MoodDay } from './summary';

export const coreOf = (v: number) => BANDS[String(Math.max(-3, Math.min(3, Math.round(v))))].core;
/** The lowest mood still stands up from the floor, so it is not mistaken for a day with nothing logged. */
const part = (v: number) => 0.16 + ((v + 3) / 6) * 0.84;
const say = (d: MoodDay) => `${fmt(d.date, { weekday: 'long', day: 'numeric', month: 'long' })}. ${d.value === null ? 'Nothing logged' : labelOf(d.value)}`;

function Column({ share, color, i, radius, minWidth }: { share: number; color: string; i: number; radius: number; minWidth?: number }) {
  const reduce = useReducedMotion();
  const h = useSharedValue(reduce ? share : 0);
  useEffect(() => { h.value = withDelay(reduce ? 0 : Math.min(i * 14, 320), withTiming(share, { duration: reduce ? 0 : 480, easing: motion.expo })); }, [share, i, reduce, h]);
  const a = useAnimatedStyle(() => ({ height: `${h.value * 100}%` }));
  return <Animated.View style={[{ width: '100%', minWidth, borderRadius: radius, backgroundColor: color }, a]} />;
}

/** Thirty days at a glance: height is the mood, colour says it again. */
export function MoodRibbon({ days, height = 84 }: { days: MoodDay[]; height?: number }) {
  const { c } = useTheme();
  return (
    <View style={{ height, flexDirection: 'row', alignItems: 'flex-end', gap: 3 }}>
      {days.map((d, i) => <View key={d.date} style={{ flex: 1, height: '100%', justifyContent: 'flex-end', alignItems: 'center' }}>
        {d.value === null ? <View style={{ width: '100%', height: 4, borderRadius: 2, backgroundColor: c.border }} /> : <Column share={part(d.value)} color={coreOf(d.value)} i={i} radius={4} />}
      </View>)}
    </View>
  );
}

type Pick = { days: MoodDay[]; picked: string | null; onPick: (d: string) => void };

export function WeekChart({ days, picked, onPick }: Pick) {
  const { c } = useTheme();
  const now = today();
  return (
    <View style={{ flexDirection: 'row', gap: 6 }}>
      {days.map((d, i) => {
        const on = picked === d.date; const later = d.date > now;
        return (
          <Press key={d.date} disabled={later} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={say(d)} onPress={() => { tap(); onPick(d.date); }}
            style={{ flex: 1, alignItems: 'center', gap: 8, paddingVertical: 8, borderRadius: 16, backgroundColor: on ? c.surface2 : 'transparent' }}>
            <View style={{ height: 148, width: 22, justifyContent: 'flex-end', alignItems: 'center' }}>
              {d.value === null ? <View style={{ width: 22, height: 6, borderRadius: 3, backgroundColor: later ? 'transparent' : c.border }} /> : <Column share={part(d.value)} color={coreOf(d.value)} i={i * 4} radius={11} />}
            </View>
            <MoodMark value={d.value} size={24} color={d.value === null ? (later ? 'transparent' : c.borderStrong) : undefined} />
            <Text variant="labelSm" maxFontSizeMultiplier={1.25} weight={d.date === now ? 'bold' : 'medium'} color={d.date === now ? 'brand' : 'inkMuted'}>{fmt(d.date, { weekday: 'narrow' })}</Text>
          </Press>
        );
      })}
    </View>
  );
}

export function MonthGrid({ days, picked, onPick }: Pick) {
  const { c } = useTheme();
  const now = today();
  const lead = (dayNum(days[0].date) + 3) % 7;
  const cells: (MoodDay | null)[] = [...Array.from({ length: lead }, () => null), ...days];
  while (cells.length % 7) cells.push(null);
  return (
    <View style={{ gap: 4 }}>
      <View style={{ flexDirection: 'row' }} importantForAccessibility="no-hide-descendants">
        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => <Text key={i} variant="labelSm" color="inkMuted" align="center" maxFontSizeMultiplier={1.25} style={{ flex: 1 }}>{d}</Text>)}
      </View>
      {Array.from({ length: cells.length / 7 }, (_, r) => (
        <View key={r} style={{ flexDirection: 'row' }}>
          {cells.slice(r * 7, r * 7 + 7).map((d, i) => d ? (
            <Press key={d.date} disabled={d.date > now} accessibilityRole="button" accessibilityState={{ selected: picked === d.date }} accessibilityLabel={say(d)} onPress={() => { tap(); onPick(d.date); }}
              style={{ flex: 1, alignItems: 'center', gap: 1, paddingVertical: 5, borderRadius: 14, backgroundColor: picked === d.date ? c.surface2 : 'transparent' }}>
              <View style={{ height: 32, justifyContent: 'center' }}>{d.value === null ? <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: d.date > now ? 'transparent' : c.border }} /> : <MoodMark value={d.value} size={31} />}</View>
              <Text variant="labelSm" maxFontSizeMultiplier={1.15} weight={d.date === now ? 'bold' : 'regular'} color={d.date === now ? 'brand' : d.date > now ? 'inkSubtle' : 'inkMuted'}>{Number(d.date.slice(8))}</Text>
            </Press>
          ) : <View key={i} style={{ flex: 1 }} />)}
        </View>
      ))}
    </View>
  );
}

/**
 * One line for three months. Solid between days logged one after the other;
 * dashed across the gaps, because that part joins two real days and is not a
 * claim about the mood between them.
 */
export function TrendLine({ days, shade, picked, onPick }: Pick & { shade?: Set<string> }) {
  const { c } = useTheme();
  const [w, setW] = useState(0);
  const H = 184; const pad = 8;
  const x = (i: number) => pad + (i / Math.max(1, days.length - 1)) * (w - 2 * pad);
  const y = (v: number) => pad + ((3 - v) / 6) * (H - 2 * pad);
  const pts = useMemo(() => days.map((d, i) => ({ i, d, v: d.value })).filter((p): p is { i: number; d: MoodDay; v: number } => p.v !== null), [days]);
  const curve = (a: { i: number; v: number }, b: { i: number; v: number }) => { const m = (x(a.i) + x(b.i)) / 2; return `C${m} ${y(a.v)} ${m} ${y(b.v)} ${x(b.i)} ${y(b.v)}`; };
  const area = pts.length > 1 ? `M${x(pts[0].i)} ${H} L${x(pts[0].i)} ${y(pts[0].v)} ${pts.slice(1).map((p, k) => curve(pts[k], p)).join(' ')} L${x(pts[pts.length - 1].i)} ${H} Z` : '';
  const at = picked ? days.findIndex((d) => d.date === picked) : -1;
  return (
    <View>
      <Pressable accessibilityRole="image" accessibilityLabel={`Your moods over ${days.length} days. ${pts.length} days logged.`} onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ height: H }}
        onPress={(e) => { if (!pts.length || !w) return; const i = ((e.nativeEvent.locationX - pad) / (w - 2 * pad)) * (days.length - 1); const near = pts.reduce((a, b) => (Math.abs(b.i - i) < Math.abs(a.i - i) ? b : a)); tap(); onPick(near.d.date); }}>
        {w ? (
          <Svg width={w} height={H}>
            <Defs><LinearGradient id="mood" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={c.brand} stopOpacity={0.16} /><Stop offset="1" stopColor={c.brand} stopOpacity={0} /></LinearGradient></Defs>
            {shade ? days.map((d, i) => (shade.has(d.date) ? <Line key={d.date} x1={x(i)} x2={x(i)} y1={0} y2={H} stroke={c.brandSoft} strokeWidth={(w - 2 * pad) / days.length + 0.6} /> : null)) : null}
            <Line x1={pad} x2={w - pad} y1={y(0)} y2={y(0)} stroke={c.borderStrong} strokeDasharray="3 5" />
            {area ? <Path d={area} fill="url(#mood)" /> : null}
            {pts.slice(1).map((p, k) => { const a = pts[k]; const gap = p.i - a.i > 1; return <Path key={p.i} d={`M${x(a.i)} ${y(a.v)} ${curve(a, p)}`} stroke={c.brand} strokeOpacity={gap ? 0.35 : 0.9} strokeWidth={2} strokeDasharray={gap ? '3 5' : undefined} fill="none" /> ; })}
            {at >= 0 ? <Line x1={x(at)} x2={x(at)} y1={0} y2={H} stroke={c.ink} strokeOpacity={0.3} /> : null}
            {pts.map((p) => <Circle key={p.i} cx={x(p.i)} cy={y(p.v)} r={p.d.date === picked ? 6 : 4} fill={coreOf(p.v)} stroke={c.surface} strokeWidth={1.5} />)}
          </Svg>
        ) : null}
      </Pressable>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 }}><Text variant="bodySm" color="inkMuted">{fmt(days[0].date)}</Text><Text variant="bodySm" color="inkMuted">Today</Text></View>
    </View>
  );
}
