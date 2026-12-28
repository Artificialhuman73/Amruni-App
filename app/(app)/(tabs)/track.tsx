import { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { Screen } from '@/ui/Screen';
import { Text } from '@/ui/Text';
import { Button } from '@/ui/Button';
import { Card, SectionLabel } from '@/ui/Surface';
import { Segmented, Switch } from '@/ui/Controls';
import { OfflineBanner, Skeleton } from '@/ui/Feedback';
import { useTheme } from '@/theme/ThemeProvider';
import { CycleCalendar, nextWindow } from '@/features/cycle/CycleCalendar';
import { LogDaySheet, SetupCycleSheet } from '@/features/cycle/LogSheets';
import { MoodLogSection } from '@/features/mood/MoodLogSection';
import { ConceivePane } from '@/features/track/ConceivePane';
import { WeightPane } from '@/features/track/WeightPane';
import { PregnancyPane } from '@/features/track/PregnancyPane';
import { usePredictions } from '@/features/queries';
import { useApp } from '@/store/app';
import { useWho } from '@/lib/who';
import { cycleView, learnedCycle, PHASES, withoutGuesses } from '@/lib/cycle';
import { fmtRange, today } from '@/lib/dates';
import { useDay } from '@/lib/useDay';

type Pane = 'cycle' | 'conceive' | 'weight';

export default function Track() {
  const { c } = useTheme();
  const router = useRouter();
  const { cycle, settings, patchSettings } = useApp();
  const [pane, setPane] = useState<Pane>('cycle');
  const [day, setDay] = useState<string | null>(null);
  const [started, setStarted] = useState(false);
  const itStarted = () => { setStarted(true); setDay(today()); };
  const [setup, setSetup] = useState(false);
  const who = useWho();
  const date = useDay();

  const ml = usePredictions(!settings.pregnancyMode && who.predictions && !!cycle.lastPeriodStart);
  const all = cycleView(learnedCycle(cycle, ml.data));
  const view = who.predictions ? all : withoutGuesses(all);
  const win = nextWindow(view, ml.data);

  if (settings.pregnancyMode) {
    return (
      <Screen tabbed>
        <View style={{ gap: 14, paddingTop: 12 }}>
          <Text variant="headline" accessibilityRole="header">Your pregnancy</Text>
          <PregnancyPane />
        </View>
      </Screen>
    );
  }

  // Without a cycle, Track is moods first, with weight if it is wanted.
  if (!who.cycles) {
    return (
      <Screen tabbed>
        <View style={{ marginHorizontal: -20, marginTop: -8 }}><OfflineBanner kept /></View>
        <View style={{ gap: 28, paddingTop: 12 }}>
          <Text variant="headline" accessibilityRole="header">Track</Text>
          <MoodLogSection />
          {settings.weightTracking ? <WeightPane /> : (
            <Card padded={16}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 }}>
              <View style={{ flex: 1 }}><Text variant="label" weight="bold">Track your weight here too?</Text><Text variant="bodySm" color="inkMuted">No target, ever.</Text></View>
              <Switch label="Turn on weight tracking" value={false} onChange={() => patchSettings({ weightTracking: true })} />
            </View></Card>
          )}
        </View>
      </Screen>
    );
  }

  const panes: { id: Pane; label: string }[] = [
    { id: 'cycle', label: 'Cycle' },
    ...(settings.conceiveMode && who.predictions ? [{ id: 'conceive' as Pane, label: 'Conceive' }] : []),
    ...(settings.weightTracking ? [{ id: 'weight' as Pane, label: 'Weight' }] : []),
  ];
  const active = panes.some((p) => p.id === pane) ? pane : 'cycle';
  const tips = who.predictions ? (ml.data?.insights ?? []).filter((x) => x.action !== 'pcos-check').slice(0, 2) : [];
  const todayLog = cycle.loggedDays[date];

  return (
    <Screen tabbed>
      <View style={{ marginHorizontal: -20, marginTop: -8 }}><OfflineBanner kept /></View>
      <View style={{ gap: 14, paddingTop: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text variant="headline" accessibilityRole="header">{active === 'conceive' ? 'Trying to conceive' : active === 'weight' ? 'Weight' : 'Your cycle'}</Text>
        </View>
        {panes.length > 1 ? <Segmented value={active} onChange={setPane} label="What to track" options={panes} /> : null}

        {active === 'conceive' ? <ConceivePane onSetup={() => setSetup(true)} onStarted={itStarted} /> : active === 'weight' ? <WeightPane /> : (
          <>
            {!cycle.lastPeriodStart ? (
              <Card padded={18} tint={c.brandSoft} borderColor="transparent">
                <Text variant="titleSm" color="onBrandSoft">Set up your cycle</Text>
                <Text variant="bodySm" color="onBrandSoft" style={{ marginTop: 4 }}>Add your last period date to see predictions.</Text>
                <View style={{ marginTop: 12 }}><Button label="Add your last period" onPress={() => setSetup(true)} /></View>
              </Card>
            ) : null}

            {ml.data?.pcosSignal ? (
              <Card padded={16} tint={c.warningBg} borderColor={c.warningBorder} onPress={() => router.push('/pcos')} label="A quick PCOS self-check?">
                <Text variant="titleSm" style={{ color: c.warningInk }}>A quick PCOS self-check?</Text>
                <Text variant="bodySm" style={{ marginTop: 4, color: c.warningInk }}>Your cycle pattern shows some signs worth a 2-minute check. Not a diagnosis.</Text>
                <Text variant="label" weight="bold" style={{ marginTop: 8, color: c.warning }}>Screen for PCOS</Text>
              </Card>
            ) : null}

            {/* One card answers "where am I, and what is next", with the one thing to do under it. */}
            {!cycle.lastPeriodStart ? null : ml.isLoading ? <Skeleton h={190} r={18} /> : who.predictions && view.late ? (
              <Card padded={18}>
                <Text variant="title">{`${view.late} day${view.late === 1 ? '' : 's'} late`}</Text>
                <Text variant="body" color="inkMuted" style={{ marginTop: 4 }}>Stress, illness and travel all do this. If you could be pregnant, a home test is reliable from about now.</Text>
                <View style={{ gap: 8, marginTop: 14 }}><Button label="It started" size="md" onPress={itStarted} /><Button label="Ask a doctor" variant="outlined" size="md" onPress={() => router.push({ pathname: '/(app)/(tabs)/consult', params: { spec: 'Gynaecology' } })} /></View>
              </Card>
            ) : who.predictions && view.stale ? (
              <Card padded={18}>
                <Text variant="title">When did your last period start?</Text>
                <Text variant="body" color="inkMuted" style={{ marginTop: 4 }}>Nothing has been logged for a while, so we have stopped guessing.</Text>
                <View style={{ marginTop: 14 }}><Button label="Add your last period" size="md" onPress={() => setSetup(true)} /></View>
              </Card>
            ) : (
              <Card padded={18}>
                {who.predictions && view.cycleDay ? (
                  <>
                    <Text variant="title" style={{ fontSize: 24, lineHeight: 30 }}>{`Day ${view.cycleDay}`}</Text>
                    <Text variant="body" color="inkMuted">{view.phase ? PHASES[view.phase].name : ''}</Text>
                  </>
                ) : null}
                {who.predictions && win ? (
                  <View style={{ marginTop: 12 }}>
                    <Text variant="body" weight="semi">{`Next period around ${fmtRange(win.start, win.end)}`}</Text>
                    <Text variant="bodySm" color="inkSubtle">{win.personalized ? `An estimate from your last ${ml.data?.cyclesKnown ?? ''} cycles.` : 'An estimate from your usual cycle length.'}</Text>
                  </View>
                ) : null}
                <View style={{ marginTop: who.predictions && (view.cycleDay || win) ? 16 : 0 }}><Button label={todayLog ? "Edit today's log" : 'Log today'} size="md" onPress={() => setDay(today())} /></View>
                <Button label="Correct your dates" variant="text" size="sm" onPress={() => setSetup(true)} />
              </Card>
            )}

            <CycleCalendar cycle={cycle} view={view} ml={who.predictions ? ml.data : undefined} guesses={who.predictions && !ml.isLoading && !view.stale} onDay={setDay} />

            {tips.length ? (
              <Card padded={16}>
                <SectionLabel>For you</SectionLabel>
                <View style={{ gap: 10, marginTop: 8 }}>{tips.map((x) => <Text key={x.text} variant="body" color="inkMuted">{x.text}</Text>)}</View>
              </Card>
            ) : null}

            <View style={{ marginTop: 6 }}><MoodLogSection /></View>

            {!settings.weightTracking || !settings.conceiveMode ? (
              <Card padded={14}>
                {!settings.weightTracking ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 }}>
                    <View style={{ flex: 1 }}><Text variant="label" weight="bold">Track your weight here too?</Text><Text variant="bodySm" color="inkSubtle">Alongside your cycle. No target, ever.</Text></View>
                    <Switch label="Turn on weight tracking" value={false} onChange={() => patchSettings({ weightTracking: true })} />
                  </View>
                ) : null}
                {!settings.conceiveMode ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48, marginTop: !settings.weightTracking ? 6 : 0 }}>
                    <View style={{ flex: 1 }}><Text variant="label" weight="bold">Trying to conceive?</Text><Text variant="bodySm" color="inkSubtle">Adds your fertile window.</Text></View>
                    <Switch label="Turn on trying to conceive" value={false} onChange={() => patchSettings({ conceiveMode: true })} />
                  </View>
                ) : null}
              </Card>
            ) : null}
          </>
        )}
      </View>

      <LogDaySheet date={day} started={started} onClose={() => { setDay(null); setStarted(false); }} />
      <SetupCycleSheet visible={setup} onClose={() => setSetup(false)} />
    </Screen>
  );
}

