import { useState } from 'react';
import { View } from 'react-native';
import { Sheet } from '@/ui/Sheet';
import { Chip, Field } from '@/ui/Controls';
import { Text } from '@/ui/Text';
import { Button } from '@/ui/Button';
import { SectionLabel } from '@/ui/Surface';
import { DateFields } from '@/ui/DateFields';
import { useApp } from '@/store/app';
import { useQueryClient } from '@tanstack/react-query';
import { useSnackbar } from '@/ui/Snackbar';
import { FLOWS, SYMPTOMS } from './data';
import { addDays, diffDays, fmt } from '@/lib/dates';
import { confirm } from '@/lib/haptics';
import { qk } from '@/features/queries';
import { meApi } from '@/services/endpoints';

/** Flow and symptoms for one day. A first flow day after a gap also starts a new cycle. */
export function LogDaySheet({ date, onClose }: { date: string | null; onClose: () => void }) {
  const { cycle, logCycleDay, patchCycle } = useApp();
  const qc = useQueryClient();
  const snack = useSnackbar();
  const [flow, setFlow] = useState<string>('none');
  const [syms, setSyms] = useState<string[]>([]);

  // Each opening starts from what that day already holds.
  const [seen, setSeen] = useState<string | null>(null);
  if (date !== seen) {
    setSeen(date);
    if (date) { const cur = cycle.loggedDays[date]; setFlow(cur?.flow ?? 'none'); setSyms(cur?.symptoms ?? []); }
  }

  const save = async () => {
    if (!date) return;
    logCycleDay(date, { flow: flow === 'none' ? null : flow, symptoms: syms });
    if (flow !== 'none') {
      // A flow day with no flow in the 7 days before it is the first day of a new period.
      const recent = Array.from({ length: 7 }, (_, i) => addDays(date, -(i + 1))).some((d) => { const f = cycle.loggedDays[d]?.flow; return f && f !== 'none'; });
      const startsNew = !recent && (!cycle.lastPeriodStart || diffDays(cycle.lastPeriodStart, date) > 7);
      if (startsNew) patchCycle({ lastPeriodStart: date });
    }
    confirm();
    snack.show(`Saved for ${fmt(date, { day: 'numeric', month: 'long' })}.`);
    void qc.invalidateQueries({ queryKey: qk.predictions });
    onClose();
  };

  return (
    <Sheet visible={!!date} onClose={onClose} title={date ? fmt(date, { weekday: 'long', day: 'numeric', month: 'long' }) : ''} max={0.92}>
      <View style={{ gap: 18, paddingTop: 4 }}>
        <View style={{ gap: 8 }}>
          <SectionLabel>Flow</SectionLabel>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {FLOWS.map((f) => <Chip key={f.id} label={f.label} selected={flow === f.id} onPress={() => setFlow(f.id)} />)}
          </View>
        </View>
        <View style={{ gap: 8 }}>
          <SectionLabel>Symptoms</SectionLabel>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {SYMPTOMS.map((s) => <Chip key={s.id} label={s.label} selected={syms.includes(s.id)} onPress={() => setSyms((p) => (p.includes(s.id) ? p.filter((x) => x !== s.id) : [...p, s.id]))} />)}
          </View>
        </View>
        <Text variant="bodySm" color="inkSubtle">Only you can see this unless you share it with a doctor.</Text>
        <Button label="Save" onPress={save} />
      </View>
    </Sheet>
  );
}

/** First-time (or corrected) cycle set-up: last period start, usual cycle and period length. */
export function SetupCycleSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { cycle, patchCycle } = useApp();
  const qc = useQueryClient();
  const [start, setStart] = useState(cycle.lastPeriodStart ?? '');
  const [len, setLen] = useState(String(cycle.cycleLength));
  const [plen, setPlen] = useState(String(cycle.periodLength));
  const L = Number(len), P = Number(plen);
  const ok = !!start && L >= 20 && L <= 60 && P >= 1 && P <= 12;

  const save = () => {
    patchCycle({ lastPeriodStart: start, cycleLength: L, periodLength: P });
    void meApi.putCycle({ lastPeriodStart: start, cycleLength: L, periodLength: P }).catch(() => undefined);
    void qc.invalidateQueries({ queryKey: qk.predictions });
    confirm();
    onClose();
  };

  return (
    <Sheet visible={visible} onClose={onClose} title="Set up your cycle" max={0.9}>
      <View style={{ gap: 16 }}>
        <Text variant="bodySm" color="inkMuted">Add your last period date to see predictions. You can correct it any time.</Text>
        <View style={{ gap: 6 }}>
          <Text variant="label" weight="semi">First day of your last period</Text>
          <DateFields value={start} onChange={setStart} maxToday />
        </View>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Field label="Average cycle (days)" style={{ flex: 1 }} value={len} onChangeText={(v) => setLen(v.replace(/\D/g, '').slice(0, 2))} keyboardType="number-pad" />
          <Field label="Period lasts (days)" style={{ flex: 1 }} value={plen} onChangeText={(v) => setPlen(v.replace(/\D/g, '').slice(0, 2))} keyboardType="number-pad" />
        </View>
        <Button label="Save" onPress={save} disabled={!ok} />
      </View>
    </Sheet>
  );
}

