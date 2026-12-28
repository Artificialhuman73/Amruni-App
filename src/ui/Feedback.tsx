import { useEffect, type ComponentType, type ReactNode } from 'react';
import { ActivityIndicator, View, type DimensionValue, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { useTheme } from '@/theme/ThemeProvider';
import { motion } from '@/theme/tokens';
import { Text } from './Text';
import { Button } from './Button';
import { WifiOff } from './icons';
import { useOnline } from '@/lib/network';

/** Shimmer placeholder in the real layout: skeletons, not spinners, on full screens. */
export function Skeleton({ w = '100%', h = 14, r = 8, style }: { w?: DimensionValue; h?: number; r?: number; style?: StyleProp<ViewStyle> }) {
  const { c } = useTheme();
  const reduce = useReducedMotion();
  const p = useSharedValue(0.55);
  useEffect(() => {
    if (reduce) return;
    p.value = withRepeat(withTiming(1, { duration: 700, easing: Easing.inOut(Easing.quad) }), -1, true);
  }, [reduce, p]);
  const a = useAnimatedStyle(() => ({ opacity: p.value }));
  return <Animated.View style={[{ width: w, height: h, borderRadius: r, backgroundColor: c.surface2 }, a, style]} />;
}

export function Loading({ label = 'Loading' }: { label?: string }) {
  const { c } = useTheme();
  return (
    <View accessibilityRole="progressbar" accessibilityLabel={label} style={{ paddingVertical: 48, alignItems: 'center' }}>
      <ActivityIndicator color={c.brand} />
    </View>
  );
}

type IconT = ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;

/** Empty or error state: says what happened and what to do, in her words. */
export function EmptyState({ icon: Icon, title, body, action, onAction, tone = 'neutral' }: {
  icon?: IconT; title: string; body?: string; action?: string; onAction?: () => void; tone?: 'neutral' | 'error' | 'soft';
}) {
  const { c } = useTheme();
  return (
    <View style={{ alignItems: 'center', paddingVertical: 28, paddingHorizontal: 12, gap: 8 }}>
      {Icon ? (
        <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: tone === 'error' ? c.emergencySoft : c.brandSoft, alignItems: 'center', justifyContent: 'center', marginBottom: 4 }}>
          <Icon size={26} color={tone === 'error' ? c.emergency : c.brand} strokeWidth={1.8} />
        </View>
      ) : null}
      <Text variant="titleSm" align="center">{title}</Text>
      {body ? <Text variant="bodySm" color="inkMuted" align="center" style={{ maxWidth: 300 }}>{body}</Text> : null}
      {action && onAction ? <View style={{ marginTop: 8, alignSelf: 'stretch' }}><Button label={action} onPress={onAction} variant={tone === 'error' ? 'outlined' : 'filled'} size="sm" /></View> : null}
    </View>
  );
}

/** "No signal" banner. `kept` only where a change really waits in the outbox: nothing is promised that would be lost. */
export function OfflineBanner({ kept = false }: { kept?: boolean }) {
  const { c } = useTheme();
  const online = useOnline();
  if (online) return null;
  return (
    <View accessibilityLiveRegion="polite" style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingVertical: 10, backgroundColor: c.toast }}>
      <WifiOff size={18} color={c.onToast} />
      <Text variant="bodySm" style={{ flex: 1, color: c.onToast }}>{kept ? 'No signal. What you log is kept and sent later.' : 'No signal. This is what loaded last.'}</Text>
    </View>
  );
}

export function ProgressBar({ value, segments, color }: { value?: number; segments?: { total: number; done: number }; color?: string }) {
  const { c } = useTheme();
  const on = color ?? c.brand;
  if (segments) {
    return (
      <View style={{ flex: 1, flexDirection: 'row', gap: 4 }}>
        {Array.from({ length: segments.total }, (_, i) => (
          <View key={i} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: i < segments.done ? on : c.border }} />
        ))}
      </View>
    );
  }
  return (
    <View style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: c.border, overflow: 'hidden' }}>
      <Fill value={Math.max(0, Math.min(1, value ?? 0))} color={on} />
    </View>
  );
}

/** Grows from the left by transform, so a step forward reads as progress and costs no layout. */
function Fill({ value, color }: { value: number; color: string }) {
  const p = useSharedValue(value);
  useEffect(() => { p.value = withTiming(value, { duration: motion.slow, easing: motion.expo }); }, [value, p]);
  const a = useAnimatedStyle(() => ({ transform: [{ scaleX: p.value }] }));
  return <Animated.View style={[{ width: '100%', height: '100%', borderRadius: 2, backgroundColor: color, transformOrigin: 'left' }, a]} />;
}

/** Shared heading row for list sections. */
export function SectionHeader({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <Text variant="titleSm" accessibilityRole="header" style={{ flex: 1 }}>{title}</Text>
      {action ? <Text variant="label" weight="bold" color="brand" onPress={onAction} accessibilityRole="button" style={{ paddingVertical: 8 }}>{action}</Text> : null}
    </View>
  );
}

export const Spacer = ({ h = 12 }: { h?: number }) => <View style={{ height: h }} />;
export const Stack = ({ gap = 12, children, style }: { gap?: number; children: ReactNode; style?: StyleProp<ViewStyle> }) => <View style={[{ gap }, style]}>{children}</View>;
