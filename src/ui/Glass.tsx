import type { ReactNode } from 'react';
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { GLASS_LEVEL, GlassTarget, NativeGlass } from '../../modules/liquid-glass';
import { useTheme } from '@/theme/ThemeProvider';

const APPLE = Platform.OS === 'ios' && isLiquidGlassAvailable();
export const hasGlass = APPLE || GLASS_LEVEL > 0;

/** Wrap what the glass should look through to. Apple's glass sees the whole window by itself. */
export function Behind({ name, children }: { name: string; children: ReactNode }) {
  return GlassTarget ? <GlassTarget name={name} style={{ flex: 1 }}>{children}</GlassTarget> : <View style={{ flex: 1 }}>{children}</View>;
}

/**
 * Liquid glass. iOS 26 uses Apple's own; Android 12 and up uses ours, which
 * blurs the live screen and (from 13) bends it at the rim. Older phones get a
 * solid surface: words must stay readable before anything is pretty.
 * `solid` raises the tint for people who asked for larger, plainer screens.
 */
export function Glass({ behind, clear, solid, style }: { behind: string; clear?: boolean; solid?: boolean; style?: StyleProp<ViewStyle> }) {
  const { c, dark } = useTheme();
  if (APPLE && !solid) return <GlassView glassEffectStyle={clear ? 'clear' : 'regular'} colorScheme={dark ? 'dark' : 'light'} isInteractive={clear} style={[StyleSheet.absoluteFill, { borderRadius: 999 }, style]} />;
  if (NativeGlass && GLASS_LEVEL > 0) {
    const a = solid ? 'F0' : clear ? (dark ? '33' : '40') : dark ? 'A3' : 'A8';
    return <NativeGlass pointerEvents="none" target={behind} blur={clear ? 2 : 9} depth={clear ? 14 : 20} bend={clear ? 18 : 30} shine={dark ? 0.55 : 1} tint={`#${a}${dark ? '2A1722' : 'FFFFFF'}`} style={[StyleSheet.absoluteFill, style]} />;
  }
  return <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: 999, backgroundColor: clear ? c.brandSoft : c.nav, borderWidth: 1, borderColor: c.border }, style]} />;
}
