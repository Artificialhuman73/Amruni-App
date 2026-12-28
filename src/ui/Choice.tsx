import { View } from 'react-native';
import type { ReactNode } from 'react';
import Animated, { FadeOut, ZoomIn } from 'react-native-reanimated';
import { useTheme } from '@/theme/ThemeProvider';
import { useTr } from '@/lib/i18n';
import { tap } from '@/lib/haptics';
import { Press } from './Press';
import { Radio } from './Controls';
import { Text } from './Text';
import { Check } from './icons';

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

export function Tick({ on }: { on: boolean }) {
  const { c } = useTheme();
  return (
    <View style={{ width: 22, height: 22, borderRadius: 7, borderWidth: 1.5, borderColor: on ? c.brand : c.borderStrong, overflow: 'hidden' }}>
      {on ? <Animated.View entering={ZoomIn.duration(180)} exiting={FadeOut.duration(100)} style={{ flex: 1, backgroundColor: c.brand, alignItems: 'center', justifyContent: 'center' }}><Check size={13} color={c.onBrand} strokeWidth={3} /></Animated.View> : null}
    </View>
  );
}
