import { openExternal } from '@/lib/openExternal';
import { Press } from '@/ui/Press';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import Svg, { Circle } from 'react-native-svg';
import Animated, { Easing, useAnimatedProps, useSharedValue, withTiming } from 'react-native-reanimated';
import { Card, SectionLabel } from '@/ui/Surface';
import { Text } from '@/ui/Text';
import { Button } from '@/ui/Button';
import { Checkbox, Segmented } from '@/ui/Controls';
import { Sheet } from '@/ui/Sheet';
import { DatePick } from '@/ui/Picks';
import { Phone, Siren } from '@/ui/icons';
import { useTheme } from '@/theme/ThemeProvider';
import { useApp } from '@/store/app';
import { useSosContacts } from '@/features/queries';
import { WeightPane } from './WeightPane';
import { pregnancyView, TRIMESTER } from '@/lib/cycle';
import { addDays, diffDays, fmt, today } from '@/lib/dates';
import { useDay } from '@/lib/useDay';
import { MILESTONES, babySize } from '@/data/pregnancyWeeks';
import { URGENCY_COPY, flagsFor } from '@/data/pregnancyRedFlags';
import { confirm, tap, warn } from '@/lib/haptics';
import { useSnackbar } from '@/ui/Snackbar';
import { useTr } from '@/lib/i18n';

const R = 92, CIRC = 2 * Math.PI * R;
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

function Ring({ progress, weeks, trimester }: { progress: number; weeks: number; trimester: 1 | 2 | 3 }) {
  const { c } = useTheme();
  const p = useSharedValue(0);
  useEffect(() => { p.value = withTiming(progress, { duration: 1400, easing: Easing.bezier(0.16, 1, 0.3, 1) }); }, [progress, p]);
  const props = useAnimatedProps(() => ({ strokeDashoffset: CIRC * (1 - p.value) }));
  return (
    <View style={{ width: 200, height: 200, alignItems: 'center', justifyContent: 'center' }} accessible accessibilityLabel={`Week ${weeks}, ${TRIMESTER[trimester]}`}>
      <Svg width={200} height={200} viewBox="0 0 200 200" style={{ position: 'absolute' }}>
        <Circle cx={100} cy={100} r={R} fill="none" stroke={c.surface2} strokeWidth={12} />
        <AnimatedCircle cx={100} cy={100} r={R} fill="none" stroke={c.brand} strokeWidth={12} strokeLinecap="round" strokeDasharray={CIRC} animatedProps={props} transform="rotate(-90 100 100)" />
      </Svg>
      <Text variant="overline" color="inkSubtle">Week</Text>
      <Text variant="displayLg" style={{ fontSize: 56, lineHeight: 60 }}>{weeks}</Text>
      <Text variant="bodySm" color="inkMuted">{TRIMESTER[trimester]}</Text>
    </View>
  );
}

/**
 * Pregnancy mode: Track becomes a week-by-week journey. The week is derived
 * from her last period or her doctor's due date, never stored. The red-flag
 * check is the safety-critical part: anything that matters shows urgent
 * guidance in the app itself (never only by notification), and "I have already
 * been seen" is logged either way, so it never feels like nagging.
 */
export function PregnancyPane() {
  const tr = useTr();
  const { c } = useTheme();
  const router = useRouter();
  const snack = useSnackbar();
  const preg = useApp((s) => s.pregnancy);
  const patchPregnancy = useApp((s) => s.patchPregnancy);
  const contacts = useSosContacts();
  const pv = pregnancyView(preg);
  const [dueSheet, setDueSheet] = useState(false);
  const [dueMode, setDueMode] = useState<'lmp' | 'due'>('lmp');
  const [dueDate, setDueDate] = useState('');
  const [view, setView] = useState<'journey' | 'weight'>('journey');
  const [seen, setSeen] = useState(false);

  // Warning signs and kicks belong to a day. Yesterday's must not stand here as today's.
  const t = useDay();
  // Kept with the day, so it is still here after closing the app and a doctor can be shown it.
  const checked = preg.loggedDays[t]?.symptoms ?? [];
  const setChecked = (symptoms: string[]) => patchPregnancy({ loggedDays: { ...preg.loggedDays, [t]: { ...preg.loggedDays[t], symptoms } } });
  const kicks = preg.kickCounts[t] ?? 0;
  const weeks = pv.known ? pv.weeks : 0;
  const flags = flagsFor(weeks) as { id: string; label: string; urgency: 'now' | 'today'; meaning: string }[];
  const hit = flags.filter((f) => checked.includes(f.id));
  const worst = hit.some((f) => f.urgency === 'now') ? 'now' : hit.length ? 'today' : null;
  const next = MILESTONES.find((m) => m.week >= weeks);

  const kick = () => {
    tap();
    patchPregnancy({ kickCounts: { ...preg.kickCounts, [t]: kicks + 1 } });
  };
  const saveDue = () => {
    if (!dueDate || !fitsNow(dueMode, dueDate)) return;
    patchPregnancy(dueMode === 'lmp' ? { lastPeriodStart: dueDate, dueDateOverride: null } : { dueDateOverride: dueDate, lastPeriodStart: null });
    confirm(); setDueSheet(false);
  };

  if (!pv.known) {
    return (
      <View style={{ gap: 14 }}>
        <Card padded={20} tint={c.brandSoft} borderColor="transparent">
          <Text variant="headline" color="onBrandSoft">Let's find your due date</Text>
          <Text variant="body" color="onBrandSoft" style={{ marginTop: 8 }}>This drives everything else in your pregnancy journey.</Text>
          <View style={{ marginTop: 16 }}><Button label="Set my due date" onPress={() => setDueSheet(true)} /></View>
        </Card>
        <DueSheet visible={dueSheet} onClose={() => setDueSheet(false)} mode={dueMode} setMode={setDueMode} date={dueDate} setDate={setDueDate} onSave={saveDue} />
      </View>
    );
  }

  return (
    <View style={{ gap: 14 }}>
      <Segmented value={view} onChange={setView} label="Pregnancy view" options={[{ id: 'journey', label: 'Journey' }, { id: 'weight', label: 'Weight' }]} />
      {view === 'weight' ? <WeightPane pregnancy /> : (
        <>
          <Card padded={20} style={{ alignItems: 'center' }}>
            <Ring progress={pv.progress} weeks={pv.weeks} trimester={pv.trimester} />
            <Text variant="titleSm" style={{ marginTop: 10 }}>{pv.dueDate < t ? `Your due date was ${fmt(pv.dueDate)}` : pv.dueDate === t ? 'Due today' : `${pv.daysToGo} day${pv.daysToGo === 1 ? '' : 's'} to go, due ${fmt(pv.dueDate)}`}</Text>
            {pv.dueDate < t ? <Text variant="bodySm" color="inkMuted" align="center" style={{ marginTop: 4 }}>Many babies come after it. Stay in touch with your doctor about the next steps.</Text> : null}
            <Button label="Edit your dates" variant="text" size="sm" onPress={() => setDueSheet(true)} />
          </Card>

          <Card padded={16}>
            <SectionLabel>This week</SectionLabel>
            <Text variant="body" style={{ marginTop: 6 }}>{tr('Baby is about the size of a {size}.', { size: tr(babySize(pv.weeks)).toLowerCase() })}</Text>
            {next ? <Text variant="bodySm" color="inkMuted" style={{ marginTop: 8 }}>Week {next.week}: {next.text}</Text> : null}
            {next?.scanName ? <View style={{ marginTop: 12 }}><Button label={tr('Book your {scan}', { scan: tr(next.scanName) })} variant="tonal" size="sm" onPress={() => router.navigate('/(app)/(tabs)/consult')} /></View> : null}
          </Card>

          {pv.weeks >= 24 ? <Card padded={16}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
              <Press accessibilityRole="button" accessibilityLabel={`Log a kick. ${kicks} today`} onPress={kick} style={{ width: 96, height: 96, borderRadius: 48, backgroundColor: c.brand, alignItems: 'center', justifyContent: 'center', elevation: 3 }}>
                <Text variant="label" weight="bold" style={{ color: c.onBrand }}>Kick</Text>
              </Press>
              <View style={{ flex: 1 }}>
                <Text variant="headline">{kicks} <Text variant="body" color="inkSubtle">today</Text></Text>
                <Text variant="bodySm" color="inkMuted">Tap when you feel the baby move. There is no normal number: what matters is what is usual for your baby.</Text>
              </View>
            </View>
            <Text variant="bodySm" weight="semi" style={{ marginTop: 12 }}>Moving less, or differently? Call your hospital now. Do not wait until tomorrow.</Text>
          </Card> : null}

          <Card padded={16}>
            <Text variant="titleSm">Anything like this today?</Text>
            <Text variant="bodySm" color="inkMuted" style={{ marginTop: 4, marginBottom: 6 }}>These are worth mentioning to someone rather than only writing down. Most turn out to be nothing.</Text>
            {flags.map((f) => {
              const on = checked.includes(f.id);
              return (
                <Press key={f.id} accessibilityRole="checkbox" accessibilityState={{ checked: on }} onPress={() => { tap(); setSeen(false); setChecked(on ? checked.filter((x) => x !== f.id) : [...checked, f.id]); if (!on && f.urgency === 'now') warn(); }}
                  style={{ minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <Checkbox checked={on} color={c.emergency} />
                  <Text variant="body" style={{ flex: 1 }}>{f.label}</Text>
                </Press>
              );
            })}
          </Card>

          {worst && !seen ? (
            <Card padded={16} tint={c.emergencySoft} borderColor={c.emergency}>
              <Text variant="titleSm" style={{ color: c.emergencyInk }}>{URGENCY_COPY[worst as 'now' | 'today'].title}</Text>
              <Text variant="body" style={{ color: c.emergencyInk, marginTop: 4 }}>{URGENCY_COPY[worst as 'now' | 'today'].body}</Text>
              {hit.map((f) => <Text key={f.id} variant="bodySm" style={{ color: c.emergencyInk, marginTop: 8 }}><Text variant="bodySm" weight="bold" style={{ color: c.emergencyInk }}>{f.label}. </Text>{f.meaning}</Text>)}
              <View style={{ gap: 8, marginTop: 14 }}>
                <Button label="Call 112" variant="danger" icon={Phone} onPress={() => openExternal('tel:112')} />
                <Button label="Talk to a doctor now" variant="outlined" size="md" onPress={() => router.navigate('/(app)/(tabs)/consult')} />
                <Button label="I have already been seen about this" variant="text" size="sm" onPress={() => { setSeen(true); snack.show('Noted. It stays on today\'s record either way.'); }} />
              </View>
            </Card>
          ) : null}

          <Card padded={16}>
            <SectionLabel>Your people</SectionLabel>
            <Text variant="bodySm" color="inkMuted" style={{ marginTop: 6 }}>{contacts.data?.length ? `${contacts.data.length} emergency contact${contacts.data.length === 1 ? '' : 's'} get your SOS alert and can see what you share.` : 'Add a partner or family member to keep them in the loop. They are also who your SOS button reaches.'}</Text>
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
              <View style={{ flex: 1 }}><Button label="Share updates" variant="outlined" size="sm" onPress={() => router.push('/care')} /></View>
              <View style={{ flex: 1 }}><Button label="Emergency alert" variant="dangerSoft" size="sm" icon={Siren} onPress={() => router.push('/sos')} /></View>
            </View>
          </Card>

          <Card padded={14} onPress={() => router.push({ pathname: '/mood', params: { scope: 'moment' } })} label="Log how you feel today">
            <Text variant="body" weight="semi">How are you feeling today?</Text>
            <Text variant="bodySm" color="inkSubtle">A moment's check-in, with pregnancy words</Text>
          </Card>
        </>
      )}
      <DueSheet visible={dueSheet} onClose={() => setDueSheet(false)} mode={dueMode} setMode={setDueMode} date={dueDate} setDate={setDueDate} onSave={saveDue} />
    </View>
  );
}

/** The week decides which warnings are shown, so a wrong year must not get through: 0 to 44 weeks from the last period. */
function fitsNow(mode: 'lmp' | 'due', date: string) {
  const days = diffDays(mode === 'lmp' ? date : addDays(date, -280), today());
  return days >= 0 && days <= 308;
}

function DueSheet({ visible, onClose, mode, setMode, date, setDate, onSave }: {
  visible: boolean; onClose: () => void; mode: 'lmp' | 'due'; setMode: (m: 'lmp' | 'due') => void; date: string; setDate: (d: string) => void; onSave: () => void;
}) {
  const wrong = !!date && !fitsNow(mode, date);
  const est = mode === 'lmp' && date && !wrong ? addDays(date, 280) : null;
  return (
    <Sheet visible={visible} onClose={onClose} title="Your dates" max={0.9}>
      <View style={{ gap: 14, paddingTop: 10 }}>
        <Segmented value={mode} onChange={setMode} options={[{ id: 'lmp', label: 'Last period' }, { id: 'due', label: 'Due date' }]} />
        <Text variant="bodySm" color="inkMuted">{mode === 'lmp' ? 'The first day of your last period. We count 40 weeks from it.' : 'The due date your doctor gave you, if you have one. It wins over a calculated date.'}</Text>
        {mode === 'lmp'
          ? <DatePick key="lmp" name="Last period" value={date} onChange={setDate} from={addDays(today(), -308)} clear={false} />
          : <DatePick key="due" name="Due date" value={date} onChange={setDate} from={addDays(today(), -28)} to={addDays(today(), 280)} rest={addDays(today(), 140)} clear={false} />}
        {est ? <Text variant="body" weight="semi">Estimated due date: {fmt(est, { day: 'numeric', month: 'long', year: 'numeric' })}</Text> : null}
        {wrong ? <Text variant="body" weight="semi" color="alert" accessibilityLiveRegion="polite">Please check that date. It does not fit a pregnancy now.</Text> : null}
        <Button label="Save" onPress={onSave} disabled={!date || wrong} />
      </View>
    </Sheet>
  );
}
