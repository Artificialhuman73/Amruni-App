import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Page, Section } from '@/ui/Page';
import { Group } from '@/ui/Surface';
import { Chip } from '@/ui/Controls';
import { OfflineBanner } from '@/ui/Feedback';
import { LinkRow } from '@/ui/Rows';
import { FOCUS } from '@/data/focus';
import { useReading } from '@/features/learn/reading';
import { useWho } from '@/lib/who';
import { GUTTER } from '@/theme/tokens';
import { fmt } from '@/lib/dates';

export default function Learn() {
  const router = useRouter();
  const who = useWho();
  const { all, refetch } = useReading();
  const [topic, setTopic] = useState('All');
  const topics = ['All', ...new Set(all.map((x) => x.topic))];
  const shown = topic === 'All' ? all : all.filter((x) => x.topic === topic);
  return (
    <Page title="Learn" intro="Short reading in plain words." onRefresh={refetch}>
      <OfflineBanner />
      {who.cycles ? <Section title="Start here"><Group>{FOCUS.map((f, i) => <LinkRow key={f.id} title={f.title} value={f.card} onPress={() => router.push({ pathname: '/focus/[id]', params: { id: f.id } })} last={i === FOCUS.length - 1} />)}</Group></Section> : null}
      <View style={{ gap: 12 }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -GUTTER }} contentContainerStyle={{ paddingHorizontal: GUTTER, gap: 8 }}>{topics.map((t) => <Chip key={t} kind="filter" label={t} selected={t === topic} onPress={() => setTopic(t)} />)}</ScrollView>
        <Group>{shown.map((x, i) => <LinkRow key={x.id} title={x.title} value={[x.minutes ? `${x.minutes} min` : null, x.reviewer ? `Reviewed by ${x.reviewer}${x.reviewedOn ? `, ${fmt(x.reviewedOn, { month: 'short', year: 'numeric' })}` : ''}` : x.summary].filter(Boolean).join(' · ')} onPress={() => router.push({ pathname: '/learn/[id]', params: { id: x.id } })} last={i === shown.length - 1} />)}</Group>
      </View>
    </Page>
  );
}
