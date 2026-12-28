import { useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { Page, Section } from '@/ui/Page';
import { Text } from '@/ui/Text';
import { Card } from '@/ui/Surface';
import { Button } from '@/ui/Button';
import { ChoiceRow } from '@/ui/Choice';
import { EmptyState, Loading, ProgressBar } from '@/ui/Feedback';
import { IconTile, Note } from '@/ui/Rows';
import { Bed, BookOpen, CircleCheck, ClipboardList, Dumbbell, NotebookPen, Utensils, WifiOff, Wind } from '@/ui/icons';
import { Bloom } from '@/ui/bloom/Bloom';
import { dayOf, programById, type Task } from '@/data/programs';
import { planCovers } from '@/data/plans';
import { useProgramDays } from '@/features/programs/days';
import { useMyPrograms, useSubscription } from '@/features/queries';
import { useCheckout } from '@/features/shop/useCheckout';
import { shopApi } from '@/services/endpoints';
import { rupees } from '@/lib/specialty';
import { askForReminders } from '@/lib/reminders';
import { useSnackbar } from '@/ui/Snackbar';
import { confirm } from '@/lib/haptics';

const ICON: Record<Task['kind'], typeof Wind> = { move: Dumbbell, breathe: Wind, read: BookOpen, food: Utensils, sleep: Bed, write: NotebookPen };
export default function ProgramPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const p = programById(id);
  const mine = useMyPrograms(); const plan = useSubscription();
  const d = useProgramDays(id);
  const snack = useSnackbar();
  const [ok, setOk] = useState(false);
  const [ahead, setAhead] = useState(false);
  const { pay, busy, sheet } = useCheckout(p?.name ?? 'Program', () => { void askForReminders(); });
  if (!p) return <Page title="Program"><EmptyState icon={ClipboardList} title="This program is not here" action="See programs" onAction={() => router.replace('/programs')} /></Page>;
  if (mine.isLoading || !d.ready) return <Page title={p.name}><Loading /></Page>;

  if (mine.isError && !mine.data) return <Page title={p.name}><EmptyState icon={WifiOff} tone="error" title="This program couldn't load" body="Your progress is safe. Check your connection." action="Try again" onAction={() => void mine.refetch()} /></Page>;
  if (!mine.data?.some((m) => m.programId === id)) {
    const free = !p.price || planCovers(plan.data?.planId, id);
    return (
      <Page title={p.name} intro={`${p.for}. ${p.days} days, a few minutes each.`} footer={<Button label={free ? 'Start' : `Join for ${rupees(p.price)}`} loading={busy} disabled={!!p.before && !ok} onPress={() => pay(() => shopApi.joinProgram(id))} />}>
        {p.weeks.map((w, i) => (
          <Section key={w.title} title={`Week ${i + 1}: ${w.title.toLowerCase()}`}>
            <Text variant="body" color="inkMuted">{[...new Set(w.tasks.map((x) => x.title))].slice(0, 4).join(', ')}.</Text>
          </Section>
        ))}
        {p.before ? <View style={{ gap: 12 }}><Note tone="warning">{p.before}</Note><ChoiceRow kind="multi" label="I have read this" selected={ok} onPress={() => setOk(!ok)} /></View> : null}
        <Note>These are general wellness steps written by the Amruni team and not yet reviewed by a clinician. They do not replace medical care.</Note>
        {sheet}
      </Page>
    );
  }

  const n = d.done.length;
  if (n >= p.days) return (
    <Page title="You finished it" intro={`${p.days} days of ${p.name}.`} footer={<Button label="Talk to someone about what is next" onPress={() => router.navigate({ pathname: '/(app)/(tabs)/consult', params: { spec: p.spec } })} />}>
      <View style={{ alignItems: 'center', paddingVertical: 12 }}><Bloom value={3} size={220} live /></View>
      <Text variant="bodyLg" align="center" color="inkMuted">Keep the two or three that helped. Let the rest go.</Text>
      <Button label="Start again from day one" variant="text" onPress={() => { const was = d.done; d.restart(); snack.show('Back to day one.', { label: 'Undo', onPress: () => d.restore(was) }); }} />
    </Page>
  );
  const rest = d.doneToday && !ahead;
  const show = rest ? n : n + 1;
  const { task, weekTitle } = dayOf(p, show);
  const next = rest ? dayOf(p, n + 1).task : null;
  return (
    <Page title={p.name} footer={rest ? <Button label="Do tomorrow's now" variant="outlined" onPress={() => setAhead(true)} /> : <Button label="Done" icon={CircleCheck} onPress={() => { confirm(); setAhead(false); d.tick(); }} />}>
      <View style={{ gap: 8 }}>
        <View style={{ flexDirection: 'row' }}><ProgressBar value={n / p.days} /></View>
        <Text variant="bodySm" color="inkMuted">{`${n} of ${p.days} days done · ${weekTitle}`}</Text>
      </View>
      <Animated.View key={`${show}${rest}`} entering={FadeInDown.duration(360)}>
        <Card padded={22}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <IconTile icon={rest ? CircleCheck : ICON[task.kind]} tone={rest ? 'success' : 'brand'} size={48} />
            <Text variant="body" color="inkMuted" style={{ flex: 1 }}>{rest ? 'Done for today' : `Day ${show}${task.minutes ? `, about ${task.minutes} min` : ''}`}</Text>
          </View>
          {rest ? <View style={{ alignItems: 'center', gap: 4, marginTop: 12 }}><Bloom value={(3 * n) / p.days} size={132} live /><Text variant="bodySm" color="inkMuted" align="center">It opens a little more with every day you do.</Text></View> : null}
          <Text variant="headline" style={{ marginTop: 16 }}>{task.title}</Text>
          <Text variant="bodyLg" color="inkMuted" style={{ marginTop: 8 }}>{task.body}</Text>
          {!rest && task.kind === 'write' ? <View style={{ marginTop: 16 }}><Button label="Open my journal" variant="tonal" size="md" onPress={() => router.push('/journal/write')} /></View> : null}
          {/* Only for four in and six out: humming or belly breathing is another exercise. */}
          {!rest && task.kind === 'breathe' && /\bfour\b.*\bsix\b/i.test(task.body) ? <View style={{ marginTop: 16 }}><Button label="Breathe with a flower" variant="tonal" size="md" onPress={() => router.push('/breathe')} /></View> : null}
          {!rest && task.kind === 'read' ? <View style={{ marginTop: 16 }}><Button label={/check/i.test(`${task.title} ${task.body}`) ? 'Open self-checks' : 'Open Learn'} variant="tonal" size="md" onPress={() => router.push(/check/i.test(`${task.title} ${task.body}`) ? '/checks' : '/learn')} /></View> : null}
        </Card>
      </Animated.View>
      {next ? <Animated.View entering={FadeIn.delay(200)}><Section title="Tomorrow"><Text variant="body" color="inkMuted">{next.title}</Text></Section></Animated.View> : null}
      {rest ? <Button label="I ticked this by mistake" variant="text" size="sm" onPress={d.undo} /> : null}
      {p.before ? <Note tone="warning">{p.before}</Note> : null}
    </Page>
  );
}
