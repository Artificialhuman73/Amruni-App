import { requireNativeView, requireOptionalNativeModule } from 'expo';
import type { ComponentType } from 'react';
import type * as Shared from './LiquidGlass';

const native = requireOptionalNativeModule<{ level: 0 | 1 | 2 }>('LiquidGlass');
export const GLASS_LEVEL = native?.level ?? 0;
export const GlassTarget = (native ? requireNativeView('LiquidGlass', 'GlassTarget') : null) as typeof Shared.GlassTarget;
export const NativeGlass = (native ? requireNativeView('LiquidGlass', 'Glass') : null) as ComponentType<Shared.NativeGlassProps> | null;
