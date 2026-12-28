import { useEffect, useMemo, useState } from 'react';
import { RefreshControl, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import Animated, { FadeIn, LinearTransition } from 'react-native-reanimated';
import { Screen } from '@/ui/Screen';
import { Section } from '@/ui/Page';
import { Text } from '@/ui/Text';
import { Card, Avatar, Group } from '@/ui/Surface';
import { Button } from '@/ui/Button';
import { Chip, Field, ListRow, Segmented } from '@/ui/Controls';
import { ChoiceRow } from '@/ui/Choice';
import { Sheet } from '@/ui/Sheet';
import { EmptyState, OfflineBanner, Skeleton } from '@/ui/Feedback';
import { LinkRow } from '@/ui/Rows';
import { Check, ChevronDown, HeartPulse, Search, Stethoscope, WifiOff } from '@/ui/icons';
import { useTheme } from '@/theme/ThemeProvider';
import { useAppointments, useDoctors } from '@/features/queries';
import { doctorName, isPast, isUpcoming, slotOrder, startOf, whenLabel } from '@/lib/appointments';
import { fmt } from '@/lib/dates';
import { ALLOPATHY, CYCLE_SPECS, SYSTEMS, isCentre, matches, rupees, specLabel, systemOf, type System } from '@/lib/specialty';
import { useWho } from '@/lib/who';
import { useLayout } from '@/ui/layout';
import { motion } from '@/theme/tokens';
import type { Doctor } from '@/services/endpoints';
import { useTr } from '@/lib/i18n';

type Sort = 'usual' | 'soon' | 'fee' | 'years';
const SORTS: { id: Sort; label: string }[] = [{ id: 'usual', label: 'As listed' }, { id: 'soon', label: 'Earliest time' }, { id: 'fee', label: 'Lowest fee' }, { id: 'years', label: 'Most experience' }];
const years = (d: Doctor) => Number(/\d+/.exec(d.exp)?.[0] ?? 0);
const soon = (d: Doctor) => slotOrder(d.nextSlot);
const by: Record<Sort, (a: Doctor, b: Doctor) => number> = { usual: () => 0, soon: (a, b) => { const x = soon(a); const y = soon(b); return x === y ? 0 : x < y ? -1 : 1; }, fee: (a, b) => a.videoFee - b.videoFee, years: (a, b) => years(b) - years(a) };

/** "Registration checked" shows only when the server holds a current licence. Nothing is claimed that cannot be pointed to. */
function DoctorCard({ d, onPress }: { d: Doctor; onPress: () => void }) {
  const { c } = useTheme();
  const checked = (d.licences ?? []).some((l) => !l.expired);
  return (
    <Card onPress={onPress} label={`${d.name}, ${specLabel(d.specialty)}, ${rupees(d.videoFee)}`} padded={16}>
      <View style={{ flexDirection: 'row', gap: 14 }}>
        <Avatar name={d.name} size={56} tone={systemOf(d.specialty) === 'allopathy' ? 'sky' : 'success'} />
        <View style={{ flex: 1 }}>
          <Text variant="titleSm">{d.name}</Text>
          <Text variant="bodySm" color="inkMuted">{[isCentre(d) ? 'Free counselling' : specLabel(d.specialty), d.exp].filter(Boolean).join(' · ')}</Text>
          <Text variant="bodySm" color="inkMuted">{d.lang.join(', ')}</Text>
          {checked ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 }}><Check size={14} color={c.success} strokeWidth={2.8} /><Text variant="labelSm" weight="bold" color="success">Registration checked</Text></View> : null}
        </View>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: c.divider }}>
        <Text variant="bodySm" weight="semi" color={d.nextSlot ? 'successInk' : 'inkMuted'} style={{ flex: 1 }}>{d.nextSlot ? `Next: ${d.nextSlot.replace(/ (AM|PM)$/, (x) => x.toLowerCase())}` : 'No open times'}</Text>
        <Text variant="body" weight="bold">{rupees(d.videoFee)}</Text>
      </View>
    </Card>
  );
}

export default function Consult() {
  const tr = useTr();
  const router = useRouter();
  const params = useLocalSearchParams<{ spec?: string }>();
  const { c } = useTheme();
  const { wide } = useLayout();
  const qc = useQueryClient();
  const who = useWho();
  const doctors = useDoctors();
  const appts = useAppointments();
  const [q, setQ] = useState('');
  const [system, setSystem] = useState<System>('allopathy');
  const [spec, setSpec] = useState<string | null>(null);
  const [tab, setTab] = useState<'upcoming' | 'past'>('upcoming');
  const [sort, setSort] = useState<Sort>('usual');
  const [lang, setLang] = useState<string | null>(null);
  const [sheet, setSheet] = useState<'spec' | 'sort' | null>(null);
  const [more, setMore] = useState(false);
  const [busy, setBusy] = useState(false);

  // Another screen can send someone here for one specialty.
  const [asked, setAsked] = useState<string | undefined>();
  if (params.spec !== asked) {
    setAsked(params.spec);
    if (params.spec) { setSystem(systemOf(params.spec)); setSpec(params.spec); setQ(''); }
  }
  // Cleared once read, so the same link works a second time.
  useEffect(() => { if (params.spec) router.setParams({ spec: undefined }); }, [params.spec, router]);

  const all = useMemo(() => doctors.data ?? [], [doctors.data]);
  const count = (s: string) => all.filter((d) => d.specialty === s).length;
  const specs = [...ALLOPATHY, ...new Set(all.map((d) => d.specialty).filter((s) => systemOf(s) === 'allopathy' && !ALLOPATHY.includes(s)))].filter((s) => who.cycles || !CYCLE_SPECS.has(s) || s === 'Fertility');
  const term = q.trim();
  const shown = all.filter((d) => (term ? matches(d, term) : systemOf(d.specialty) === system && (!spec || d.specialty === spec)) && (!lang || d.lang.includes(lang)) && (who.cycles || !CYCLE_SPECS.has(d.specialty) || d.specialty === 'Fertility')).sort(by[sort]);
  const langs = [...new Set(all.flatMap((d) => d.lang))].sort((a, b) => Number(b === 'Kannada') - Number(a === 'Kannada') || a.localeCompare(b));
  const mine = appts.data ?? [];
  const upcoming = mine.filter((a) => isUpcoming(a)).sort((a, b) => (startOf(a)?.getTime() ?? 0) - (startOf(b)?.getTime() ?? 0));
  const past = mine.filter(isPast).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  const list = tab === 'upcoming' ? upcoming : past;
  const refresh = async () => { setBusy(true); try { await qc.invalidateQueries(); } finally { setBusy(false); } };
  const holistic = system === 'holistic';

  return (
    <Screen tabbed wide scrollProps={{ refreshControl: <RefreshControl refreshing={busy} onRefresh={refresh} tintColor={c.brand} colors={[c.brand]} />, keyboardShouldPersistTaps: 'handled' }}>
      <View style={{ marginHorizontal: -20, marginTop: -8 }}><OfflineBanner /></View>
      <View style={{ gap: 22, paddingTop: 12 }}>
        <View style={{ gap: 14 }}>
          <Text variant="headline" accessibilityRole="header">Find someone to talk to</Text>
          <Field value={q} onChangeText={setQ} placeholder="Name, concern or language" accessibilityLabel="Search doctors" prefix={<Search size={18} color={c.inkMuted} />} returnKeyType="search" height={50} />
          {!term ? <Group><LinkRow icon={HeartPulse} tone="brand" title="Not sure who to see?" value="Tell us what is troubling you" onPress={() => router.push('/triage')} last /></Group> : null}
        </View>

        {appts.isError && !appts.data && !term ? <EmptyState icon={WifiOff} tone="error" title="Your appointments couldn't load" body="Anything you booked is still booked. Check your connection." action="Try again" onAction={() => void appts.refetch()} /> : null}
        {mine.length && !term ? (
          <Section title="Your appointments">
            {past.length ? <Segmented value={tab} onChange={(t) => { setTab(t); setMore(false); }} label="Your appointments" options={[{ id: 'upcoming', label: `Upcoming${upcoming.length ? ` (${upcoming.length})` : ''}` }, { id: 'past', label: 'Past' }]} /> : null}
            {list.length ? (
              <Group>{(more ? list : list.slice(0, 3)).map((a, i, x) => (
                <ListRow key={a.appointmentId} title={doctorName(a)} minHeight={68} last={i === x.length - 1}
                  value={tab === 'upcoming' ? whenLabel(a) : `${fmt(a.date, { day: 'numeric', month: 'short', year: 'numeric' })}, ${specLabel(a.doctor?.specialty).toLowerCase()}`}
                  leading={<Avatar name={doctorName(a)} size={44} tone="sky" />} trailing={<Text variant="label" weight="bold" color="brand">{tab === 'upcoming' ? 'Open' : a.record ? 'Notes' : 'View'}</Text>}
                  onPress={() => router.push(tab === 'upcoming' ? { pathname: '/waiting/[id]', params: { id: a.appointmentId } } : { pathname: '/summary/[id]', params: { id: a.appointmentId } })} />
              ))}</Group>
            ) : <Text variant="body" color="inkMuted">Nothing coming up.</Text>}
            {list.length > 3 && !more ? <Button label={`Show all ${list.length}`} variant="text" size="md" onPress={() => setMore(true)} /> : null}
          </Section>
        ) : null}

        <View style={{ gap: 14 }}>
          {!term ? <Segmented value={system} onChange={(s) => { setSystem(s); setSpec(null); }} label="Kind of care" options={SYSTEMS} /> : null}
          {!term && system === 'allopathy' ? <Group><ListRow title={spec ? specLabel(spec) : 'All specialties'} value="Specialty" last onPress={() => setSheet('spec')} trailing={<ChevronDown size={20} color={c.brand} />} /></Group> : null}
          {!term && holistic ? <View style={{ flexDirection: 'row', gap: 8 }}>{[null, 'Yoga', 'Reiki'].map((s) => <Chip key={s ?? 'all'} kind="filter" label={s ?? 'All'} selected={spec === s} onPress={() => setSpec(s)} />)}</View> : null}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Text variant="bodySm" color="inkMuted" style={{ flex: 1 }} accessibilityLiveRegion="polite">{doctors.data ? `${shown.length} ${shown.length === 1 ? 'person' : 'people'}${lang ? ` who speak${shown.length === 1 ? 's' : ''} ${lang}` : ''}` : ' '}</Text>
            <Chip kind="filter" label={sort === 'usual' && !lang ? 'Sort and filter' : [sort !== 'usual' ? SORTS.find((s) => s.id === sort)!.label : null, lang].filter(Boolean).join(', ')} selected={sort !== 'usual' || !!lang} onPress={() => setSheet('sort')} />
          </View>

          {doctors.isLoading ? <View style={{ gap: 12 }}>{[0, 1, 2].map((i) => <Skeleton key={i} h={142} r={18} />)}</View>
            : !doctors.data ? <EmptyState icon={WifiOff} tone="error" title="Doctors couldn't load" body="Check your connection and try again." action="Try again" onAction={() => void doctors.refetch()} />
              : shown.length ? (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
                  {shown.map((d) => <Animated.View key={d.id} entering={FadeIn.duration(motion.base)} layout={LinearTransition.duration(motion.base).easing(motion.expo)} style={{ width: wide ? '48.5%' : '100%' }}><DoctorCard d={d} onPress={() => (isCentre(d) ? router.push('/samadhana') : router.push({ pathname: '/doctor/[id]', params: { id: d.id } }))} /></Animated.View>)}
                </View>
              ) : spec && !count(spec) && !term ? <EmptyState icon={Stethoscope} title={tr('No {who} doctor yet', { who: tr(specLabel(spec)).toLowerCase() })} body="We are still adding one. Tell us what is troubling you, and we will show who can help today." action="Find who can help" onAction={() => router.push('/triage')} />
                : <EmptyState icon={Stethoscope} title="No one matches" body="Try another word, or clear the filters." action="Clear" onAction={() => { setQ(''); setSpec(null); setLang(null); }} />}
          {!term && system !== 'allopathy' ? <Button label={`What is ${system === 'holistic' ? 'yoga and reiki' : system} for?`} variant="text" size="md" onPress={() => (holistic ? router.push('/therapies') : router.push({ pathname: '/therapies/[id]', params: { id: system } }))} /> : null}
        </View>
        <Text variant="bodySm" color="inkMuted" align="center">In an emergency, call 112.</Text>
      </View>

      <Sheet visible={sheet === 'spec'} onClose={() => setSheet(null)} title="Specialty">
        <View style={{ gap: 8 }} accessibilityRole="radiogroup">
          <ChoiceRow label="All specialties" selected={!spec} onPress={() => { setSpec(null); setSheet(null); }} />
          {specs.map((s) => { const n = count(s); return <ChoiceRow key={s} label={specLabel(s)} desc={n ? `${n} available` : 'Joining soon'} selected={spec === s} onPress={() => { setSpec(s); setSheet(null); }} />; })}
        </View>
      </Sheet>
      <Sheet visible={sheet === 'sort'} onClose={() => setSheet(null)} title="Sort and filter" footer={<Button label={`Show ${shown.length}`} onPress={() => setSheet(null)} />}>
        <View style={{ gap: 22 }}>
          <Section title="Sort by"><View style={{ gap: 8 }} accessibilityRole="radiogroup">{SORTS.map((s) => <ChoiceRow key={s.id} label={s.label} selected={sort === s.id} onPress={() => setSort(s.id)} />)}</View></Section>
          <Section title="Speaks"><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}><Chip kind="filter" label="Any language" selected={!lang} onPress={() => setLang(null)} />{langs.map((l) => <Chip key={l} kind="filter" label={l} selected={lang === l} onPress={() => setLang(l)} />)}</View></Section>
        </View>
      </Sheet>
    </Screen>
  );
}
