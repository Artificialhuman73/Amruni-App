import { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { Screen } from '@/ui/Screen';
import { Text } from '@/ui/Text';
import { Button } from '@/ui/Button';
import { Card, SectionLabel } from '@/ui/Surface';
import { Segmented, Switch } from '@/ui/Controls';
import { OfflineBanner, Skeleton } from '@/ui/Feedback';
import { Activity, Droplet, Info, TrendingUp, Moon } from '@/ui/icons';
import { useTheme } from '@/theme/ThemeProvider';
import { CycleCalendar, nextWindow } from '@/features/cycle/CycleCalendar';
import { LogDaySheet, SetupCycleSheet } from '@/features/cycle/LogSheets';
import { MoodLogSection } from '@/features/mood/MoodLogSection';
import { ConceivePane } from '@/features/track/ConceivePane';
import { WeightPane } from '@/features/track/WeightPane';
import { PregnancyPane } from '@/features/track/PregnancyPane';
import { qk } from '@/features/queries';
import { meApi } from '@/services/endpoints';
import { useApp } from '@/store/app';
import { useWho } from '@/lib/who';
import { cycleView, PHASES } from '@/lib/cycle';
import { fmt, today } from '@/lib/dates';

type Pane = 'cycle' | 'conceive' | 'weight';

export default function Track() {
  const { c } = useTheme();
  const router = useRouter();
  const { cycle, settings, patchSettings } = useApp();
  const [pane, setPane] = useState<Pane>('cycle');
  const [day, setDay] = useState<string | null>(null);
  const [setup, setSetup] = useState(false);
  const who = useWho();

  const view = cycleView(cycle);
  const ml = useQuery({ queryKey: qk.predictions, queryFn: meApi.cyclePredictions, enabled: !settings.pregnancyMode && who.predictions, retry: 1 });
  const win = nextWindow(view, ml.data);

  if (settings.pregnancyMode) {
    return (
      <Screen tabbed>
        <View style={{ gap: 14, paddingTop: 12 }}>
          <Text variant="headline">Your pregnancy</Text>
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
    ...(settings.conceiveMode ? [{ id: 'conceive' as Pane, label: 'Conceive' }] : []),
    ...(settings.weightTracking ? [{ id: 'weight' as Pane, label: 'Weight' }] : []),
  ];
  const active = panes.some((p) => p.id === pane) ? pane : 'cycle';
  const todayLog = cycle.loggedDays[today()];

  return (
    <Screen tabbed>
      <View style={{ marginHorizontal: -20, marginTop: -8 }}><OfflineBanner kept /></View>
      <View style={{ gap: 14, paddingTop: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text variant="headline">{active === 'conceive' ? 'Trying to conceive' : active === 'weight' ? 'Weight' : 'Your cycle'}</Text>
        </View>
        {panes.length > 1 ? <Segmented value={active} onChange={setPane} label="What to track" options={panes} /> : null}

        {active === 'conceive' ? <ConceivePane onSetup={() => setSetup(true)} /> : active === 'weight' ? <WeightPane /> : (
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

            <CycleCalendar cycle={cycle} view={view} ml={ml.data} onDay={setDay} />

            {who.predictions && view.late ? (
              <Card padded={16}>
                <Text variant="title">{`${view.late} day${view.late === 1 ? '' : 's'} late`}</Text>
                <Text variant="body" color="inkMuted" style={{ marginTop: 4 }}>Stress, illness and travel all do this. If you could be pregnant, a home test is reliable from about now.</Text>
                <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}><Button label="It started" size="md" style={{ flex: 1 }} onPress={() => setDay(today())} /><Button label="Ask a doctor" variant="outlined" size="md" style={{ flex: 1 }} onPress={() => router.push({ pathname: '/(app)/(tabs)/consult', params: { spec: 'Gynaecology' } })} /></View>
              </Card>
            ) : who.predictions && view.stale ? (
              <Card padded={16}>
                <Text variant="title">When did your last period start?</Text>
                <Text variant="body" color="inkMuted" style={{ marginTop: 4 }}>Nothing has been logged for a while, so we have stopped guessing. Tap the day it began on the calendar above.</Text>
              </Card>
            ) : !who.predictions ? null : win ? (
              <Card padded={16}>
                <SectionLabel>Next period</SectionLabel>
                <Text variant="title" style={{ marginTop: 6, fontSize: 22 }}>{win.start === win.end ? fmt(win.start, { day: 'numeric', month: 'short' }) : `${fmt(win.start, { day: 'numeric' })}–${fmt(win.end, { day: 'numeric', month: 'short' })}`}</Text>
                <Text variant="body" color="inkMuted" style={{ marginTop: 2 }}>Most likely {fmt(win.likely, { weekday: 'short', day: 'numeric', month: 'short' })}{win.personalized ? ` · from your last ${ml.data?.cyclesKnown ?? ''} cycles` : ' · from your usual cycle length'}</Text>
                <Text variant="labelSm" weight="regular" color="inkSubtle" style={{ marginTop: 10 }}>A prediction, not a promise. Cycles shift with stress, illness and travel.{ml.data?.hasPcos ? ' The window is wider because you noted PCOS.' : ''}</Text>
              </Card>
            ) : ml.isLoading && cycle.lastPeriodStart ? <Skeleton h={110} r={18} /> : null}

            {view.cycleDay ? (
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <Card padded={14} style={{ flex: 1 }}><Droplet size={18} color={c.brand} /><Text variant="title" style={{ marginTop: 8, fontSize: 20 }}>Day {view.cycleDay}</Text><Text variant="labelSm" weight="regular" color="inkSubtle">{view.phase ? PHASES[view.phase].name : ''}</Text></Card>
                <Card padded={14} style={{ flex: 1 }}><Activity size={18} color={c.fertile} /><Text variant="title" style={{ marginTop: 8, fontSize: 20 }}>{ml.data?.cycleLength ? Math.round(ml.data.cycleLength.predicted) : cycle.cycleLength} days</Text><Text variant="labelSm" weight="regular" color="inkSubtle">Cycle length{ml.data?.regularity?.label ? ` · ${ml.data.regularity.label}` : ''}</Text></Card>
              </View>
            ) : null}

            <Button label={todayLog ? "Edit today's log" : 'Log today'} onPress={() => setDay(today())} />

            {ml.data?.insights?.length ? (
              <View style={{ gap: 8 }}>
                <SectionLabel>For you</SectionLabel>
                {ml.data.insights.filter((i) => i.action !== 'pcos-check').map((i, k) => (
                  <Card key={k} padded={14}>
                    <View style={{ flexDirection: 'row', gap: 12 }}>
                      {i.iconKey === 'trend' ? <TrendingUp size={18} color={c.brand} /> : i.iconKey === 'forecast' ? <Moon size={18} color={c.brand} /> : <Info size={18} color={c.brand} />}
                      <Text variant="bodySm" color="inkMuted" style={{ flex: 1 }}>{i.text}</Text>
                    </View>
                  </Card>
                ))}
              </View>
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

      <LogDaySheet date={day} onClose={() => setDay(null)} />
      <SetupCycleSheet visible={setup} onClose={() => setSetup(false)} />
    </Screen>
  );
}

