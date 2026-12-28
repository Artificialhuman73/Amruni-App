import { StyleSheet, View, type StyleProp, type ViewProps, type ViewStyle } from 'react-native';
import type { ReactNode } from 'react';
import { useTheme } from '@/theme/ThemeProvider';
import { radius } from '@/theme/tokens';
import { light } from '@/lib/haptics';
import { Press } from './Press';

type CardProps = ViewProps & { padded?: boolean | number; tint?: string; borderColor?: string; onPress?: () => void; label?: string; style?: StyleProp<ViewStyle>; children?: ReactNode };

/** The one container. Hairline border, no heavy shadow: tonal, not floaty. */
export function Card({ padded = true, tint, borderColor, onPress, label, style, children, ...rest }: CardProps) {
  const { c } = useTheme();
  const base: ViewStyle = {
    backgroundColor: tint ?? c.surface, borderColor: borderColor ?? c.border, borderWidth: StyleSheet.hairlineWidth * 2,
    borderRadius: radius.card, padding: padded === true ? 14 : padded === false ? 0 : padded, overflow: 'hidden',
  };
  if (onPress) {
    return (
      <Press accessibilityRole="button" accessibilityLabel={label} onPress={() => { light(); onPress(); }}
        android_ripple={{ color: c.brandWash }} style={[base, style]} {...rest}>
        {children}
      </Press>
    );
  }
  return <View style={[base, style]} {...rest}>{children}</View>;
}

export function Divider({ inset = 0 }: { inset?: number }) {
  const { c } = useTheme();
  return <View style={{ height: StyleSheet.hairlineWidth * 2, backgroundColor: c.divider, marginLeft: inset }} />;
}

/** A grouped list: rows inside one card, separated by hairlines. */
export function Group({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <Card padded={false} style={[{ paddingHorizontal: 14 }, style]}>{children}</Card>;
}

export function Tag({ label, bg, fg, style }: { label: string; bg: string; fg: string; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ alignSelf: 'flex-start', height: 24, paddingHorizontal: 9, borderRadius: radius.full, backgroundColor: bg, justifyContent: 'center' }, style]}>
      <TagText color={fg}>{label}</TagText>
    </View>
  );
}

import { Text } from './Text';
function TagText({ color, children }: { color: string; children: string }) {
  return <Text variant="labelSm" weight="bold" color={color} style={{ fontSize: 11.5 }}>{children}</Text>;
}

export function SectionLabel({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <Text variant="overline" color="inkMuted" accessibilityRole="header" style={style as never}>{children}</Text>;
}

export function Avatar({ name, size = 52, tone = 'brand' }: { name: string; size?: number; tone?: 'brand' | 'sky' | 'success' | 'warning' | 'mauve' }) {
  const { c } = useTheme();
  const t = {
    brand: [c.brandSoft, c.brand], sky: [c.skySoft, c.sky], success: [c.successSoft, c.success], warning: [c.warningSoft, c.warning], mauve: [c.mauveSoft, c.mauve],
  }[tone];
  const ini = name.replace(/^(Dr\.?|Mr\.?|Ms\.?|Mrs\.?)\s+/i, '').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  return (
    <View style={{ width: size, height: size, borderRadius: size * 0.3, backgroundColor: t[0], alignItems: 'center', justifyContent: 'center' }}>
      <Text variant="titleSm" color={t[1]} style={{ fontSize: size * 0.33 }}>{ini}</Text>
    </View>
  );
}
