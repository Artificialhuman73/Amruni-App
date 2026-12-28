import { useEffect } from 'react';
import { View } from 'react-native';
import { useIsFocused } from 'expo-router';
import { BlendColor, Canvas, Group, LinearGradient, Path, RadialGradient, Shadow, SweepGradient, vec } from '@shopify/react-native-skia';
import { Easing, useDerivedValue, useFrameCallback, useReducedMotion, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import { play } from '@/lib/haptics';
import { MOOD_PULSES } from '@/lib/pulses';
import { clampV, labelOf, lookOf, rotOf, tonesOf, warmLook, withAlpha, type Tones } from './bloomMath';

/**
 * The mood bloom, after Apple's State of Mind.
 *
 * A heart of fixed size sits over sheets of glass. Rings are born at the bud,
 * slip out from under the heart, slow as they spread and dissolve at the rim.
 * Colour changes everywhere at once. Shape does not: the heart follows the
 * thumb, and each ring follows later the further out it already is, so the old
 * feeling is carried outward and away while the new one opens from the middle.
 *
 * Timing was read off the recording frame by frame: a ring every 2.3 s, 3.7 s to
 * reach the heart's edge, about 5.5 s more to the rim.
 *
 *   live   the rings move (the picker, and the invitation on Home)
 *   quiet  opens without being felt (Home, which is opened many times a day)
 *   source a shared value driven by the slider, so dragging never re-renders React
 */
const HEART = 0.44;
const EVERY = 2.3;
const LIFE = EVERY * 4;
const STILL = [1, 0.8, 0.6];

type Ring = { s: number; v: number; o: number };

const spread = (age: number) => { 'worklet'; return 0.05 + 0.95 * (1 - Math.exp(-Math.pow(age / 4.92, 2.233))); };
const ramp = (x: number, a: number, b: number) => { 'worklet'; const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

function Sheet({ i, rings, tones, k, fine }: { i: number; rings: SharedValue<Ring[]>; tones: SharedValue<Tones>; k: number; fine: boolean }) {
  const look = useDerivedValue(() => lookOf(rings.value[i].v));
  const path = useDerivedValue(() => look.value.path);
  const folds = useDerivedValue(() => look.value.folds);
  const shade = useDerivedValue(() => look.value.shade);
  const rim = useDerivedValue(() => look.value.rim);
  const tf = useDerivedValue(() => {
    const { s, v } = rings.value[i];
    const out = Math.max(0, (s - HEART) / (1 - HEART));
    return [{ rotate: (-rotOf(v) * Math.pow(out, 2.2) * Math.PI) / 180 }, { scale: Math.max(0.01, s) }];
  });
  const o = useDerivedValue(() => { const r = rings.value[i]; return r.s < HEART * 0.9 ? 0 : r.o; });
  // The coloured light belongs to the heart, not to the ring, so it stays put while the ring moves through it.
  const c = useDerivedValue(() => vec(5 / rings.value[i].s, 9 / rings.value[i].s));
  const r = useDerivedValue(() => 104 / rings.value[i].s);
  const light = useDerivedValue(() => { const g = tones.value.glass; return [withAlpha(g, 0.7), withAlpha(g, 0.62), withAlpha(g, 0.27), withAlpha(g, 0.09), withAlpha(g, 0.03)]; });
  const dark = useDerivedValue(() => withAlpha(tones.value.line, 0.85));
  const ink = useDerivedValue(() => tones.value.line);
  const w = useDerivedValue(() => Math.min(1.5, 0.35 + k * 0.95) / (k * rings.value[i].s));
  return (
    <Group transform={tf} opacity={o}>
      <Path path={path}><RadialGradient c={c} r={r} colors={light} positions={[0, 0.4, 0.64, 0.86, 1]} /></Path>
      <Group opacity={0.4}><Path path={path}><SweepGradient c={vec(0, 0)} colors={shade} /><BlendColor color={ink} mode="srcIn" /></Path></Group>
      <Group opacity={0.8}><Path path={path}><SweepGradient c={vec(0, 0)} colors={folds} /></Path></Group>
      {fine ? <Path path={path} style="stroke" strokeWidth={w} strokeJoin="round" color={dark} /> : null}
      <Path path={path} style="stroke" strokeWidth={w} strokeJoin="round"><SweepGradient c={vec(0, 0)} colors={rim} /></Path>
    </Group>
  );
}

/** A ring on its way up through the heart: only a faint line until it slips out. */
function Rising({ i, rings, k }: { i: number; rings: SharedValue<Ring[]>; k: number }) {
  const path = useDerivedValue(() => lookOf(rings.value[i].v).path);
  const tf = useDerivedValue(() => [{ scale: Math.max(0.01, rings.value[i].s) }]);
  const o = useDerivedValue(() => { const { s } = rings.value[i]; return s >= HEART ? 0 : 0.2 * ramp(s, 0.07, 0.16); });
  const w = useDerivedValue(() => 0.9 / (k * Math.max(0.05, rings.value[i].s)));
  return <Group transform={tf} opacity={o}><Path path={path} style="stroke" strokeWidth={w} color="#FFFFFF" /></Group>;
}

function Heart({ v, tones, k, size }: { v: SharedValue<number>; tones: SharedValue<Tones>; k: number; size: SharedValue<number> }) {
  const look = useDerivedValue(() => lookOf(v.value));
  const path = useDerivedValue(() => look.value.path);
  const folds = useDerivedValue(() => look.value.folds);
  const dark = useDerivedValue(() => look.value.shade);
  const ink = useDerivedValue(() => tones.value.deep);
  const roof = useDerivedValue(() => [withAlpha(tones.value.deep, 0.42), withAlpha(tones.value.deep, 0), 'rgba(255,255,255,0.12)']);
  const tf = useDerivedValue(() => [{ scale: HEART * size.value }]);
  const fill = useDerivedValue(() => { const t = tones.value; return [t.deep, t.core, t.tip]; });
  const well = useDerivedValue(() => { const d = tones.value.deep; return [withAlpha(d, 0.95), withAlpha(d, 0.62), withAlpha(d, 0)]; });
  const shade = useDerivedValue(() => withAlpha(tones.value.line, 0.4));
  const edge = useDerivedValue(() => withAlpha(tones.value.tip, 0.9));
  const bud = useDerivedValue(() => tones.value.bud);
  return (
    <Group transform={tf}>
      <Path path={path}>
        <RadialGradient c={vec(0, 0)} r={100} colors={fill} positions={[0.08, 0.56, 1]} />
        <Shadow dx={2.5 / HEART} dy={5 / HEART} blur={6 / HEART} color={shade} />
      </Path>
      <Path path={path}><SweepGradient c={vec(0, 0)} colors={dark} /><BlendColor color={ink} mode="srcIn" /></Path>
      <Path path={path}><SweepGradient c={vec(0, 0)} colors={folds} /></Path>
      <Path path={path}><RadialGradient c={vec(0, 0)} r={62} colors={well} positions={[0, 0.3, 1]} /></Path>
      <Path path={path}><LinearGradient start={vec(0, -100)} end={vec(0, 90)} colors={roof} /></Path>
      <Path path={path} style="stroke" strokeWidth={1 / (k * HEART)} color={edge} />
      <Group transform={[{ scale: 0.1 }]}><Path path={path} color={bud} /></Group>
    </Group>
  );
}

type Props = { value: number; source?: SharedValue<number>; size?: number; live?: boolean; quiet?: boolean };

export function Bloom({ value, source, size = 240, live = false, quiet = false }: Props) {
  const reduce = useReducedMotion();
  const focused = useIsFocused();
  const moving = live && !reduce;
  // Room around the rim for its line, inside the canvas.
  const k = (size / 2 - 1.5) / 100;
  const v0 = clampV(value);
  const fine = size >= 40;

  const target = useSharedValue(v0);
  const heart = useSharedValue(v0);
  const clock = useSharedValue(0);
  const open = useSharedValue(moving ? 0 : 1);
  const rings = useSharedValue<Ring[]>(STILL.concat(moving ? [0.05] : []).map((s) => ({ s, v: v0, o: 1 })));

  useEffect(() => { if (!source) target.value = clampV(value); }, [value, source, target]);
  useEffect(() => {
    if (!moving) return undefined;
    open.value = withTiming(1, { duration: 1100, easing: Easing.bezier(0.16, 1, 0.3, 1) });
    return quiet ? undefined : play(MOOD_PULSES);
  }, [moving, open, quiet]);

  useFrameCallback((f) => {
    'worklet';
    const dt = Math.min(0.05, (f.timeSincePreviousFrame ?? 16) / 1000);
    const goal = source ? clampV(source.value) : target.value;
    const near = (from: number, tau: number) => { const n = from + (goal - from) * (1 - Math.exp(-dt / tau)); return Math.abs(goal - n) < 0.004 ? goal : n; };
    heart.value = near(heart.value, 0.09);
    const before = clock.value;
    clock.value = before + dt;
    const next: Ring[] = [];
    for (let i = 0; i < 4; i++) {
      const age = (clock.value + i * EVERY) % LIFE;
      const born = age < (before + i * EVERY) % LIFE;
      const s = spread(age);
      const lag = 0.14 + 0.4 * Math.pow(s, 5) + 4.5 * ramp(s, 0.9, 1);
      next.push({
        s: s <= HEART ? s : HEART + (s - HEART) * open.value,
        v: born ? heart.value : near(rings.value[i].v, lag),
        o: 1 - ramp(age, 7.5, LIFE - 0.05),
      });
    }
    rings.value = next;
    // Only while the thumb rests and the phone is keeping up.
    if (source && heart.value === goal && dt < 0.02) warmLook(goal);
  }, moving && focused);

  // A still bloom, or one with reduced motion, crosses to its new state in place.
  const still = useDerivedValue(() => (moving ? 0 : withTiming(source ? clampV(source.value) : target.value, { duration: reduce ? 0 : 320 })));
  const shown = useDerivedValue(() => (moving ? heart.value : still.value));
  const sheets = useDerivedValue<Ring[]>(() => (moving ? rings.value : STILL.map((s) => ({ s, v: still.value, o: 1 }))));
  const tones = useDerivedValue(() => tonesOf(shown.value));
  const pop = useDerivedValue(() => 0.72 + 0.28 * open.value);
  const slots = moving ? [0, 1, 2, 3] : [0, 1, 2];

  return (
    <View accessible accessibilityRole="image" accessibilityLabel={labelOf(v0)} style={{ width: size, height: size }}>
      <Canvas style={{ width: size, height: size }}>
        <Group transform={[{ translateX: size / 2 }, { translateY: size / 2 }, { scale: k }]}>
          {slots.map((i) => <Sheet key={i} i={i} rings={sheets} tones={tones} k={k} fine={fine} />)}
          <Heart v={shown} tones={tones} k={k} size={pop} />
          {moving ? slots.map((i) => <Rising key={i} i={i} rings={sheets} k={k} />) : null}
        </Group>
      </Canvas>
    </View>
  );
}
