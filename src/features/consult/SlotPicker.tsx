import { Press } from '@/ui/Press';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import Animated, { FadeIn, useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { ScrollView, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { Text } from '@/ui/Text';
import { EmptyState, Loading } from '@/ui/Feedback';
import { WifiOff } from '@/ui/icons';
import { useTheme } from '@/theme/ThemeProvider';
import { motion, spring } from '@/theme/tokens';
import { doctorApi, type Slot } from '@/services/endpoints';
import { fmt } from '@/lib/dates';
import { indiaToday, minutesOf, startOf } from '@/lib/appointments';
import { tap } from '@/lib/haptics';

const PARTS = [['Morning', 0, 720], ['Afternoon', 720, 1020], ['Evening', 1020, 1441]] as const;

/** A doctor's open times that have not passed, soonest first. */
export function useOpenSlots(doctorId: string) {
  const q = useQuery({ queryKey: ['slots', doctorId], queryFn: () => doctorApi.slots(doctorId), refetchOnMount: 'always' });
  const open = useMemo(() => {
    const now = q.dataUpdatedAt;
    return (q.data ?? []).filter((s) => s.status === 'open' && (startOf(s)?.getTime() ?? 0) > now).sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
  }, [q.data, q.dataUpdatedAt]);
  return { ...q, open };
}

/** The time that was picked swells once and settles, so the eye finds it. */
function Pop({ on, children }: { on: boolean; children: ReactNode }) {
  const s = useSharedValue(1);
  const was = useRef(on);
  useEffect(() => {
    if (on && !was.current) s.value = withSequence(withTiming(1.07, { duration: 110 }), withSpring(1, spring.settle));
    was.current = on;
  }, [on, s]);
  const a = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return <Animated.View style={[{ width: '31.4%', maxWidth: 150 }, a]}>{children}</Animated.View>;
}

/** A strip of days, then that day's times. Used to book and to move a booking. */
export function SlotPicker({ slots, value, onChange, bleed = 0 }: { slots: ReturnType<typeof useOpenSlots>; value: string | null; onChange: (s: Slot | null) => void; bleed?: number }) {
  const { c } = useTheme();
  const [date, setDate] = useState<string | null>(null);
  const dates = [...new Set(slots.open.map((s) => s.date))];
  const day = date && dates.includes(date) ? date : dates[0];
  if (slots.isLoading) return <Loading label="Loading times" />;
  if (slots.isError && !slots.data) return <EmptyState icon={WifiOff} tone="error" title="Times couldn't load" body="Check your connection and try again." action="Try again" onAction={() => void slots.refetch()} />;
  if (!dates.length) return <EmptyState title="No open times right now" body="This doctor has not published new times. Check back soon, or try another doctor." />;
  const now = slots.open.filter((s) => s.date === day);
  return (
    <View style={{ gap: 16 }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -bleed }} contentContainerStyle={{ paddingHorizontal: bleed, gap: 8 }}>
        {dates.map((d) => {
          const on = d === day; const n = slots.open.filter((s) => s.date === d).length;
          return (
            <Press key={d} accessibilityRole="button" accessibilityLabel={`${fmt(d, { weekday: 'long', day: 'numeric', month: 'long' })}, ${n} times`} accessibilityState={{ selected: on }} onPress={() => { tap(); setDate(d); onChange(null); }}
              style={{ minWidth: 60, minHeight: 72, paddingHorizontal: 8, borderRadius: 16, borderWidth: 1.5, borderColor: on ? c.brand : c.borderStrong, backgroundColor: on ? c.brand : c.surface, alignItems: 'center', justifyContent: 'center', gap: 1 }}>
              <Text variant="labelSm" weight="semi" style={{ color: on ? c.onBrand : c.inkMuted }}>{d === indiaToday() ? 'Today' : fmt(d, { weekday: 'short' })}</Text>
              <Text variant="title" style={{ color: on ? c.onBrand : c.ink }}>{fmt(d, { day: 'numeric' })}</Text>
              <Text variant="labelSm" weight="regular" style={{ color: on ? c.onBrand : c.inkMuted }}>{fmt(d, { month: 'short' })}</Text>
            </Press>
          );
        })}
      </ScrollView>
      {PARTS.map(([name, from, to]) => {
        const items = now.filter((s) => { const m = minutesOf(s.time) ?? 0; return m >= from && m < to; });
        return items.length ? (
          <Animated.View key={`${day}${name}`} entering={FadeIn.duration(motion.base)} style={{ gap: 8 }}>
            <Text variant="label" weight="semi" color="inkMuted">{name}</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {items.map((s) => {
                const on = s.id === value;
                return (
                  <Pop key={s.id} on={on}><Press accessibilityRole="button" accessibilityLabel={`${s.time} on ${fmt(s.date, { weekday: 'long', day: 'numeric', month: 'long' })}`} accessibilityState={{ selected: on }} onPress={() => { tap(); onChange(on ? null : s); }}
                    style={{ minHeight: 48, borderRadius: 14, borderWidth: 1.5, borderColor: on ? c.brand : c.borderStrong, backgroundColor: on ? c.brandSoft : c.surface, alignItems: 'center', justifyContent: 'center' }}>
                    <Text variant="label" weight={on ? 'bold' : 'semi'} color={on ? 'onBrandSoft' : 'ink'}>{s.time.toLowerCase()}</Text>
                  </Press></Pop>
                );
              })}
            </View>
          </Animated.View>
        ) : null;
      })}
    </View>
  );
}
