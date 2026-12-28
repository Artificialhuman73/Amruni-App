import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { Page, Section } from '@/ui/Page';
import { Text } from '@/ui/Text';
import { Button } from '@/ui/Button';
import { IconButton } from '@/ui/IconButton';
import { Card, Group } from '@/ui/Surface';
import { IconTile, LinkRow, Note } from '@/ui/Rows';
import { Segmented } from '@/ui/Controls';
import { EmptyState, OfflineBanner, Skeleton } from '@/ui/Feedback';
import { ChevronLeft, ChevronRight, HandHeart, NotebookPen, Smile, Users, WifiOff } from '@/ui/icons';
import { Bloom } from '@/ui/bloom/Bloom';
import { MoodMark } from '@/ui/bloom/MoodMark';
import { labelOf } from '@/ui/bloom/bloomMath';
import { useMoods } from '@/features/queries';
import { MonthGrid, TrendLine, WeekChart } from '@/features/mood/charts';
import { compareLine, ideasFor, lastDates, monthDates, moodDays, moodStats, weekDates } from '@/features/mood/summary';
import { moodApi } from '@/services/endpoints';
import { cycleView } from '@/lib/cycle';
import { addDays, dayNum, fmt, monthYear, timeLabel, today } from '@/lib/dates';
import { usePrivateScreen } from '@/lib/privacy';
import { useWho } from '@/lib/who';
import { useApp } from '@/store/app';
import { motion } from '@/theme/tokens';

type Span = 'week' | 'month' | 'trend';

/** Her moods the way a step counter shows steps: this week, this month, and what was around them. */
export default function Moods() {
  usePrivateScreen();
  const router = useRouter();
  const who = useWho();
  const cycle = useApp((s) => s.cycle);
  const [span, setSpan] = useState<Span>('week');
  const [back, setBack] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const q = useMoods(370);
  const insights = useQuery({ queryKey: ['mood-insights'], queryFn: moodApi.insights });
  const now = today();
  const logs = useMemo(() => q.data ?? [], [q.data]);
  const range = (n: number) => (span === 'week' ? weekDates(now, n) : span === 'month' ? monthDates(now, n) : lastDates(addDays(now, -90 * n), 90));
  const days = moodDays(logs, range(back));
  const stats = moodStats(days);
  const before = moodStats(moodDays(logs, range(back + 1)));
  const day = days.find((d) => d.date === picked);
  // Two days on each side at least, or it is comparing one mood with another.
  const compare = span === 'trend' || stats.logged < 2 || before.logged < 2 ? null : compareLine(stats.average, before.average, span);
  const title = span === 'week' ? (back === 0 ? 'This week' : back === 1 ? 'Last week' : `${fmt(days[0].date)} to ${fmt(days[6].date)}`) : span === 'month' ? monthYear(days[0].date) : 'Last three months';
  const period = useMemo(() => (who.cycles ? new Set(cycleView(cycle).periodDays) : undefined), [who.cycles, cycle]);
  const pattern = who.cycles ? insights.data?.cycleCorrelation : null;
  const past = days.filter((d) => d.date <= now).length;
  const ideas = ideasFor(stats.average, dayNum(now));
  const swap = (s: Span) => { setSpan(s); setBack(0); setPicked(null); };
  const go = (n: number) => { setBack(back + n); setPicked(null); };

  if (q.isError && !logs.length) return <Page title="Your moods"><OfflineBanner /><EmptyState icon={WifiOff} tone="error" title="Your moods couldn't load" body="They are safe. Check your connection." action="Try again" onAction={() => void q.refetch()} /></Page>;
  if (!q.isLoading && !logs.length) {
    return <Page title="Your moods"><OfflineBanner /><EmptyState icon={Smile} title="Your first flower starts it" body="Log how you feel, once or many times a day. Your week and month build up here, along with what tends to lift you." action="Log how I feel" onAction={() => router.push({ pathname: '/mood', params: { scope: 'moment' } })} /></Page>;
  }

  return (
    <Page title="Your moods" onRefresh={() => Promise.all([q.refetch(), insights.refetch()])} footer={<Button label="Log how I feel" onPress={() => router.push({ pathname: '/mood', params: { scope: 'moment' } })} />}>
      <OfflineBanner />
      <Segmented label="Show" value={span} onChange={swap} options={[{ id: 'week', label: 'Week' }, { id: 'month', label: 'Month' }, { id: 'trend', label: '3 months' }]} />

      {q.isLoading ? <><Skeleton h={120} r={20} /><Skeleton h={240} r={20} /></> : (
        <>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
            <Bloom value={stats.average ?? 0} size={104} live={stats.average !== null} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text variant="title" accessibilityLiveRegion="polite">{stats.average === null ? 'Nothing logged' : `${labelOf(stats.average)}${stats.logged > 1 ? ' on the whole' : ''}`}</Text>
              <Text variant="body" color="inkMuted">{`${stats.logged} of ${past} ${past === 1 ? 'day' : 'days'} logged`}</Text>
              {compare ? <Text variant="body" color="inkMuted">{compare}</Text> : null}
            </View>
          </View>

          <Card padded={14}>
            {span !== 'trend' ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: -6, marginBottom: 6 }}>
                <IconButton icon={ChevronLeft} label={`Earlier ${span}`} disabled={back >= (span === 'week' ? 51 : 11)} onPress={() => go(1)} />
                <Text variant="titleSm" align="center" style={{ flex: 1 }}>{title}</Text>
                <IconButton icon={ChevronRight} label={`Later ${span}`} disabled={back === 0} onPress={() => go(-1)} />
              </View>
            ) : null}
            <Animated.View key={`${span}${back}`} entering={FadeIn.duration(motion.base)} exiting={FadeOut.duration(80)}>
              {span === 'week' ? <WeekChart days={days} picked={picked} onPick={setPicked} /> : span === 'month' ? <MonthGrid days={days} picked={picked} onPick={setPicked} /> : <TrendLine days={days} shade={period} picked={picked} onPick={setPicked} />}
            </Animated.View>
            {day ? (
              <Animated.View entering={FadeIn.duration(motion.base)} style={{ marginTop: 14, gap: 10 }}>
                <Text variant="label" weight="bold">{fmt(day.date, { weekday: 'long', day: 'numeric', month: 'long' })}</Text>
                {day.logs.length ? day.logs.map((l) => (
                  <View key={String(l.id)} style={{ flexDirection: 'row', gap: 12 }}>
                    <MoodMark value={l.valence} size={24} />
                    <View style={{ flex: 1 }}>
                      <Text variant="body" weight="semi">{l.words?.length ? l.words.join(', ') : labelOf(l.valence)}</Text>
                      <Text variant="bodySm" color="inkMuted">{[l.scope === 'day' ? 'The whole day' : timeLabel(l.loggedAt), ...(l.factors ?? [])].join(' · ')}</Text>
                    </View>
                  </View>
                )) : <Text variant="body" color="inkMuted">Nothing logged this day.</Text>}
              </Animated.View>
            ) : <Text variant="bodySm" color="inkMuted" align="center" style={{ marginTop: 12 }}>{span === 'trend' && period?.size ? 'Shaded days are your period. Tap a day to open it.' : 'Tap a day to open it.'}</Text>}
          </Card>

          {insights.data?.needsSupport ? (
            <Card padded={18} onPress={() => router.navigate('/(app)/(tabs)/help')} label="Talk to someone">
              <View style={{ flexDirection: 'row', gap: 14 }}>
                <MoodMark value={-2} size={28} />
                <View style={{ flex: 1, gap: 4 }}>
                  <Text variant="titleSm">{`That's ${insights.data.lowStreak} hard days in a row`}</Text>
                  <Text variant="body" color="inkMuted">You don't have to sit with it alone. Talking to someone is here whenever you want it.</Text>
                  <Text variant="label" weight="bold" color="brand" style={{ marginTop: 4 }}>See who can help</Text>
                </View>
              </View>
            </Card>
          ) : null}

          {stats.words.length || stats.lifts.length || stats.weighs.length || pattern ? (
            <Section title="What was around it">
              <Card padded={18}>
                <View style={{ gap: 16 }}>
                  {stats.words.length ? <View style={{ gap: 3 }}><Text variant="bodySm" color="inkMuted">Your words</Text><Text variant="body" weight="semi">{stats.words.map((w) => (w.n > 1 ? `${w.word} (${w.n})` : w.word)).join(', ')}</Text></View> : null}
                  {stats.lifts.length ? <View style={{ gap: 3 }}><Text variant="bodySm" color="inkMuted">On your lighter days</Text><Text variant="body" weight="semi">{stats.lifts.join(', ')}</Text></View> : null}
                  {stats.weighs.length ? <View style={{ gap: 3 }}><Text variant="bodySm" color="inkMuted">On your heavier days</Text><Text variant="body" weight="semi">{stats.weighs.join(', ')}</Text></View> : null}
                  {pattern ? <View style={{ gap: 3 }}><Text variant="bodySm" color="inkMuted">Across your cycle</Text><Text variant="body">{pattern.prePeriod?.text ?? pattern.text ?? `You tend to feel lowest ${pattern.lowestLabel} and best ${pattern.highestLabel}.`}</Text></View> : null}
                </View>
              </Card>
            </Section>
          ) : null}

          <Section title="Something for yourself">
            <Group>
              {ideas.map((i) => (
                <View key={i.title} style={{ flexDirection: 'row', gap: 12, paddingVertical: 14 }}>
                  <IconTile icon={HandHeart} tone="mauve" />
                  <View style={{ flex: 1, gap: 2 }}><Text variant="label" weight="bold">{i.title}</Text><Text variant="body" color="inkMuted">{i.body}</Text></View>
                </View>
              ))}
              <LinkRow icon={NotebookPen} title="Write about it" value="Your journal, private to you" onPress={() => router.push('/journal/write')} />
              <LinkRow icon={Users} title="See how others spend their time" value="Community, anonymous unless you choose" onPress={() => router.push('/community')} last />
            </Group>
          </Section>
          <Note>These patterns come only from what you logged. They are not a diagnosis.</Note>
        </>
      )}
    </Page>
  );
}
