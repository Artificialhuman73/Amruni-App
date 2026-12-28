import { useRef, useState } from 'react';
import { View } from 'react-native';
import { Field, type InputRef } from './Controls';
import { pad } from '@/lib/dates';

type Raw = { d: string; m: string; y: string };
type Props = {
  /** 'YYYY-MM-DD' or ''. Leave out when the caller keeps the raw boxes itself. */
  value?: string; onChange?: (v: string) => void;
  raw?: Raw; onRaw?: (r: Raw) => void;
  maxToday?: boolean; label?: string; autoFocus?: boolean;
};

/**
 * A calendar date as three number fields. It keeps the raw text being typed (a
 * half-typed date is not yet a date, and must not be cleared mid-way), and
 * reports 'YYYY-MM-DD' only when the three boxes make a real day, else ''.
 */
export function DateFields({ value = '', onChange, raw: outer, onRaw, maxToday, label, autoFocus }: Props) {
  const [own, setOwn] = useState<Raw>(() => {
    const [y = '', m = '', d = ''] = value ? value.split('-') : [];
    return { d: d ? String(Number(d)) : '', m: m ? String(Number(m)) : '', y };
  });
  const raw = outer ?? own;
  const month = useRef<InputRef>(null);
  const year = useRef<InputRef>(null);

  // Accept a value set from outside (a saved date) without fighting the typing.
  const [seen, setSeen] = useState(value);
  if (value !== seen) {
    setSeen(value);
    if (value) {
      const [y, m, d] = value.split('-');
      if (own.y !== y || Number(own.m) !== Number(m) || Number(own.d) !== Number(d)) setOwn({ d: String(Number(d)), m: String(Number(m)), y });
    }
  }

  const update = (next: Raw) => {
    setOwn(next); onRaw?.(next);
    const day = Number(next.d), mon = Number(next.m), yr = Number(next.y);
    if (!day || !mon || next.y.length !== 4) return onChange?.('');
    const dt = new Date(yr, mon - 1, day);
    const real = dt.getFullYear() === yr && dt.getMonth() === mon - 1 && dt.getDate() === day;
    if (!real || (maxToday && dt.getTime() > Date.now())) return onChange?.('');
    return onChange?.(`${yr}-${pad(mon)}-${pad(day)}`);
  };
  const box = (v: string) => v.replace(/\D/g, '').slice(0, 2);

  return (
    <View style={{ flexDirection: 'row', gap: 10 }} accessibilityLabel={label}>
      <Field label="Day" style={{ flex: 1 }} value={raw.d} keyboardType="number-pad" maxLength={2} placeholder="DD" autoFocus={autoFocus}
        onChangeText={(v) => { const x = box(v); update({ ...raw, d: x }); if (x.length === 2) month.current?.focus(); }} />
      <Field label="Month" style={{ flex: 1 }} inputRef={month} value={raw.m} keyboardType="number-pad" maxLength={2} placeholder="MM"
        onChangeText={(v) => { const x = box(v); update({ ...raw, m: x }); if (x.length === 2) year.current?.focus(); }} />
      <Field label="Year" style={{ flex: 1.4 }} inputRef={year} value={raw.y} keyboardType="number-pad" maxLength={4} placeholder="YYYY"
        onChangeText={(v) => update({ ...raw, y: v.replace(/\D/g, '').slice(0, 4) })} />
    </View>
  );
}
