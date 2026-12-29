import { useMemo, useState } from 'react';
import { RefreshControl, SectionList, View } from 'react-native';
import { useRouter } from 'expo-router';
import { AppBar, Screen } from '@/ui/Screen';
import { Text } from '@/ui/Text';
import { Button } from '@/ui/Button';
import { Press } from '@/ui/Press';
import { Field } from '@/ui/Controls';
import { EmptyState, OfflineBanner, Skeleton } from '@/ui/Feedback';
import { FileText, Globe, NotebookPen, Search } from '@/ui/icons';
import { MoodMark } from '@/ui/bloom/MoodMark';
import { labelOf } from '@/ui/bloom/bloomMath';
import { useCommunityTags, useJournal } from '@/features/queries';
import { tagLabel } from '@/features/community/tags';
import { NudgeOffer } from '@/features/journal/NudgeOffer';
import { SkyThumb } from '@/features/journal/SkyCard';
import { PROSE } from '@/features/journal/type';
import type { JournalEntry } from '@/services/endpoints';
import { fmt, monthYear } from '@/lib/dates';
import { useDay } from '@/lib/useDay';
import { usePrivateScreen } from '@/lib/privacy';
import { useTheme } from '@/theme/ThemeProvider';

const leadOf = (e: JournalEntry) => (e.mood ? e.mood.word || labelOf(e.mood.valence) : null);

function Row({ entry, labels, onPress }: { entry: JournalEntry; labels: Record<string, string>; onPress: () => void }) {
  const { c } = useTheme();
  const lead = leadOf(entry);
  const more = (entry.mood?.words?.length ?? 0) - 1;
  const date = fmt(entry.date, { weekday: 'short', day: 'numeric' });
  return (
    <Press onPress={onPress} accessibilityRole="button" accessibilityLabel={`${fmt(entry.date, { weekday: 'long', day: 'numeric', month: 'long' })}. ${lead ? `${lead}. ` : ''}${entry.text.slice(0, 120)}`}
      android_ripple={{ color: c.brandWash }} style={{ flexDirection: 'row', gap: 14, paddingVertical: 16, paddingRight: 6, borderBottomWidth: 1, borderBottomColor: c.divider }}>
      <View style={{ paddingTop: 1 }}><MoodMark value={entry.mood?.intensity ?? entry.mood?.valence ?? null} size={26} /></View>
      <View style={{ flex: 1, gap: 4 }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
          <Text variant="label" weight="bold">{date}</Text>
          <Text variant="bodySm" color="inkMuted" numberOfLines={1} style={{ flex: 1 }}>{lead ? `${lead}${more > 0 ? ` +${more}` : ''}` : ''}</Text>
          {entry.bringToAppointment ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><FileText size={13} color={c.brand} /><Text variant="labelSm" color="brand">For my doctor</Text></View> : null}
          {entry.sharedAsPostId ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><Globe size={13} color={c.inkMuted} /><Text variant="labelSm" color="inkMuted">Shared</Text></View> : null}
        </View>
        <Text numberOfLines={2} style={[PROSE, { fontSize: 16, lineHeight: 25, color: c.ink }]} asIs>{entry.text}</Text>
        {entry.tags.length ? <Text variant="bodySm" color="inkSubtle" numberOfLines={1}>{entry.tags.map((t) => tagLabel(t, labels[t])).join(' · ')}</Text> : null}
      </View>
      {entry.context?.weather ? <SkyThumb weather={entry.context.weather} /> : null}
    </Press>
  );
}

export default function Journal() {
  usePrivateScreen();
  const router = useRouter();
  const { c } = useTheme();
  const q = useJournal();
  const day = useDay();
  const tags = useCommunityTags();
  const [find, setFind] = useState('');
  const [pulling, setPulling] = useState(false);
  const labels = useMemo(() => Object.fromEntries((tags.data ?? []).map((t) => [t.id, t.label])), [tags.data]);
  const sections = useMemo(() => {
    const t = find.trim().toLowerCase();
    const out: { title: string; data: JournalEntry[] }[] = [];
    const hit = (e: JournalEntry) => !t || `${e.text} ${leadOf(e) ?? ''} ${e.tags.map((x) => tagLabel(x, labels[x])).join(' ')}`.toLowerCase().includes(t);
    const sorted = [...(q.data ?? [])].filter(hit).sort((a, b) => (a.date === b.date ? ((a.createdAt ?? '') < (b.createdAt ?? '') ? 1 : -1) : a.date < b.date ? 1 : -1));
    for (const e of sorted) {
      const title = monthYear(e.date); const last = out[out.length - 1];
      if (last?.title === title) last.data.push(e); else out.push({ title, data: [e] });
    }
    return out;
  }, [q.data, find, labels]);

  const write = () => router.push('/journal/write');
  const any = !!q.data?.length;
  const wroteToday = q.data?.some((e) => e.date === day);

  return (
    <Screen scroll={false} footer={any ? <Button label={wroteToday ? 'Write again' : 'Write today'} icon={NotebookPen} onPress={write} /> : undefined}>
      <AppBar />
      <SectionList
        sections={sections} keyExtractor={(e) => e.id} stickySectionHeadersEnabled={false} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: 24, flexGrow: 1 }}
        refreshControl={<RefreshControl refreshing={pulling} tintColor={c.brand} colors={[c.brand]} onRefresh={async () => { setPulling(true); await q.refetch(); setPulling(false); }} />}
        ListHeaderComponent={
          <View style={{ gap: 14, paddingTop: 4, paddingBottom: 4 }}>
            <View style={{ gap: 6 }}>
              <Text variant="headline" accessibilityRole="header">My journal</Text>
              <Text variant="body" color="inkMuted">Private to you. A doctor only sees an entry if you mark it for them.</Text>
            </View>
            <OfflineBanner />
            {(q.data?.length ?? 0) > 5 ? <Field value={find} onChangeText={setFind} placeholder="Search your words" accessibilityLabel="Search journal" prefix={<Search size={18} color={c.inkSubtle} />} height={48} /> : null}
            {any ? <NudgeOffer /> : null}
          </View>
        }
        renderSectionHeader={({ section }) => <Text variant="titleSm" color="inkMuted" accessibilityRole="header" style={{ marginTop: 22, marginBottom: 2 }}>{section.title}</Text>}
        renderItem={({ item }) => <Row entry={item} labels={labels} onPress={() => router.push({ pathname: '/journal/[id]', params: { id: item.id } })} />}
        ListEmptyComponent={
          q.isLoading ? <View style={{ gap: 14, paddingTop: 20 }}><Skeleton h={86} r={14} /><Skeleton h={86} r={14} /><Skeleton h={86} r={14} /></View>
            : q.isError ? <EmptyState icon={NotebookPen} title="Your journal did not load" body="Your entries are safe. Check your connection and try again." action="Try again" onAction={() => void q.refetch()} />
              : any ? <Text variant="body" color="inkMuted" style={{ paddingTop: 24 }}>Nothing matches those words.</Text>
                : <EmptyState icon={NotebookPen} title="Begin your journal" body="A line is enough. It keeps how you felt, and where you were in your body, beside your words." action="Write my first entry" onAction={write} />
        }
      />
    </Screen>
  );
}
