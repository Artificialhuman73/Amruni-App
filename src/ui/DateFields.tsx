import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { Field, type InputRef } from './Controls';
import { pad } from '@/lib/dates';

/**
 * A calendar date as three number fields. It keeps the raw text she types (a
 * half-typed date is not yet a date, and must not be cleared under her), and
 * reports 'YYYY-MM-DD' only when the three boxes make a real day, else ''.
 */
export function DateFields({ value, onChange, maxToday, label }: { value: string; onChange: (v: string) => void; maxToday?: boolean; label?: string }) {
  const [raw, setRaw] = useState(() => {
    const [y = '', m = '', d = ''] = value ? value.split('-') : [];
    return { d: d ? String(Number(d)) : '', m: m ? String(Number(m)) : '', y };
  });
  const month = useRef<InputRef>(null);
  const year = useRef<InputRef>(null);

  // Accept a value set from outside (e.g. a saved date) without fighting her typing.
  useEffect(() => {
    if (!value) return;
    const [y, m, d] = value.split('-');
    setRaw((r) => (r.y === y && Number(r.m) === Number(m) && Number(r.d) === Number(d) ? r : { d: String(Number(d)), m: String(Number(m)), y }));
  }, [value]);

  const update = (next: { d: string; m: string; y: string }) => {
    setRaw(next);
    const day = Number(next.d), mon = Number(next.m), yr = Number(next.y);
    if (!day || !mon || next.y.length !== 4) return onChange('');
    const dt = new Date(yr, mon - 1, day);
    const real = dt.getFullYear() === yr && dt.getMonth() === mon - 1 && dt.getDate() === day;
    if (!real || (maxToday && dt.getTime() > Date.now())) return onChange('');
    return onChange(`${yr}-${pad(mon)}-${pad(day)}`);
  };

  return (
    <View style={{ flexDirection: 'row', gap: 10 }} accessibilityLabel={label}>
      <Field label="Day" style={{ flex: 1 }} value={raw.d} keyboardType="number-pad" maxLength={2} placeholder="DD"
        onChangeText={(v) => { const x = v.replace(/\D/g, '').slice(0, 2); update({ ...raw, d: x }); if (x.length === 2) month.current?.focus(); }} />
      <Field label="Month" style={{ flex: 1 }} inputRef={month} value={raw.m} keyboardType="number-pad" maxLength={2} placeholder="MM"
        onChangeText={(v) => { const x = v.replace(/\D/g, '').slice(0, 2); update({ ...raw, m: x }); if (x.length === 2) year.current?.focus(); }} />
      <Field label="Year" style={{ flex: 1.4 }} inputRef={year} value={raw.y} keyboardType="number-pad" maxLength={4} placeholder="YYYY"
        onChangeText={(v) => update({ ...raw, y: v.replace(/\D/g, '').slice(0, 4) })} />
    </View>
  );
}
