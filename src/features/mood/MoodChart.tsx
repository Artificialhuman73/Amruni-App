import { useMemo, useState } from 'react';
import { Pressable, View, type LayoutChangeEvent } from 'react-native';
import { Card } from '@/ui/Surface';
import { Text } from '@/ui/Text';
import { Segmented } from '@/ui/Controls';
import { Skeleton } from '@/ui/Feedback';
import { useTheme } from '@/theme/ThemeProvider';
import { BANDS } from '@/ui/bloom/bloomMath';
import { useMoods } from '@/features/queries';
import { addDays, fmt, timeLabel, today } from '@/lib/dates';
import type { CycleView } from '@/lib/cycle';
import { tap } from '@/lib/haptics';

const H = 190;
const PAD_Y = 14;

/**
 * Her moods over 7, 30 or 90 days. Each log is a dot coloured by the state it
 * named (the same colours as the bloom); behind them, the shaded columns show
 * her period and fertile window, so "lower in the days before my period" is
 * visible, not stated. Tap the chart and it lands on the nearest day.
 */
export function MoodChart({ view }: { view: CycleView }) {
  const { c } = useTheme();
  const [range, setRange] = useState<7 | 30 | 90>(30);
  const [w, setW] = useState(300);
  const [picked, setPicked] = useState<string | null>(null);
  const { data, isLoading } = useMoods(range);

  const days = useMemo(() => Array.from({ length: range }, (_, i) => addDays(today(), -(range - 1 - i))), [range]);
  const colW = w / range;
  const x = (i: number) => i * colW + colW / 2;
  const y = (v: number) => PAD_Y + ((3 - v) / 6) * (H - 2 * PAD_Y - 18);
  const byDay = useMemo(() => {
    const m = new Map<string, NonNullable<typeof data>>();
    (data ?? []).forEach((l) => { const arr = m.get(l.date) ?? []; arr.push(l); m.set(l.date, arr); });
    return m;
  }, [data]);

  const period = new Set(view.periodDays), fertile = new Set(view.fertileDays);
  const dot = range === 90 ? 6 : range === 30 ? 9 : 12;
  const pickedLogs = picked ? byDay.get(picked) ?? [] : [];

  const onTap = (e: { nativeEvent: { locationX: number } }) => {
    const i = Math.max(0, Math.min(range - 1, Math.floor(e.nativeEvent.locationX / colW)));
    tap(); setPicked(days[i]);
  };

  return (
    <View style={{ gap: 12 }}>
      <Segmented value={String(range) as '7' | '30' | '90'} onChange={(v) => { setRange(Number(v) as 7 | 30 | 90); setPicked(null); }} label="Time range"
        options={[{ id: '7', label: '7 days' }, { id: '30', label: '30 days' }, { id: '90', label: '90 days' }]} />
      <Card padded={false} style={{ padding: 10 }}>
        {isLoading ? <Skeleton h={H} r={12} /> : (
          <Pressable accessibilityRole="image" accessibilityLabel={`Your moods over the last ${range} days. ${(data ?? []).length} logged.`} onPress={onTap}
            onLayout={(e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width)} style={{ height: H }}>
            {days.map((d, i) => (period.has(d) || fertile.has(d)) ? (
              <View key={d} style={{ position: 'absolute', left: i * colW - 0.25, width: colW + 0.5, top: 0, bottom: 18, backgroundColor: period.has(d) ? c.brandSoft : c.fertileSoft, opacity: 0.9 }} />
            ) : null)}
            <View style={{ position: 'absolute', left: 0, right: 0, top: y(0), borderTopWidth: 1, borderTopColor: c.borderStrong, borderStyle: 'dashed' }} />
            {picked ? <View style={{ position: 'absolute', left: x(days.indexOf(picked)) - 1, top: 0, bottom: 18, width: 2, backgroundColor: c.ink, opacity: 0.25 }} /> : null}
            {(data ?? []).map((l) => {
              const i = days.indexOf(l.date);
              if (i < 0) return null;
              const band = BANDS[String(Math.max(-3, Math.min(3, Math.round(l.valence))))];
              return <View key={String(l.id)} style={{ position: 'absolute', left: x(i) - dot / 2, top: y(l.intensity ?? l.valence) - dot / 2, width: dot, height: dot, borderRadius: dot / 2, backgroundColor: band.core, borderWidth: 1, borderColor: '#FFFFFF' }} />;
            })}
            <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text variant="labelSm" weight="regular" color="inkSubtle" style={{ fontSize: 11 }}>{fmt(days[0])}</Text>
              <Text variant="labelSm" weight="regular" color="inkSubtle" style={{ fontSize: 11 }}>{fmt(days[Math.floor(range / 2)])}</Text>
              <Text variant="labelSm" weight="regular" color="inkSubtle" style={{ fontSize: 11 }}>Today</Text>
            </View>
          </Pressable>
        )}
        <View style={{ flexDirection: 'row', gap: 14, paddingTop: 10, paddingHorizontal: 4 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><View style={{ width: 12, height: 12, borderRadius: 3, backgroundColor: c.brandSoft }} /><Text variant="labelSm" weight="regular" color="inkMuted">Period</Text></View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><View style={{ width: 12, height: 12, borderRadius: 3, backgroundColor: c.fertileSoft }} /><Text variant="labelSm" weight="regular" color="inkMuted">Fertile window</Text></View>
        </View>
      </Card>
      {picked ? (
        <Card padded={14}>
          <Text variant="label" weight="bold">{fmt(picked, { weekday: 'long', day: 'numeric', month: 'long' })}</Text>
          {pickedLogs.length ? pickedLogs.map((l) => (
            <Text key={String(l.id)} variant="bodySm" color="inkMuted" style={{ marginTop: 4 }}>
              {timeLabel(l.loggedAt)} · {l.words?.length ? l.words.join(', ') : BANDS[String(Math.round(l.valence))].label}{l.factors?.length ? ` · ${l.factors.join(', ')}` : ''}
            </Text>
          )) : <Text variant="bodySm" color="inkSubtle" style={{ marginTop: 4 }}>Nothing logged.</Text>}
        </Card>
      ) : <Text variant="bodySm" color="inkSubtle">Tap any day to see what you logged.</Text>}
    </View>
  );
}
