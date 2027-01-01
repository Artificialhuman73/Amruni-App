import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Text } from '@/ui/Text';
import { Chip, Field } from '@/ui/Controls';
import { ChoiceRow } from '@/ui/Choice';
import { Button } from '@/ui/Button';
import { DatePick, DateWheels, NumberPick } from '@/ui/Picks';
import { Sheet } from '@/ui/Sheet';
import { X, Plus } from '@/ui/icons';
import { AddDocument } from '@/features/record/AddDocument';
import { bmiBand, bmiOf } from '@/features/profile/fields';
import { useHistory } from '@/features/queries';
import { Press } from '@/ui/Press';
import { tap } from '@/lib/haptics';
import { useSpoken } from '@/lib/i18n';
import { useApp } from '@/store/app';
import { addDays, fmt, today } from '@/lib/dates';
import { optionLabel, type FieldDef } from '@/data/caseHistory';

// The stored answer keeps the clinic's wording, which the web app shares. Only the drawing differs.
const shown = (o: string) => o.replace(' \u2014 ', ', ');

/** One question, drawn by its kind. Short option lists are chips, long labels are rows. */
export function FieldView({ f, value, onChange, error, bilingual, from, last, onLast }: { f: FieldDef; value: unknown; onChange: (v: unknown) => void; error?: string | null; bilingual?: boolean; /** Where the answer came from, when the app filled it in. */ from?: string; /** What was said last time, in words, when it is not the answer now. */ last?: string; onLast?: () => void }) {
  const kn = useApp((s) => s.prefs.language) === 'kn';
  const opts = (f.options ?? []).map(optionLabel);
  const list = Array.isArray(value) ? (value as string[]) : [];
  const toggle = (o: string) => {
    if (o === f.exclusive) return onChange(list.includes(o) ? [] : [o]);
    const rest = list.filter((x) => x !== f.exclusive);
    onChange(rest.includes(o) ? rest.filter((x) => x !== o) : [...rest, o]);
  };
  const pick = (o: string) => onChange(value === o && !f.required ? undefined : o);
  const spoken = useSpoken();
  const own = f.kind === 'text' || f.kind === 'long';
  const inline = ['text', 'long', 'number'].includes(f.kind);
  const label = kn && bilingual && f.sub ? f.sub : f.label;

  return (
    <View style={{ gap: 10 }} accessibilityRole={f.kind === 'choice' || f.kind === 'bool' || f.kind === 'scale' ? 'radiogroup' : undefined} accessibilityLabel={inline ? undefined : label}>
      {!inline ? (
        <View style={{ gap: 2 }}>
          <Text variant="body" weight="bold">{label}</Text>
          {bilingual && f.sub ? <Text variant="bodySm" color="inkMuted">{kn ? f.label : f.sub}</Text> : null}
          {f.hint ? <Text variant="bodySm" color="inkMuted">{f.hint}</Text> : null}
        </View>
      ) : null}

      {f.kind === 'text' ? <Field label={label} hint={f.hint ?? (bilingual ? f.sub : undefined)} value={String(value ?? '')} onChangeText={onChange} placeholder={f.placeholder} maxLength={300} error={error} /> : null}
      {f.kind === 'long' ? <Field label={label} hint={f.hint ?? (bilingual ? f.sub : undefined)} value={String(value ?? '')} onChangeText={onChange} placeholder={f.placeholder} multiline maxLength={2000} error={error} /> : null}
      {f.kind === 'number' ? <NumberPick label={label} hint={f.hint} value={value == null ? '' : String(value)} onChange={(v) => onChange(v || undefined)} min={f.min ?? 0} max={f.max ?? 100} step={f.step} rest={f.rest} unit={f.unit} error={error} /> : null}

      {f.kind === 'choice' || f.kind === 'multi' ? (
        opts.some((o) => o.length > 34) ? (
          <View style={{ gap: 8 }}>{opts.map((o) => <ChoiceRow key={o} kind={f.kind === 'multi' ? 'multi' : 'single'} label={f.id === 'redFlags' && o === f.exclusive ? 'Others' : shown(o)} selected={f.kind === 'multi' ? list.includes(o) : value === o} onPress={() => (f.kind === 'multi' ? toggle(o) : pick(o))} />)}</View>
        ) : <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{opts.map((o) => <Chip key={o} role={f.kind === 'multi' ? 'checkbox' : 'radio'} label={f.id === 'redFlags' && o === f.exclusive ? 'Others' : shown(o)} selected={f.kind === 'multi' ? list.includes(o) : value === o} onPress={() => (f.kind === 'multi' ? toggle(o) : pick(o))} />)}</View>
      ) : null}

      {f.kind === 'bool' ? <View style={{ flexDirection: 'row', gap: 8 }}>{[true, false].map((v) => <Chip key={String(v)} role="radio" label={v ? 'Yes' : 'No'} selected={value === v} onPress={() => onChange(value === v ? undefined : v)} style={{ flex: 1, maxWidth: 160 }} />)}</View> : null}
      {f.kind === 'scale' ? <Scale f={f} value={value as number | undefined} onChange={onChange} /> : null}
      {f.kind === 'date' ? <DatePick name={label} value={String(value ?? '')} onChange={(v) => onChange(v || undefined)} /> : null}
      {f.kind === 'dates' ? <Dates value={list} onChange={onChange} max={f.max ?? 6} /> : null}
      {f.kind === 'bmi' ? <Bmi value={value as { heightCm?: string; weightKg?: string } | undefined} onChange={onChange} /> : null}
      {f.kind === 'files' ? <Files /> : null}
      {from ? <Text variant="bodySm" color="inkMuted">{from}</Text> : null}
      {last ? (
        <Press onPress={() => { tap(); onLast?.(); }} accessibilityRole="button" accessibilityLabel={`${spoken('Last time')}: ${own ? last : spoken(last)}. ${spoken('Use this')}`}
          style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ flex: 1 }}>
            <Text variant="labelSm" color="inkMuted">Last time</Text>
            <Text variant="bodySm" asIs={own} numberOfLines={3}>{last}</Text>
          </View>
          <Text variant="label" weight="bold" color="brand">Use this</Text>
        </Press>
      ) : null}
      {error && !inline ? <Text variant="bodySm" color="alert" accessibilityLiveRegion="polite">{error}</Text> : null}
    </View>
  );
}

/** Numbered steps rather than a slider: exact, one tap, and reachable by every screen reader. */
function Scale({ f, value, onChange }: { f: FieldDef; value?: number; onChange: (v: unknown) => void }) {
  const min = f.min ?? 0; const max = f.max ?? 10;
  const n = Array.from({ length: max - min + 1 }, (_, i) => min + i);
  const rows = n.length > 6 ? [n.slice(0, 6), n.slice(6)] : [n];
  return (
    <View style={{ gap: 8 }}>
      {rows.map((r) => <View key={r[0]} style={{ flexDirection: 'row', gap: 6 }}>{r.map((x) => <Chip key={x} role="radio" label={String(x)} selected={value === x} onPress={() => onChange(value === x ? undefined : x)} style={{ flex: 1, minWidth: 0, paddingHorizontal: 0 }} />)}{r.length < rows[0].length ? <View style={{ flex: rows[0].length - r.length }} /> : null}</View>)}
      {f.ends ? <Text variant="bodySm" color="inkMuted">{`${min} is “${f.ends[0].toLowerCase()}”, ${max} is “${f.ends[1].toLowerCase()}”`}</Text> : null}
    </View>
  );
}

function Dates({ value, onChange, max }: { value: string[]; onChange: (v: unknown) => void; max: number }) {
  const [open, setOpen] = useState(false);
  const [d, setD] = useState('');
  const rest = today();
  const add = () => { onChange([...new Set([...value, d || rest])].sort().reverse()); setD(''); setOpen(false); };
  return (
    <View style={{ gap: 8 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {value.map((x) => <Chip key={x} label={fmt(x, { day: 'numeric', month: 'short', year: 'numeric' })} icon={X} selected onPress={() => onChange(value.filter((y) => y !== x))} />)}
        {value.length < max ? <Chip label="Add a date" icon={Plus} selected={false} onPress={() => setOpen(true)} /> : null}
      </View>
      <Sheet visible={open} onClose={() => setOpen(false)} title="A period started on" footer={<Button label="Add" onPress={add} />}><DateWheels value={d} rest={rest} from={addDays(rest, -730)} to={rest} onChange={setD} /></Sheet>
    </View>
  );
}

function Bmi({ value, onChange }: { value?: { heightCm?: string; weightKg?: string }; onChange: (v: unknown) => void }) {
  const p = useApp((s) => s.profile);
  const h = value?.heightCm ?? (p.heightCm ? String(p.heightCm) : ''); const w = value?.weightKg ?? (p.weightKg ? String(p.weightKg) : '');
  // What the boxes show is what the doctor gets: filled in from the profile, it still has to be part of the answers.
  useEffect(() => { if (!value && (h || w)) onChange({ heightCm: h, weightKg: w }); }, []); // eslint-disable-line react-hooks/exhaustive-deps -- once, when the question appears
  const bmi = bmiOf(Number(h), Number(w));
  const clean = (t: string) => t.replace(/[^\d.]/g, '').slice(0, 5);
  return (
    <View style={{ gap: 8 }}>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <View style={{ flex: 1 }}><Field label="Height (cm)" value={h} keyboardType="decimal-pad" onChangeText={(t) => onChange({ heightCm: clean(t), weightKg: w })} /></View>
        <View style={{ flex: 1 }}><Field label="Weight (kg)" value={w} keyboardType="decimal-pad" onChangeText={(t) => onChange({ heightCm: h, weightKg: clean(t) })} /></View>
      </View>
      {bmi ? <Text variant="bodySm" color="inkMuted">{`BMI ${bmi}. ${bmiBand(bmi)} for Indian adults.`}</Text> : null}
    </View>
  );
}

function Files() {
  const [open, setOpen] = useState(false);
  const n = useHistory().data?.documents?.length ?? 0;
  return (
    <View style={{ gap: 8 }}>
      {n ? <Text variant="bodySm" color="inkMuted">{`${n} already in your record.`}</Text> : null}
      <Button label="Add a report" icon={Plus} variant="outlined" size="sm" onPress={() => setOpen(true)} />
      <AddDocument visible={open} onClose={() => setOpen(false)} />
    </View>
  );
}
