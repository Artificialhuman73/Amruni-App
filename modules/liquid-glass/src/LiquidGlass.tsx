import type { ComponentType, ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

type TargetProps = { name: string; style?: StyleProp<ViewStyle>; children?: ReactNode };
export type NativeGlassProps = {
  target: string; blur?: number; depth?: number; bend?: number; shine?: number; tint: string;
  style?: StyleProp<ViewStyle>; pointerEvents?: 'none' | 'auto' | 'box-none' | 'box-only';
};
/** Android has its own file. Elsewhere there is nothing to look through. */
export const GLASS_LEVEL: 0 | 1 | 2 = 0;
export const GlassTarget: ComponentType<TargetProps> | null = null;
export const NativeGlass: ComponentType<NativeGlassProps> | null = null;
