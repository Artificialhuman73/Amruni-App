import { useEffect, useState } from 'react';
import { AccessibilityInfo, AppState, Platform, useWindowDimensions, View } from 'react-native';
import { useIsFocused, useRouter } from 'expo-router';
import { useKeepAwake } from 'expo-keep-awake';
import Svg, { Ellipse } from 'react-native-svg';
import Animated, { Easing, FadeIn, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { AppBar, Screen } from '@/ui/Screen';
import { Text } from '@/ui/Text';
import { Button } from '@/ui/Button';
import { confirm, play } from '@/lib/haptics';
import { BREATH_IN_PULSES, BREATH_OUT_PULSES } from '@/lib/pulses';
import { useTr } from '@/lib/i18n';
import { useTheme } from '@/theme/ThemeProvider';

const BREATHS = 10;
const READY = 2600, IN = 4000, OUT = 6000;
type Step = { n: number; part: 'ready' | 'in' | 'out' | 'done' };
const next = (s: Step): Step => (s.part === 'ready' ? { n: s.n, part: 'in' } : s.part === 'in' ? { n: s.n, part: 'out' } : s.n + 1 < BREATHS ? { n: s.n + 1, part: 'in' } : { n: BREATHS, part: 'done' });
const WORDS = { ready: 'Sit comfortably', in: 'Breathe in', out: 'Breathe out', done: 'Ten slow breaths' } as const;

/**
 * Ten slow breaths: in for four seconds, out for six. The flower opens and closes
 * with the breath, and each finished breath colours one of its ten petals, so
 * nothing has to be counted. The hand feels the breath coming in, so the eyes can close.
 */
export default function Breathe() {
  const router = useRouter();
  const tr = useTr();
  const { c } = useTheme();
  const { width, height, fontScale } = useWindowDimensions();
  const reduce = useReducedMotion();
  const focused = useIsFocused();
  const [here, setHere] = useState(true);
  const [step, setStep] = useState<Step>({ n: 0, part: 'ready' });
  const open = useSharedValue(0);
  useKeepAwake();

  // A call or another app stops it. It starts again from the same breath.
  useEffect(() => {
    const s = AppState.addEventListener('change', (a) => { setHere(a === 'active'); if (a !== 'active') setStep((x) => (x.part === 'done' ? x : { n: x.n, part: 'ready' })); });
    return () => s.remove();
  }, []);

  const { part } = step;
  useEffect(() => {
    if (!focused || !here) return undefined;
    if (Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(tr(WORDS[part]));
    if (part === 'done') { confirm(); open.value = withTiming(0.8, { duration: 1400, easing: Easing.inOut(Easing.sin) }); return undefined; }
    const ms = part === 'ready' ? READY : part === 'in' ? IN : OUT;
    open.value = withTiming(part === 'in' ? 1 : 0, { duration: part === 'ready' ? 900 : ms, easing: Easing.inOut(Easing.sin) });
    const quiet = part === 'ready' ? undefined : play(part === 'in' ? BREATH_IN_PULSES : BREATH_OUT_PULSES);
    const t = setTimeout(() => setStep(next), ms);
    return () => { clearTimeout(t); quiet?.(); };
  }, [step, part, focused, here, open, tr]);

  const size = Math.min(width - 72, height * 0.42, 340);
  const flower = useAnimatedStyle(() => (reduce ? {} : { transform: [{ scale: 0.6 + 0.4 * open.value }, { rotate: `${18 * open.value}deg` }] }));
  const over = part === 'done';
  const line = over ? 'Notice your shoulders and your jaw. Stay here as long as you like.' : part === 'ready' ? 'In as the flower opens, out as it closes. If you feel dizzy, stop and breathe as usual.' : `${step.n + 1} of ${BREATHS}`;

  return (
    <Screen bg={c.mauveSoft} footer={over ? (
      <View style={{ gap: 8 }}><Button label="Done" onPress={() => router.back()} /><Button label="Once more" variant="text" size="md" onPress={() => setStep({ n: 0, part: 'ready' })} /></View>
    ) : undefined}>
      <AppBar />
      <View style={{ flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: 36, paddingVertical: 24 }}>
        <Animated.View style={[{ width: size, height: size }, flower]}>
          <Svg width={size} height={size} viewBox="-100 -100 200 200" accessible={false}>
            {Array.from({ length: BREATHS }, (_, i) => <Ellipse key={i} cx={0} cy={-56} rx={24} ry={43} fill={i < step.n ? c.brand : c.mauve} fillOpacity={i < step.n ? 0.62 : 0.2} transform={`rotate(${i * 36})`} />)}
          </Svg>
        </Animated.View>
        <View style={{ minHeight: 112 * Math.max(1, fontScale), gap: 8, alignItems: 'center' }}>
          <Animated.View key={part} entering={FadeIn.duration(420)}><Text variant="headline" align="center" accessibilityLiveRegion="polite">{WORDS[part]}</Text></Animated.View>
          {/* The room below is kept for the longest line, so the flower stays where it is. */}
          <Text variant="body" color="inkMuted" align="center" style={{ maxWidth: 320 }}>{line}</Text>
        </View>
      </View>
    </Screen>
  );
}
