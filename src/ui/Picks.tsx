import { useCallback, useMemo, useState, type ReactNode } from 'react';
import { View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useTheme } from '@/theme/ThemeProvider';
import { useApp } from '@/store/app';
import { daysInMonth, fmt, pad, today } from '@/lib/dates';
import { useSpoken, useTr } from '@/lib/i18n';
import { tap } from '@/lib/haptics';
import { Button } from './Button';
import { ChevronDown, ChevronUp } from './icons';
import { Press } from './Press';
import { Text } from './Text';
import { ROW, Wheel, WHEEL_H } from './Wheel';

/** The band the wheels turn behind. */
function Drum({ children }: { children: ReactNode }) {
  const { c, dark } = useTheme();
  return (
    <View style={{ height: WHEEL_H, flexDirection: 'row', paddingHorizontal: 12, overflow: 'hidden' }}>
      <View pointerEvents="none" style={{ position: 'absolute', left: 10, right: 10, top: ROW * 2, height: ROW, borderRadius: 12, backgroundColor: dark ? c.surface2 : c.brandSoft }} />
      {children}
    </View>
  );
}

const parts = (iso: string) => { const [y, m, d] = iso.split('-').map(Number); return { y, m, d }; };
const span = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);

/** Day, month and year on wheels that only hold days between the two ends, so a date that cannot be is never offered. */
export function DateWheels({ value, rest, from, to, onChange }: { value: string; rest: string; from: string; to: string; onChange: (iso: string) => void }) {
  const lang = useApp((s) => s.prefs.language);
  const at = parts(value || rest); const a = parts(from); const z = parts(to);
  const monthsIn = (y: number) => span(y === a.y ? a.m : 1, y === z.y ? z.m : 12);
  const daysIn = (y: number, m: number) => span(y === a.y && m === a.m ? a.d : 1, y === z.y && m === z.m ? z.d : daysInMonth(y, m - 1));
  const fit = (n: number, l: number[]) => Math.max(l[0], Math.min(l[l.length - 1], n));
  const years = span(a.y, z.y); const months = monthsIn(at.y); const days = daysIn(at.y, at.m);
  const names = useMemo(() => span(1, 12).map((m) => fmt(`2024-${pad(m)}-01`, { month: 'long' }, lang === 'kn' ? 'kn-IN' : 'en-IN')), [lang]);
  const move = (p: Partial<typeof at>) => {
    const y = p.y ?? at.y; const m = fit(p.m ?? at.m, monthsIn(y)); const d = fit(p.d ?? at.d, daysIn(y, m));
    onChange(`${y}-${pad(m)}-${pad(d)}`);
  };
  return (
    <Drum>
      <Wheel label="Day" items={days.map(String)} index={Math.max(0, days.indexOf(at.d))} onIndex={(i) => move({ d: days[i] })} flex={0.8} />
      <Wheel label="Month" items={months.map((m) => names[m - 1])} index={Math.max(0, months.indexOf(at.m))} onIndex={(i) => move({ m: months[i] })} flex={1.7} />
      <Wheel label="Year" items={years.map(String)} index={Math.max(0, years.indexOf(at.y))} onIndex={(i) => move({ y: years[i] })} flex={1.1} />
    </Drum>
  );
}

/**
 * A field that opens its wheel in place. A wheel always rests on something, so
 * nothing is an answer until it has been rolled, or taken as it stands with Done.
 */
function Opener({ label, name, shown, empty, hint, error, onTake, onClear, children }: {
  /** Drawn above the field. Leave out where the question already stands above it. */
  label?: string; name: string; shown: string; empty: string; hint?: string; error?: string | null; onTake: () => void; onClear?: () => void; children: ReactNode;
}) {
  const { c } = useTheme();
  const tr = useTr(); const say = useSpoken();
  const [open, setOpen] = useState(false);
  const Icon = open ? ChevronUp : ChevronDown;
  return (
    <View style={{ gap: 6 }}>
      {label ? <Text variant="label" style={{ color: c.onBrandSoft }}>{label}</Text> : null}
      <View style={{ borderRadius: 16, borderWidth: 1.5, borderColor: error ? c.emergency : open ? c.brandMid : c.borderStrong, backgroundColor: c.surface, overflow: 'hidden' }}>
        <Press to={0.99} onPress={() => { tap(); setOpen(!open); }} accessibilityRole="button" accessibilityLabel={`${say(name)}, ${tr(shown || empty)}`} accessibilityState={{ expanded: open }}
          style={{ minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16 }}>
          <Text variant="body" weight={shown ? 'semi' : 'regular'} color={shown ? 'ink' : 'inkMuted'} style={{ flex: 1 }}>{shown || empty}</Text>
          <Icon size={20} color={c.inkMuted} />
        </Press>
        {open ? (
          <Animated.View entering={FadeIn.duration(200)} style={{ borderTopWidth: 1, borderTopColor: c.divider }}>
            {children}
            <View style={{ flexDirection: 'row', justifyContent: 'flex-end', paddingHorizontal: 4, paddingBottom: 4 }}>
              {onClear && shown ? <Button label="Clear this" variant="text" size="sm" onPress={() => { onClear(); setOpen(false); }} /> : null}
              <Button label="Done" variant="text" size="sm" onPress={() => { if (!shown) onTake(); setOpen(false); }} />
            </View>
          </Animated.View>
        ) : null}
      </View>
      {error ? <Text variant="bodySm" color="alert" accessibilityLiveRegion="polite">{error}</Text> : hint ? <Text variant="labelSm" color="inkSubtle" weight="regular">{hint}</Text> : null}
    </View>
  );
}

export function DatePick({ label, name, value, onChange, from, to = today(), rest = to, clear = true }: {
  label?: string; name: string; value: string; onChange: (iso: string) => void; from?: string; to?: string; rest?: string; clear?: boolean;
}) {
  const first = from ?? `${Number(to.slice(0, 4)) - 60}-01-01`;
  // A date from before the wheels begin still has to show as it is.
  const low = value && value < first ? value : first; const high = value && value > to ? value : to;
  return (
    <Opener label={label} name={label ?? name} shown={value ? fmt(value, { day: 'numeric', month: 'long', year: 'numeric' }) : ''} empty="Choose a date" onTake={() => onChange(rest)} onClear={clear ? () => onChange('') : undefined}>
      <DateWheels value={value} rest={rest} from={low} to={high} onChange={onChange} />
    </Opener>
  );
}

export function NumberPick({ label, value, onChange, min, max, step = 1, rest = min, unit, hint, error, clear = true }: {
  label: string; value: string; onChange: (v: string) => void; min: number; max: number; step?: number; rest?: number; unit?: string; hint?: string; error?: string | null; clear?: boolean;
}) {
  const tr = useTr();
  const items = useMemo(() => Array.from({ length: Math.round((max - min) / step) + 1 }, (_, i) => String(min + i * step)), [min, max, step]);
  const n = value === '' ? rest : Number(value);
  const index = Math.max(0, Math.min(items.length - 1, Math.round((n - min) / step)));
  const pick = useCallback((i: number) => onChange(items[i]), [items, onChange]);
  return (
    <Opener label={label} name={label} shown={value === '' ? '' : unit ? `${value} ${tr(unit)}` : value} empty="Choose" hint={hint} error={error} onTake={() => onChange(items[index])} onClear={clear ? () => onChange('') : undefined}>
      <Drum><Wheel label={label} items={items} index={index} onIndex={pick} /></Drum>
    </Opener>
  );
}
