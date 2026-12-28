import { Press } from '@/ui/Press';
import { useState } from 'react';
import { View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import Animated, { LinearTransition } from 'react-native-reanimated';
import { Page, Section } from '@/ui/Page';
import { Text } from '@/ui/Text';
import { Card, Group } from '@/ui/Surface';
import { Chip, Field } from '@/ui/Controls';
import { Tick } from '@/ui/Choice';
import { Button } from '@/ui/Button';
import { Sheet } from '@/ui/Sheet';
import { LinkRow, Note } from '@/ui/Rows';
import { EmptyState, OfflineBanner, ProgressBar, Skeleton } from '@/ui/Feedback';
import { Pill, Plus, WifiOff } from '@/ui/icons';
import { IconButton } from '@/ui/IconButton';
import { useSnackbar } from '@/ui/Snackbar';
import { qk, useMeds } from '@/features/queries';
import { medsApi, type Medication, type MedsToday } from '@/services/endpoints';
import { apiError } from '@/services/http';
import { clock, today } from '@/lib/dates';
import { usePrivateScreen } from '@/lib/privacy';
import { askForOnTime, askForReminders, remindersOnTime } from '@/lib/reminders';
import { confirm, tap } from '@/lib/haptics';
import { useApp } from '@/store/app';
import { useTheme } from '@/theme/ThemeProvider';

const TIMES = ['07:00', '09:00', '13:00', '18:00', '21:00'];

function MedSheet({ med, open, onClose }: { med: Medication | null; open: boolean; onClose: () => void }) {
  const qc = useQueryClient();
  const snack = useSnackbar();
  const notify = useApp((s) => s.prefs.notify.medicines);
  const [name, setName] = useState(med?.name ?? '');
  const [dose, setDose] = useState(med?.dose ?? '');
  const [note, setNote] = useState(med?.frequency ?? '');
  const [times, setTimes] = useState<string[]>(med?.times ?? []);
  const [own, setOwn] = useState('');
  const [busy, setBusy] = useState(false);
  const toggle = (t: string) => setTimes((v) => (v.includes(t) ? v.filter((x) => x !== t) : [...v, t].sort()));
  const parsed = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(own.trim());
  const addOwn = () => { if (!parsed) return; const t = `${parsed[1].padStart(2, '0')}:${parsed[2]}`; if (!times.includes(t)) toggle(t); setOwn(''); };
  const fromDoctor = med?.source === 'prescription' || !!med?.doctorName;
  const save = async () => {
    // A time still sitting in the box counts: nobody should lose a dose for not tapping Add.
    if (own.trim() && !parsed) { snack.show('Write the other time like 22:30, or clear it.'); return; }
    const mine = parsed ? `${parsed[1].padStart(2, '0')}:${parsed[2]}` : null;
    const all = mine && !times.includes(mine) ? [...times, mine].sort() : times;
    setBusy(true);
    // The server replaces the whole record, so the dates go back with it.
    const body = { name: name.trim(), dose: dose.trim() || null, frequency: note.trim() || null, times: all, startedOn: med?.startedOn ?? undefined, endsOn: med?.endsOn ?? null };
    try {
      if (med) await medsApi.edit(med.id, body); else await medsApi.add(body);
      await qc.invalidateQueries({ queryKey: qk.meds }); confirm();
      const on = all.length > 0 && notify && (await askForReminders());
      const late = on && !(await remindersOnTime());
      snack.show(late ? 'Saved. Reminders may come up to an hour late.' : on ? 'Saved. We will remind you.' : all.length && notify ? 'Saved. Turn on notifications for Amruni if you want reminders.' : 'Saved.', late ? { label: 'Fix', onPress: () => void askForOnTime() } : undefined); onClose();
    } catch (e) { snack.show(apiError(e)); } finally { setBusy(false); }
  };
  const stop = async () => { setBusy(true); try { await medsApi.stop(med!.id); await qc.invalidateQueries({ queryKey: qk.meds }); snack.show(`${med!.name} moved to past medicines.`); onClose(); } catch (e) { snack.show(apiError(e)); } finally { setBusy(false); } };
  return (
    <Sheet visible={open} onClose={onClose} title={med ? med.name : 'Add a medicine'} footer={<View style={{ gap: 6 }}><Button label="Save" onPress={save} loading={busy} disabled={name.trim().length < 2} />{med ? <Button label="I no longer take this" variant="text" size="sm" onPress={stop} /> : null}</View>}>
      <View style={{ gap: 16 }}>
        {fromDoctor ? <Note>{`${med?.doctorName ?? 'Your doctor'} prescribed this. Speak to them before you change or stop it.`}</Note> : null}
        <Field label="Medicine" value={name} onChangeText={setName} placeholder="Iron tablet" maxLength={80} />
        <Field label="Dose (optional)" value={dose} onChangeText={setDose} placeholder="1 tablet" maxLength={60} />
        <View style={{ gap: 8 }}>
          <Text variant="label" weight="bold">When do you take it?</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{[...new Set([...TIMES, ...times])].sort().map((t) => <Chip key={t} label={clock(t)} selected={times.includes(t)} onPress={() => toggle(t)} />)}</View>
          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-end' }}>
            <View style={{ flex: 1 }}><Field label="Another time" value={own} onChangeText={setOwn} placeholder="22:30" keyboardType="numbers-and-punctuation" maxLength={5} onSubmitEditing={addOwn} /></View>
            <Button label="Add" variant="outlined" size="md" disabled={!parsed} onPress={addOwn} />
          </View>
        </View>
        <Field label="Note (optional)" value={note} onChangeText={setNote} placeholder="After food" maxLength={120} />
      </View>
    </Sheet>
  );
}

export default function Medicines() {
  usePrivateScreen();
  const { c } = useTheme();
  const qc = useQueryClient();
  const snack = useSnackbar();
  const { medications, past, today: due, isLoading, isError, data: known, refetch } = useMeds();
  const adherence = useQuery({ queryKey: ['adherence'], queryFn: () => medsApi.adherence(14), enabled: medications.some((m) => m.times?.length) });
  const [sheet, setSheet] = useState<{ med: Medication | null } | null>(null);
  const taken = due.filter((d) => d.taken).length;

  const mark = async (d: MedsToday) => {
    tap();
    const flip = (v: boolean) => qc.setQueryData(qk.meds, (o: ReturnType<typeof useMeds>['data']) => (o ? { ...o, today: o.today.map((x) => (x.id === d.id && x.slot === d.slot ? { ...x, taken: v } : x)) } : o));
    flip(!d.taken);
    try {
      if (d.taken) await medsApi.undo(d.id, today(), d.slot); else await medsApi.take(d.id, today(), d.slot);
      if (!d.taken && taken + 1 === due.length) { confirm(); snack.show('That is everything for today. Well done.'); }
      void qc.invalidateQueries({ queryKey: ['adherence'] });
    } catch (e) { flip(d.taken); snack.show(apiError(e)); }
  };

  return (
    <Page title="Medicines" right={<IconButton icon={Plus} label="Add a medicine" onPress={() => setSheet({ med: null })} />} gap={28} onRefresh={() => qc.invalidateQueries({ queryKey: qk.meds })}>
      <OfflineBanner />
      {isLoading ? <><Skeleton h={120} r={18} /><Skeleton h={180} r={18} /></> : isError && !known ? (
        <EmptyState icon={WifiOff} tone="error" title="Your medicines couldn't load" body="They are safe. Check your connection, and keep taking them as usual." action="Try again" onAction={() => void refetch()} />
      ) : !medications.length && !past.length ? (
        <EmptyState icon={Pill} title="No medicines yet" body="Add what you take and we will remind you, quietly. Anything a doctor prescribes here appears by itself." action="Add a medicine" onAction={() => setSheet({ med: null })} />
      ) : null}

      {due.length ? (
        <Section title={taken === due.length ? 'All taken today' : 'Today'}>
          <View style={{ flexDirection: 'row' }}><ProgressBar value={taken / due.length} color={c.success} /></View>
          <Group>
            {[...due].sort((a, b) => (a.slot < b.slot ? -1 : 1)).map((d, i) => (
              <Animated.View key={`${d.id}-${d.slot}`} layout={LinearTransition.duration(200)}>
                <Press accessibilityRole="checkbox" accessibilityState={{ checked: d.taken }} accessibilityLabel={`${d.name}, ${clock(d.slot)}`} onPress={() => mark(d)}
                  style={{ minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: i === due.length - 1 ? 0 : 1, borderBottomColor: c.divider }}>
                  <View style={{ flex: 1 }}>
                    <Text variant="body" weight="semi" color={d.taken ? 'inkMuted' : 'ink'} asIs>{d.name}</Text>
                    <Text variant="bodySm" color="inkMuted">{[clock(d.slot), d.dose].filter(Boolean).join(' · ')}</Text>
                  </View>
                  <Tick on={d.taken} />
                </Press>
              </Animated.View>
            ))}
          </Group>
        </Section>
      ) : null}

      {adherence.data?.rate != null && adherence.data.scheduled > 3 ? (
        <Card padded={16}>
          <Text variant="titleSm">{`${adherence.data.taken} of ${adherence.data.scheduled} doses in two weeks`}</Text>
          <Text variant="bodySm" color="inkMuted" style={{ marginTop: 2 }}>{adherence.data.rate >= 0.8 ? 'That is a steady routine.' : 'Missed ones happen. Linking a dose to a meal or brushing your teeth can help.'}</Text>
        </Card>
      ) : null}

      {medications.length ? <Section title="What you take"><Group>{medications.map((m, i) => <LinkRow key={m.id} icon={Pill} tone="mauve" title={m.name} value={[m.dose, m.times?.map(clock).join(', '), m.doctorName].filter(Boolean).join(' · ') || m.frequency} onPress={() => setSheet({ med: m })} last={i === medications.length - 1} />)}</Group></Section> : null}
      {past.length ? <Section title="Past medicines"><Group>{past.map((m, i) => <LinkRow key={m.id} title={m.name} value={m.dose} onPress={() => setSheet({ med: null })} end={<Text variant="bodySm" color="inkSubtle">Stopped</Text>} last={i === past.length - 1} />)}</Group></Section> : null}
      {medications.length ? <Text variant="bodySm" color="inkMuted">Never change a prescribed dose without asking your doctor.</Text> : null}
      {sheet ? <MedSheet key={sheet.med?.id ?? 'new'} med={sheet.med} open onClose={() => setSheet(null)} /> : null}
    </Page>
  );
}
