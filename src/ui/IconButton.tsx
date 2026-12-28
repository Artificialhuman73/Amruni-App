import { Pressable, View } from 'react-native';
import type { ComponentType } from 'react';
import { useTheme } from '@/theme/ThemeProvider';
import { useTr } from '@/lib/i18n';
import { light } from '@/lib/haptics';

type Props = {
  icon: ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;
  /** Icon-only buttons must be named for TalkBack. */
  label: string;
  onPress?: () => void;
  color?: string;
  size?: number;
  bg?: string;
  disabled?: boolean;
};

/** 48 dp target around a 22 dp glyph. */
export function IconButton({ icon: Icon, label, onPress, color, size = 22, bg, disabled }: Props) {
  const { c } = useTheme();
  const tr = useTr();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={tr(label)}
      disabled={disabled}
      onPress={() => { light(); onPress?.(); }}
      android_ripple={{ color: c.brandWash, borderless: true, radius: 24 }}
      style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 24, opacity: disabled ? 0.4 : 1 }}
    >
      <View style={bg ? { width: 40, height: 40, borderRadius: 20, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' } : undefined}>
        <Icon size={size} color={color ?? c.ink} strokeWidth={2} />
      </View>
    </Pressable>
  );
}
