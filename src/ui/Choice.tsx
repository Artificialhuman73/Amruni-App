import { View } from 'react-native';
import type { ReactNode } from 'react';
import { useTheme } from '@/theme/ThemeProvider';
import { useTr } from '@/lib/i18n';
import { tap } from '@/lib/haptics';
import { Press } from './Press';
import { Checkbox, Radio } from './Controls';
import { Text } from './Text';

/** One answer in a list. `single` draws a radio, `multi` a tick. The whole row is the target. */
export function ChoiceRow({ label, desc, selected, onPress, kind = 'single', trailing }: {
  label: string; desc?: string; selected: boolean; onPress: () => void; kind?: 'single' | 'multi'; trailing?: ReactNode;
}) {
  const { c } = useTheme();
  const tr = useTr();
  return (
    <Press
      accessibilityRole={kind === 'single' ? 'radio' : 'checkbox'}
      accessibilityState={{ checked: selected }}
      accessibilityLabel={desc ? `${tr(label)}. ${tr(desc)}` : tr(label)}
      onPress={() => { tap(); onPress(); }}
      android_ripple={{ color: c.brandWash }}
      style={{ minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 14, borderWidth: 1.5, overflow: 'hidden', borderColor: selected ? c.brand : c.border, backgroundColor: c.surface }}
    >
      <View style={{ flex: 1 }}>
        <Text variant="body" weight="bold">{label}</Text>
        {desc ? <Text variant="bodySm" color="inkSubtle">{desc}</Text> : null}
      </View>
      {trailing ?? (kind === 'single' ? <Radio selected={selected} /> : <Tick on={selected} />)}
    </Press>
  );
}

/** The same box as everywhere else, so a ticked answer looks one way in the whole app. */
export function Tick({ on }: { on: boolean }) {
  return <Checkbox checked={on} />;
}
