import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter, useSegments, type Href } from 'expo-router';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { interpolate, useAnimatedStyle, useDerivedValue, useReducedMotion, useSharedValue, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useTheme } from '@/theme/ThemeProvider';
import { useApp } from '@/store/app';
import { Text } from './Text';
import { Glass } from './Glass';
import { Press } from './Press';
import { Home, Video, Calendar, HeartPulse } from './icons';
import { tap, strong } from '@/lib/haptics';
import { useSnackbar } from './Snackbar';
import { useLayout } from './layout';
import { useSpoken } from '@/lib/i18n';

/**
 * The dock: one capsule of liquid glass, floating over the page, with SOS set
 * into the middle of it. The lens that marks where you are is a drop: its
 * leading edge leaves first and the trailing edge catches up. It can also be
 * dragged, and lands on the nearest place. SOS is only ever a tap: a drag that
 * ends on it slides on to a tab, so nobody opens it by accident.
 */
const ITEMS = [
  { route: 'index', href: '/(app)/(tabs)', label: 'Home', Icon: Home, col: 0 },
  { route: 'consult', href: '/(app)/(tabs)/consult', label: 'Consult', Icon: Video, col: 1 },
  { route: 'track', href: '/(app)/(tabs)/track', label: 'Track', Icon: Calendar, col: 3 },
  { route: 'help', href: '/(app)/(tabs)/help', label: 'Help', Icon: HeartPulse, col: 4 },
] as const;

const THICK = 66;
const PAD = 5;
const MAX = 460;
/** Room the dock takes above the system bar, for whatever floats over it. */
export const NAV_HEIGHT = THICK + 16;
const LEAD = { dampingRatio: 0.86, duration: 300 };
const TRAIL = { dampingRatio: 0.92, duration: 520 };

/** The nearest tab to a place along the dock. The middle belongs to SOS, so it is skipped. */
const nearest = (at: number, step: number) => {
  'worklet';
  const n = at / step - 0.5;
  let best = 0;
  for (const k of [0, 1, 3, 4]) if (Math.abs(k - n) < Math.abs(best - n)) best = k;
  return best;
};

function Tab({ item, on, step, cross, rail, start, end, lift, onPress }: {
  item: (typeof ITEMS)[number]; on: boolean; step: number; cross: number; rail: boolean; start: SharedValue<number>; end: SharedValue<number>; lift: SharedValue<number>; onPress: () => void;
}) {
  const say = useSpoken();
  const { c } = useTheme();
  const mid = (item.col + 0.5) * step;
  // Colour and size follow the drop itself, not the route, so they change as it passes over.
  const near = useDerivedValue(() => Math.max(0, 1 - Math.abs((start.value + end.value) / 2 - mid) / (step * 0.7)));
  const lit = useAnimatedStyle(() => ({ opacity: near.value }));
  const dim = useAnimatedStyle(() => ({ opacity: 1 - near.value }));
  const grow = useAnimatedStyle(() => ({ transform: [{ scale: 1 + near.value * (0.04 + 0.12 * lift.value) }] }));
  const face = (color: string, bold: boolean) => (
    <View style={{ alignItems: 'center', gap: 3 }}>
      <item.Icon size={22} color={color} strokeWidth={bold ? 2.4 : 2} />
      <Text variant="labelSm" weight={bold ? 'bold' : 'semi'} style={{ fontSize: 11.5, lineHeight: 14, color }} maxFontSizeMultiplier={1.15} numberOfLines={1}>{item.label}</Text>
    </View>
  );
  return (
    <Press to={0.92} accessibilityRole="tab" accessibilityLabel={say(item.label)} accessibilityState={{ selected: on }} onPress={onPress}
      style={{ width: rail ? cross : step, height: rail ? step : cross, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View style={grow} importantForAccessibility="no-hide-descendants">
        <Animated.View style={dim}>{face(c.inkMuted, false)}</Animated.View>
        <Animated.View style={[{ position: 'absolute', top: 0, left: -24, right: -24, alignItems: 'center' }, lit]}>{face(c.brand, true)}</Animated.View>
      </Animated.View>
    </Press>
  );
}

export function NavBar() {
  const { c, dark } = useTheme();
  const router = useRouter();
  const segments = useSegments() as string[];
  const { insets, width, height, rail } = useLayout();
  const snack = useSnackbar();
  const reduce = useReducedMotion();
  const plain = useApp((s) => s.prefs.largeUi);

  const room = rail ? Math.min(height - insets.top - insets.bottom - 24, 420) : Math.min(width - insets.left - insets.right - 28, MAX);
  const step = (room - PAD * 2) / 5;
  const cross = THICK - PAD * 2;

  // Screens pushed on top leave the dock where it was.
  const here = segments[1] === '(tabs)';
  const last = useRef<string>('index');
  if (here) last.current = segments[2] ?? 'index'; // eslint-disable-line react-hooks/refs
  const active = ITEMS.find((i) => i.route === last.current) ?? ITEMS[0]; // eslint-disable-line react-hooks/refs

  useEffect(() => { snack.reserve('dock', here && !rail ? NAV_HEIGHT : 0); return () => snack.reserve('dock', 0); }, [snack, rail, here]);

  const start = useSharedValue(active.col * step);
  const end = useSharedValue((active.col + 1) * step);
  const lift = useSharedValue(0);
  const flow = (col: number) => {
    'worklet';
    const a = col * step; const b = a + step;
    if (reduce) { start.value = withTiming(a, { duration: 120 }); end.value = withTiming(b, { duration: 120 }); return; }
    const forward = a > start.value;
    start.value = withSpring(a, forward ? TRAIL : LEAD);
    end.value = withSpring(b, forward ? LEAD : TRAIL);
  };

  // The drop leaves with the finger. Waiting for the route would hold it until the new page is drawn.
  const aim = useSharedValue(-1);
  useEffect(() => {
    if (aim.value !== active.col) flow(active.col);
    aim.value = -1;
  }, [active.col, step, reduce]); // eslint-disable-line react-hooks/exhaustive-deps
  const go = (col: number) => {
    const to = ITEMS.find((i) => i.col === col);
    if (!to) return;
    if (to.route === active.route) { flow(col); return; }
    aim.value = col; flow(col);
    tap(); router.navigate(to.href as Href);
  };

  const pan = Gesture.Pan().maxPointers(1)
    .onStart(() => { 'worklet'; lift.value = withSpring(1, LEAD); });
  if (rail) pan.activeOffsetY([-8, 8]); else pan.activeOffsetX([-8, 8]);
  pan.onUpdate((e) => {
    'worklet';
    const at = Math.max(step / 2, Math.min(room - PAD * 2 - step / 2, (rail ? e.y : e.x) - PAD));
    start.value = withSpring(at - step / 2, { dampingRatio: 1, duration: 140 });
    end.value = withSpring(at + step / 2, { dampingRatio: 1, duration: 140 });
  }).onEnd((e) => {
    'worklet';
    const at = (rail ? e.y : e.x) - PAD + (rail ? e.velocityY : e.velocityX) * 0.09;
    const col = nearest(at, step);
    flow(col);
    scheduleOnRN(go, col);
  }).onFinalize(() => { 'worklet'; lift.value = withSpring(0, TRAIL); });

  const drop = useAnimatedStyle(() => {
    const size = Math.max(cross * 0.8, end.value - start.value);
    // A drop that is pulled long gets thinner.
    const thin = interpolate(size, [step, step * 2.4], [1, 0.8], 'clamp') * (1 + 0.14 * lift.value);
    return rail ? { width: cross, height: size, transform: [{ translateY: start.value }, { scaleX: thin }] } : { width: size, height: cross, transform: [{ translateX: start.value }, { scaleY: thin }] };
  });
  // At rest the drop is a soft tint that is easy to read on. Held or travelling, it clears into glass.
  const wet = useDerivedValue(() => Math.max(lift.value, interpolate(end.value - start.value, [step * 1.04, step * 1.5], [0, 1], 'clamp')));
  const fill = useAnimatedStyle(() => ({ opacity: 1 - 0.8 * wet.value }));
  const lens = useAnimatedStyle(() => ({ opacity: wet.value }));
  const swell = useAnimatedStyle(() => ({ transform: [{ scale: 1 + 0.015 * lift.value }] }));

  return (
    <View pointerEvents="box-none" style={rail
      ? { position: 'absolute', left: insets.left + 10, top: insets.top, bottom: insets.bottom, justifyContent: 'center' }
      : { position: 'absolute', left: 0, right: 0, bottom: Math.max(insets.bottom + 2, 14), alignItems: 'center' }}>
      <GestureDetector gesture={pan}>
        <Animated.View accessibilityRole="tablist" style={[{ width: rail ? THICK : room, height: rail ? room : THICK, borderRadius: THICK / 2, boxShadow: dark ? '0 10px 30px rgba(0,0,0,0.45)' : '0 10px 30px rgba(60,10,30,0.18), 0 1px 4px rgba(60,10,30,0.10)' }, swell]}>
          <Glass behind="tabs" solid={plain} />
          <View style={{ position: 'absolute', top: PAD, left: PAD, right: PAD, bottom: PAD, flexDirection: rail ? 'column' : 'row' }}>
            <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 0, left: 0, width: cross, height: cross }, drop]}>
              <Animated.View style={[StyleSheet.absoluteFill, lens]}><Glass behind="tabs" clear /></Animated.View>
              <Animated.View style={[StyleSheet.absoluteFill, { borderRadius: 999, backgroundColor: dark ? 'rgba(255,190,214,0.17)' : 'rgba(164,42,94,0.11)' }, fill]} />
            </Animated.View>
            {[0, 1, 2, 3, 4].map((i) => {
              const item = ITEMS.find((it) => it.col === i);
              if (item) return <Tab key={item.route} item={item} on={active.route === item.route} step={step} cross={cross} rail={rail} start={start} end={end} lift={lift} onPress={() => go(item.col)} />;
              const d = Math.min(cross, step - 2, 54);
              return (
                <View key="sos" style={{ width: rail ? cross : step, height: rail ? step : cross, alignItems: 'center', justifyContent: 'center' }}>
                  <Press to={0.92} accessibilityRole="button" accessibilityLabel="SOS emergency" hitSlop={6} onPress={() => { strong(); router.push('/(app)/sos'); }}
                    style={{ width: d, height: d, borderRadius: d / 2, backgroundColor: c.emergency, alignItems: 'center', justifyContent: 'center', boxShadow: 'inset 0 1.5px 1px rgba(255,255,255,0.45), inset 0 -2px 3px rgba(80,0,10,0.35)' }}>
                    <Text variant="label" weight="bold" style={{ color: '#FFFFFF', fontSize: 14, letterSpacing: 0.4 }} maxFontSizeMultiplier={1.1}>SOS</Text>
                  </Press>
                </View>
              );
            })}
          </View>
        </Animated.View>
      </GestureDetector>
    </View>
  );
}
