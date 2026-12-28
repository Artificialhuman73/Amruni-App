import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';
import type { ReactNode } from 'react';
import { spring } from '@/theme/tokens';
import { useSpoken } from '@/lib/i18n';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type Props = Omit<PressableProps, 'style' | 'children'> & { style?: StyleProp<ViewStyle>; children?: ReactNode; to?: number };

/**
 * Anything that can be pressed gives a little the instant a finger lands, and
 * springs back from wherever it is if the finger leaves early. The ripple is
 * Android's own feedback; the scale is ours.
 */
export function Press({ style, children, to = 0.98, onPressIn, onPressOut, android_ripple, accessibilityLabel, ...rest }: Props) {
  const say = useSpoken();
  const s = useSharedValue(1);
  const reduce = useReducedMotion();
  const a = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return (
    <AnimatedPressable
      {...rest}
      accessibilityLabel={accessibilityLabel ? say(accessibilityLabel) : undefined}
      // Drawn in front, where the rounded corners clip it.
      android_ripple={android_ripple ? { foreground: true, ...android_ripple } : undefined}
      onPressIn={(e) => { if (!reduce) s.value = withSpring(to, spring.press); onPressIn?.(e); }}
      onPressOut={(e) => { s.value = withSpring(1, spring.press); onPressOut?.(e); }}
      style={[style, a]}
    >
      {children}
    </AnimatedPressable>
  );
}
