import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { Card } from '@/ui/Surface';
import { Text } from '@/ui/Text';
import { Field } from '@/ui/Controls';
import { Button } from '@/ui/Button';
import { LineChart } from '@/ui/LineChart';
import { useSnackbar } from '@/ui/Snackbar';
import { useTheme } from '@/theme/ThemeProvider';
import { useApp } from '@/store/app';
import { pregnancyView, sincePregnant } from '@/lib/cycle';
import {
  bmiCategory, gainCorridorAtWeek, isPlausibleWeight, personalWeightView, pregnancyWeightView,
} from '@/lib/pregnancyWeight';
import { useDay } from '@/lib/useDay';
import { fmt, today } from '@/lib/dates';
import { confirm } from '@/lib/haptics';

/**
 * Weight, two ways, deliberately different.
 *
 * In pregnancy there is a clinical corridor (IOM/ACOG recommended gain by
 * week for her starting BMI), and being outside it is worth raising with a
 * doctor. Outside pregnancy there is NO target: inventing one would be worse
 * than useless for a sixteen-year-old, so the band is only where she has
 * actually been, and the only thing it asserts is "steady".
 */
type WeightView = { band: { x: number; low: number; high: number }[]; points: { x: number; value: number }[]; nowX?: number; domain: { xMin: number; xMax: number; yMin: number; yMax: number } };

export function WeightPane({ pregnancy: inPregnancy }: { pregnancy?: boolean }) {
  const { c } = useTheme();
  const snack = useSnackbar();
  const preg = useApp((s) => s.pregnancy);
  const patchPregnancy = useApp((s) => s.patchPregnancy);
  const [kg, setKg] = useState('');
  const [pre, setPre] = useState(preg.prePregnancyWeightKg ? String(preg.prePregnancyWeightKg) : '');
  const [editing, setEditing] = useState(false);
  const [height, setHeight] = useState(preg.heightCm ? String(preg.heightCm) : '');

  const pv = pregnancyView(preg);
  const hasStart = !!(preg.prePregnancyWeightKg && preg.heightCm);
  const logs = preg.weightLogs;
  const day = useDay();
  const saved = logs.find((l) => l.date === day);
  const [editingDay, setEditingDay] = useState('');
  const latest = [...logs].sort((a, b) => a.date.localeCompare(b.date)).at(-1);

  const view = useMemo((): WeightView | null => {
    if (inPregnancy) return hasStart && pv.known ? (pregnancyWeightView(sincePregnant(logs, pv.dueDate), { prePregnancyWeightKg: preg.prePregnancyWeightKg, heightCm: preg.heightCm, currentWeek: pv.weeks }) as WeightView | null) : null;
    return personalWeightView(logs, (d: string) => fmt(d)) as WeightView | null;
  }, [inPregnancy, hasStart, pv, logs, preg.prePregnancyWeightKg, preg.heightCm]);

  const status = useMemo(() => {
    if (!inPregnancy || !view || !hasStart || !pv.known) return null;
    const last = view.points[view.points.length - 1];
    const cat = bmiCategory(preg.prePregnancyWeightKg, preg.heightCm);
    const band = gainCorridorAtWeek(cat, last.x);
    if (!band) return null;
    return last.value < band.low ? 'below' : last.value > band.high ? 'above' : 'within';
  }, [inPregnancy, view, hasStart, pv, preg.prePregnancyWeightKg, preg.heightCm]);

  const save = () => {
    const v = Number(kg.replace(',', '.'));
    if (!isPlausibleWeight(v)) { snack.show('Please check that weight. It should be in kilograms.'); return; }
    const prev = logs;
    patchPregnancy({ weightLogs: [...logs.filter((l) => l.date !== today()), { date: today(), weightKg: v }] });
    setEditingDay(''); setKg(''); confirm();
    snack.show(`${v} kg saved.`, { label: 'Undo', onPress: () => patchPregnancy({ weightLogs: prev }) });
  };

  const saveStart = () => {
    const w = Number(pre.replace(',', '.')), h = Number(height);
    if (!isPlausibleWeight(w) || !Number.isFinite(h) || h < 100 || h > 220) { snack.show('Please check your weight (kg) and height (cm).'); return; }
    patchPregnancy({ prePregnancyWeightKg: w, heightCm: h }); setEditing(false); confirm();
  };

  return (
    <View style={{ gap: 14 }}>
      {inPregnancy && (!hasStart || editing) ? (
        <Card padded={16}>
          <Text variant="titleSm">Your starting point</Text>
          <Text variant="bodySm" color="inkMuted" style={{ marginTop: 4, marginBottom: 12 }}>Your weight before pregnancy and your height. These set which recommended range applies to you. They are not a target.</Text>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Field label="Weight before (kg)" style={{ flex: 1 }} value={pre} onChangeText={setPre} keyboardType="decimal-pad" placeholder="e.g. 62" />
            <Field label="Height (cm)" style={{ flex: 1 }} value={height} onChangeText={setHeight} keyboardType="number-pad" placeholder="e.g. 160" />
          </View>
          <View style={{ marginTop: 14 }}><Button label="Save" onPress={saveStart} disabled={!pre || !height} /></View>
        </Card>
      ) : null}

      <Card padded={16}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <Text variant="headline">{latest ? `${latest.weightKg} ` : '—'}<Text variant="body" color="inkSubtle">kg</Text></Text>
          {status ? <Text variant="label" weight="bold" color={status === 'within' ? 'success' : 'warning'}>{status === 'within' ? 'Within your range' : status === 'above' ? 'Above the usual range' : 'Below the usual range'}</Text> : null}
        </View>
        {view ? (
          <>
            <View style={{ marginTop: 10 }}><LineChart band={view.band} points={view.points} domain={view.domain} nowX={inPregnancy ? view.nowX : null} /></View>
            <Text variant="labelSm" weight="regular" color="inkSubtle" accessibilityLabel="" style={{ marginTop: 4 }}>
              {inPregnancy ? 'Gain since before pregnancy, by week. The shaded band is the recommended range.' : 'The shaded band is where your weight has been lately. It is not a goal.'}
            </Text>
          </>
        ) : <Text variant="bodySm" color="inkMuted" style={{ marginTop: 8 }}>{inPregnancy && !hasStart ? 'Add your starting point to see your range.' : 'Log your weight a few times to see how it moves.'}</Text>}
        {status && status !== 'within' ? <Text variant="bodySm" style={{ marginTop: 10, color: c.warningInk }}>This is worth mentioning to your doctor at your next visit. One reading rarely means anything on its own.</Text> : null}
        {inPregnancy && hasStart && !editing ? <Button label="Change your starting weight or height" variant="text" size="sm" onPress={() => setEditing(true)} /> : null}
      </Card>

      <Card padded={16}>
        {saved && editingDay !== day ? (
          <Button label="Edit today's weight" variant="outlined" onPress={() => { setKg(String(saved.weightKg)); setEditingDay(day); }} />
        ) : <View style={{ gap: 12 }}>
          <Field label="Weight today (kg)" value={kg} onChangeText={setKg} keyboardType="decimal-pad" placeholder="e.g. 62.5" />
          <Button label={saved ? 'Save changes' : 'Save'} onPress={save} disabled={!kg.trim()} />
          {saved ? <Button label="Cancel" variant="text" onPress={() => { setEditingDay(''); setKg(''); }} /> : null}
        </View>}
      </Card>
    </View>
  );
}
