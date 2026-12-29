import { ActivityIndicator, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import type { ComponentType, ReactNode } from 'react';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, shadow } from '@/theme/tokens';
import { light } from '@/lib/haptics';
import { Press } from './Press';
import { Text } from './Text';

type Variant = 'filled' | 'tonal' | 'outlined' | 'text' | 'danger' | 'dangerSoft';
type Props = {
  label: string;
  onPress?: () => void;
  variant?: Variant;
  /** 56 for the one primary action on a screen, 52 for secondary, 44 for in-card. */
  size?: 'lg' | 'md' | 'sm';
  icon?: ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
  children?: ReactNode;
  /** Literal colours for buttons that sit on a mood field. */
  bg?: string;
  fg?: string;
};

const HEIGHT = { lg: 56, md: 52, sm: 44 } as const;

/**
 * Material 3 buttons, themed. Press gives the instant feedback, then a light
 * haptic follows on release.
 */
export function Button({ label, onPress, variant = 'filled', size = 'lg', icon: Icon, loading, disabled, style, accessibilityLabel, bg, fg }: Props) {
  const { c } = useTheme();

  const v = {
    filled: { bg: c.brand, fg: c.onBrand, border: 'transparent', ripple: 'rgba(255,255,255,0.2)', fx: size === 'lg' ? shadow.brand : null },
    tonal: { bg: c.brandSoft, fg: c.onBrandSoft, border: 'transparent', ripple: c.brandWash, fx: null },
    outlined: { bg: c.surface, fg: c.ink, border: c.borderStrong, ripple: c.brandWash, fx: null },
    text: { bg: 'transparent', fg: c.brand, border: 'transparent', ripple: c.brandWash, fx: null },
    danger: { bg: c.emergency, fg: '#FFFFFF', border: 'transparent', ripple: 'rgba(255,255,255,0.2)', fx: null },
    dangerSoft: { bg: c.emergencySoft, fg: c.alert, border: c.emergency, ripple: c.emergencySoft, fx: null },
  }[variant];

  const isOff = disabled || loading;
  // Off is a quiet grey with readable words, not a faded copy of the button. Words often say why it is off.
  const quiet = !!disabled && !loading && !bg && variant !== 'text';
  const fgColor = quiet ? c.inkMuted : fg ?? v.fg;

  return (
    <Press
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: !!isOff, busy: !!loading }}
      disabled={isOff}
      onPress={() => { light(); onPress?.(); }}
      android_ripple={{ color: v.ripple, borderless: false }}
      style={[
        styles.base,
        { minHeight: HEIGHT[size], paddingVertical: 8, backgroundColor: quiet ? c.surface2 : bg ?? v.bg, borderColor: quiet ? c.borderStrong : v.border, borderWidth: quiet || variant === 'outlined' || variant === 'dangerSoft' ? 1.5 : 0, opacity: isOff && !quiet ? 0.5 : 1 },
        quiet ? null : v.fx,
        variant === 'text' && { minHeight: 48 },
        style,
      ]}
    >
      <View style={styles.row}>
        {loading ? <ActivityIndicator color={fgColor} /> : (
          <>
            {Icon ? <Icon size={20} color={fgColor} strokeWidth={2} /> : null}
            <Text variant={size === 'lg' ? 'button' : 'label'} weight="bold" align="center" maxFontSizeMultiplier={1.4} style={{ flexShrink: 1, color: fgColor, fontSize: size === 'sm' ? 14 : size === 'md' ? 15 : 16 }}>{label}</Text>
          </>
        )}
      </View>
    </Press>
  );
}

const styles = StyleSheet.create({
  base: { borderRadius: radius.lg, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', paddingHorizontal: 20 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
});
