import { useEffect, useRef } from 'react';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { spring } from '@/theme/tokens';
import { Baby, Brain, Droplet, Flame, Package, Users } from '@/ui/icons';
import { useTone, type Tone } from '@/ui/Rows';
/** Until the clinic sends photographs, each category has its own drawing on its own ground. */
const LOOK: Record<string, [typeof Baby, Tone]> = { 'Period care': [Droplet, 'brand'], Menopause: [Flame, 'warning'], Postpartum: [Baby, 'mauve'], 'Mental wellness': [Brain, 'sky'], Corporate: [Users, 'success'] };
export function KitArt({ category, size = 76, count }: { category: string; size?: number; count?: number }) {
  const [Icon, tone] = LOOK[category] ?? [Package, 'neutral'];
  const [bg, fg] = useTone(tone);
  // It dips and settles each time another one goes in the basket.
  const s = useSharedValue(1);
  const before = useRef(count);
  const still = useReducedMotion();
  useEffect(() => {
    if (!still && (count ?? 0) > (before.current ?? 0)) s.value = withSequence(withTiming(0.9, { duration: 90 }), withSpring(1, { ...spring.flick, dampingRatio: 0.55 }));
    before.current = count;
  }, [count, s, still]);
  const a = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return <Animated.View style={[{ width: size, height: size, borderRadius: size * 0.22, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }, a]}><Icon size={size * 0.42} color={fg} strokeWidth={1.5} /></Animated.View>;
}
