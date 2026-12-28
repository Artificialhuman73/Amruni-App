import { useMemo } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { Text } from '@/ui/Text';
import { Button } from '@/ui/Button';
import { Press } from '@/ui/Press';
import { Card } from '@/ui/Surface';
import { MoodMark } from '@/ui/bloom/MoodMark';
import { useMoods } from '@/features/queries';
import { fmt, today } from '@/lib/dates';
import { useTheme } from '@/theme/ThemeProvider';
import { MoodRibbon } from './charts';
import { lastDates, moodDays } from './summary';

/** The mood log inside Track: log it here, see thirty days, open the whole story. */
export function MoodLogSection() {
  const router = useRouter();
  const { c } = useTheme();
  const q = useMoods(31);
  const now = today();
  const days = useMemo(() => moodDays(q.data ?? [], lastDates(now, 30)), [q.data, now]);
  const logged = days.filter((d) => d.logs.length).length;
  const sum = days[29].logs.find((l) => l.scope === 'day');
  const log = (scope: 'moment' | 'day') => router.push({ pathname: '/mood', params: { scope } });
  const Pick = (label: string, value: number, scope: 'moment' | 'day') => (
    <Press key={scope} accessibilityRole="button" onPress={() => log(scope)} android_ripple={{ color: c.brandWash }}
      style={{ flex: 1, minHeight: 56, borderRadius: 16, borderWidth: 1, borderColor: c.border, backgroundColor: c.surface, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 8 }}>
      <MoodMark value={value} size={26} /><Text variant="label" weight="bold" style={{ flex: 1 }}>{label}</Text>
    </Press>
  );
  return (
    <View style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ flex: 1 }}>
          <Text variant="title" accessibilityRole="header">Your moods</Text>
          {logged ? <Text variant="bodySm" color="inkMuted">{`${logged} of the last 30 days logged`}</Text> : null}
        </View>
        {logged ? <Button label="Week and month" variant="text" size="sm" onPress={() => router.push('/moods')} /> : null}
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}>{Pick('Right now', 2, 'moment')}{Pick(sum ? 'Change today' : 'How was today', sum?.valence ?? 0, 'day')}</View>
      {logged ? (
        <Card padded={16} onPress={() => router.push('/moods')} label={`Your moods over 30 days, ${logged} logged. Open week and month.`}>
          <MoodRibbon days={days} />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 }}><Text variant="bodySm" color="inkMuted">{fmt(days[0].date)}</Text><Text variant="bodySm" color="inkMuted">Today</Text></View>
        </Card>
      ) : <Text variant="body" color="inkMuted">Log how you feel and your last thirty days build up here.</Text>}
    </View>
  );
}
