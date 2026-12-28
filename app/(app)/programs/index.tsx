import { useLayout } from '@/ui/layout';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { Page, Section } from '@/ui/Page';
import { Text } from '@/ui/Text';
import { Card } from '@/ui/Surface';
import { ProgressBar, Skeleton } from '@/ui/Feedback';
import { PROGRAMS, type Program } from '@/data/programs';
import { planCovers } from '@/data/plans';
import { useMyPrograms, useSubscription } from '@/features/queries';
import { useProgramDays } from '@/features/programs/days';
import { rupees } from '@/lib/specialty';
import { useWho } from '@/lib/who';
import { useApp } from '@/store/app';

const FIRST: Record<string, string[]> = { postnatal: ['new-mother', 'postnatal-recovery'], perimenopause: ['menopause-21'], menopause: ['menopause-21'], ageing: ['healthy-ageing'], adolescence: ['student-mind'], youth: ['student-mind'] };
export default function Programs() {
  const router = useRouter();
  const { expanded } = useLayout();
  const who = useWho();
  const stage = useApp((s) => s.prefs.stage);
  const mine = useMyPrograms(); const plan = useSubscription();
  const days = useProgramDays('');
  const joined = new Set((mine.data ?? []).map((m) => m.programId));
  const first = FIRST[stage ?? ''] ?? [];
  const rest = PROGRAMS.filter((p) => !joined.has(p.id) && (!p.cycles || who.cycles)).sort((a, b) => Number(first.includes(b.id)) - Number(first.includes(a.id)));
  const price = (p: Program) => (!p.price ? 'Free' : planCovers(plan.data?.planId, p.id) ? 'In your plan' : rupees(p.price));
  const open = (id: string) => router.push({ pathname: '/programs/[id]', params: { id } });
  return (
    <Page wide title="Guided programs" intro="One small thing a day. Miss a day and it waits for you." onRefresh={() => Promise.all([mine.refetch(), plan.refetch()])}>
      {mine.isLoading ? <Skeleton h={100} r={18} /> : joined.size ? (
        <Section title="Yours">
          <View style={{ gap: 12 }}>{PROGRAMS.filter((p) => joined.has(p.id)).map((p) => { const n = Math.min(p.days, days.all[p.id]?.length ?? 0); return (
            <Card key={p.id} padded={16} onPress={() => open(p.id)} label={`${p.name}, ${n} of ${p.days} days done`}>
              <Text variant="titleSm">{p.name}</Text>
              <View style={{ flexDirection: 'row', marginTop: 12, marginBottom: 8 }}><ProgressBar value={n / p.days} /></View>
              <Text variant="bodySm" color="inkMuted">{n >= p.days ? 'Finished. Well done.' : `Day ${n + 1} of ${p.days}`}</Text>
            </Card>); })}</View>
        </Section>
      ) : null}
      <View style={{ gap: 12, flexDirection: 'row', flexWrap: 'wrap' }}>
        {rest.map((p) => (
          <View key={p.id} style={{ width: expanded ? '49%' : '100%' }}><Card padded={16} onPress={() => open(p.id)} label={`${p.name}. ${p.line}. ${p.days} days, ${price(p)}`}>
            <View style={{ flexDirection: 'row', gap: 14 }}>
              <View style={{ flex: 1, gap: 2 }}><Text variant="titleSm">{p.name}</Text><Text variant="body" color="inkMuted">{p.line}</Text><Text variant="bodySm" color="inkMuted">{p.for}</Text></View>
              <View style={{ alignItems: 'flex-end' }}><Text variant="body" weight="bold">{price(p)}</Text><Text variant="bodySm" color="inkMuted">{`${p.days} days`}</Text></View>
            </View>
          </Card></View>
        ))}
      </View>
    </Page>
  );
}
