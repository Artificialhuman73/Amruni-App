import { useCallback, useMemo, useState } from 'react';
import { View } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { useApp } from '@/store/app';
import { ageFromDob, daysInMonth, fmt, pad } from '@/lib/dates';
import { useTr } from '@/lib/i18n';
import { Button } from './Button';
import { DateFields } from './DateFields';
import { Text } from './Text';
import { ROW, Wheel, WHEEL_H } from './Wheel';

type Raw = { d: string; m: string; y: string };
const SPAN = 110;

/**
 * Date of birth on three rolling wheels, with typing one tap away. The wheels
 * have to rest somewhere, so nothing is recorded until the year has been
 * chosen: a birthday nobody picked must not decide someone's care.
 */
export function BirthDate({ raw, onRaw }: { raw: Raw; onRaw: (r: Raw) => void }) {
  const { c, dark } = useTheme();
  const tr = useTr();
  const lang = useApp((s) => s.prefs.language);
  const now = new Date();
  const top = new Date().getFullYear();
  const known = raw.y.length === 4 && Number(raw.m) >= 1 && Number(raw.m) <= 12 && Number(raw.d) >= 1;
  const [typing, setTyping] = useState(false);
  const [at, setAt] = useState(() => (known ? { d: Number(raw.d), m: Number(raw.m), y: Number(raw.y) } : { d: 15, m: 6, y: top - 30 }));
  const [picked, setPicked] = useState(known);

  const years = useMemo(() => Array.from({ length: SPAN + 1 }, (_, i) => String(top - SPAN + i)), [top]);
  const months = useMemo(() => Array.from({ length: 12 }, (_, i) => fmt(`2024-${pad(i + 1)}-01`, { month: 'long' }, lang === 'kn' ? 'kn-IN' : 'en-IN')), [lang]);
  const count = daysInMonth(at.y, at.m - 1);
  const days = useMemo(() => Array.from({ length: count }, (_, i) => String(i + 1)), [count]);

  const move = useCallback((p: Partial<typeof at>, year = false) => {
    const next = { ...at, ...p };
    next.d = Math.min(next.d, daysInMonth(next.y, next.m - 1));
    setAt(next);
    const ready = picked || year;
    if (ready) { setPicked(true); onRaw({ d: String(next.d), m: String(next.m), y: String(next.y) }); }
  }, [at, picked, onRaw]);

  const iso = `${at.y}-${pad(at.m)}-${pad(at.d)}`;
  const age = ageFromDob(iso);
  const future = new Date(at.y, at.m - 1, at.d).getTime() > now.getTime();

  if (typing) {
    return (
      <View style={{ gap: 4 }}>
        <DateFields raw={raw} onRaw={onRaw} maxToday autoFocus label="Date of birth" />
        <View style={{ alignSelf: 'flex-start', marginLeft: -20 }}>
          <Button label="Use the wheels" variant="text" size="sm" onPress={() => {
            if (known) { const y = Math.max(top - SPAN, Math.min(top, Number(raw.y))); const m = Number(raw.m); setAt({ y, m, d: Math.min(Number(raw.d), daysInMonth(y, m - 1)) }); setPicked(true); }
            setTyping(false);
          }} />
        </View>
      </View>
    );
  }
  return (
    <View style={{ gap: 4 }}>
      <View style={{ height: WHEEL_H, flexDirection: 'row', borderRadius: 20, paddingHorizontal: 12, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, overflow: 'hidden' }}>
        <View pointerEvents="none" style={{ position: 'absolute', left: 10, right: 10, top: ROW * 2, height: ROW, borderRadius: 12, backgroundColor: dark ? c.surface2 : c.brandSoft }} />
        <Wheel label="Day" items={days} index={at.d - 1} onIndex={(i) => move({ d: i + 1 })} flex={0.8} />
        <Wheel label="Month" items={months} index={at.m - 1} onIndex={(i) => move({ m: i + 1 })} flex={1.7} />
        <Wheel label="Year" items={years} index={at.y - (top - SPAN)} onIndex={(i) => move({ y: top - SPAN + i }, true)} flex={1.1} />
      </View>
      <View style={{ minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Text variant="body" color={picked ? 'ink' : 'inkMuted'} weight={picked ? 'semi' : 'regular'} style={{ flex: 1 }} accessibilityLiveRegion="polite">
          {!picked ? 'Roll to your birthday, year included' : future ? 'That date is in the future' : tr('{age} years old', { age: age ?? 0 })}
        </Text>
        <View style={{ marginRight: -20 }}><Button label="Type it instead" variant="text" size="sm" onPress={() => setTyping(true)} /></View>
      </View>
    </View>
  );
}
