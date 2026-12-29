import { Pressable, StyleSheet, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import type { ReactNode } from 'react';
import { useSpoken } from '@/lib/i18n';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
const IN = { duration: 60 };
const OUT = { duration: 220 };

type Props = Omit<PressableProps, 'style' | 'children'> & { style?: StyleProp<ViewStyle>; children?: ReactNode; to?: number };

/**
 * Anything that can be pressed dims and gives a little the instant a finger
 * lands, and comes back from wherever it is if the finger leaves early. Use this
 * and not a plain Pressable: an iPhone has no ripple, so a plain one shows
 * nothing. The haptic belongs in onPress, so the eye always goes first.
 */
export function Press({ style, children, to = 0.97, onPressIn, onPressOut, android_ripple, accessibilityLabel, ...rest }: Props) {
  const say = useSpoken();
  const p = useSharedValue(0);
  const reduce = useReducedMotion();
  const full = Number(StyleSheet.flatten(style)?.opacity ?? 1);
  const a = useAnimatedStyle(() => ({ opacity: full * (1 - 0.35 * p.value), transform: [{ scale: reduce ? 1 : 1 - (1 - to) * p.value }] }));
  return (
    <AnimatedPressable
      {...rest}
      accessibilityLabel={accessibilityLabel ? say(accessibilityLabel) : undefined}
      // Drawn in front, where the rounded corners clip it.
      android_ripple={android_ripple ? { foreground: true, ...android_ripple } : undefined}
      onPressIn={(e) => { p.value = withTiming(1, IN); onPressIn?.(e); }}
      onPressOut={(e) => { p.value = withTiming(0, OUT); onPressOut?.(e); }}
      style={[style, a]}
    >
      {children}
    </AnimatedPressable>
  );
}
