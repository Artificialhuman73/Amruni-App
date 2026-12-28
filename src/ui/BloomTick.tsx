import { useEffect } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Ellipse, Path } from 'react-native-svg';
import Animated, { Easing, useAnimatedProps, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { confirm, feel } from '@/lib/haptics';
import { useTheme } from '@/theme/ThemeProvider';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const AnimatedPath = Animated.createAnimatedComponent(Path);

/**
 * Something real was settled: a visit, an order, a place at a camp. The ring draws
 * (600 ms), then the tick (350 ms), then a flower opens behind it. The success
 * haptic lands with the tick, one soft pulse with the petals, so callers play none.
 */
export function BloomTick({ label }: { label: string }) {
  const { c } = useTheme();
  const ring = useSharedValue(0);
  const tick = useSharedValue(0);
  const burst = useSharedValue(0);
  useEffect(() => {
    ring.value = withDelay(200, withTiming(1, { duration: 600, easing: Easing.bezier(0.65, 0, 0.35, 1) }));
    tick.value = withDelay(750, withTiming(1, { duration: 350, easing: Easing.bezier(0.65, 0, 0.35, 1) }, (done) => { if (done) burst.value = withTiming(1, { duration: 900, easing: Easing.out(Easing.cubic) }); }));
    const t = setTimeout(confirm, 1000);
    const open = setTimeout(() => feel('soft'), 1450);
    return () => { clearTimeout(t); clearTimeout(open); };
  }, [ring, tick, burst]);
  const ringProps = useAnimatedProps(() => ({ strokeDashoffset: 226 * (1 - ring.value) }));
  const tickProps = useAnimatedProps(() => ({ strokeDashoffset: 48 * (1 - tick.value) }));
  const burstStyle = useAnimatedStyle(() => ({ opacity: burst.value, transform: [{ rotate: `${(1 - burst.value) * -40}deg` }, { scale: 0.55 + burst.value * 0.45 }] }));
  return (
    <View style={{ width: 96, height: 96, margin: 32 }}>
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: -32, top: -32, width: 160, height: 160, zIndex: 0 }, burstStyle]}>
        <Svg width={160} height={160} viewBox="-80 -80 160 160" accessible={false}>
          {Array.from({ length: 8 }, (_, i) => <Ellipse key={i} cx={0} cy={-52} rx={17} ry={26} fill={c.brandSoft} transform={`rotate(${i * 45})`} />)}
        </Svg>
      </Animated.View>
      <Svg width={96} height={96} viewBox="0 0 80 80" style={{ zIndex: 1 }} accessible accessibilityLabel={label}>
        <Circle cx={40} cy={40} r={36} fill={c.surface} />
        <AnimatedCircle cx={40} cy={40} r={36} fill="none" stroke={c.brand} strokeWidth={4} strokeLinecap="round" strokeDasharray={226} animatedProps={ringProps} transform="rotate(-90 40 40)" />
        <AnimatedPath d="M25 41l10 10 20-22" fill="none" stroke={c.brand} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={48} animatedProps={tickProps} />
      </Svg>
    </View>
  );
}
