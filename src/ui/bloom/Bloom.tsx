import { useEffect } from 'react';
import { View } from 'react-native';
import { BlurMask, Canvas, Circle, Group, LinearGradient, Path, RadialGradient, Shadow, vec } from '@shopify/react-native-skia';
import { Easing, useDerivedValue, useFrameCallback, useReducedMotion, useSharedValue, withRepeat, withTiming, type SharedValue } from 'react-native-reanimated';
import {
  SHEET_FILL, SHEET_LINE, SHEET_RIM, SHEET_RIM_W, SHEET_SCALE, clampV, labelOf, paramsOf, pathOf, radiiOf, sheetColors, withAlpha, type Params,
} from './bloomMath';

/**
 * The mood bloom: four stacked glass sheets that hold their shape, like a pond.
 *
 * Every so often a ripple, in the shape of the mood she has chosen, spreads from
 * the heart. It is visible through the inner sheets, and as it reaches the edge
 * only the OUTER sheet melts into it. So choosing a new mood changes the inner
 * sheets at once (they follow her thumb with a short glide) and the edge a
 * moment later, when the first ripple arrives. Nothing jumps.
 *
 *   live=false  a still bloom: the check-in card, the crowns on later steps
 *   live=true   the picker: ripples, edge replacement, gentle sway
 *
 * The whole simulation runs on the UI thread in one frame callback; React only
 * renders once.
 */
const EMIT = 2.0;     // a ripple every 2 s, even at rest
const TRAVEL = 1.6;   // heart to edge
const MERGE = 0.55;   // how long the outer sheet takes to become the ripple
const GLIDE = 0.45;   // inner sheets follow the thumb this smoothly
const SLOTS = 3;

type Ripple = { born: number; v: number; merging: boolean; from: number; mergeAt: number };

const SCALE0 = [1, 0.84, 0.66, 0.4];

function Sheet({ i, radii, params, k }: { i: number; radii: SharedValue<number[]>; params: SharedValue<Params>; k: number }) {
  const path = useDerivedValue(() => pathOf(radii.value, SHEET_SCALE(i, params.value.point)));
  const colors = useDerivedValue(() => sheetColors(params.value, i));
  const colorsRadial = useDerivedValue(() => { const c = sheetColors(params.value, i); return [c[1], c[0]]; });
  const rot = useDerivedValue(() => [{ rotate: (i * params.value.rot * params.value.step * Math.PI) / 180 }]);
  const shadow = useDerivedValue(() => withAlpha(params.value.shadow, 0.26));
  const line = useDerivedValue(() => withAlpha(params.value.line, SHEET_LINE[i]));
  const s = SCALE0[i];
  return (
    <Group transform={rot}>
      <Group opacity={SHEET_FILL[i]}>
        <Path path={path} style="fill">
          {i < 3 ? <LinearGradient start={vec(-70 * s, -100 * s)} end={vec(70 * s, 100 * s)} colors={colors} /> : <RadialGradient c={vec(0, 0)} r={55} colors={colorsRadial} />}
          {i < 3 ? <Shadow dx={0} dy={3 / k} blur={4 / k} color={shadow} /> : null}
        </Path>
      </Group>
      <Path path={path} style="stroke" strokeWidth={SHEET_RIM_W[i] / k} color={`rgba(255,255,255,${SHEET_RIM[i]})`} />
      {SHEET_LINE[i] > 0 ? (
        <Group transform={[{ scale: 0.965 }]}>
          <Path path={path} style="stroke" strokeWidth={1 / k} color={line} />
        </Group>
      ) : null}
    </Group>
  );
}

function RippleRing({ slot, ripples, now, k }: { slot: number; ripples: SharedValue<Ripple[]>; now: SharedValue<number>; k: number }) {
  const path = useDerivedValue(() => { const r = ripples.value[slot]; return pathOf(radiiOf(r ? r.v : 0), 1); });
  const tf = useDerivedValue(() => {
    const r = ripples.value[slot];
    const s = r ? Math.max(0.001, Math.min((now.value - r.born) / TRAVEL, 1.02)) : 0.001;
    return [{ scale: s }];
  });
  const opacity = useDerivedValue(() => {
    const r = ripples.value[slot];
    if (!r) return 0;
    const s = (now.value - r.born) / TRAVEL;
    const appear = Math.min(1, s / 0.12);
    const merge = s <= 0.86 ? 1 : Math.max(0, 1 - (s - 0.86) / 0.3);
    return appear * merge;
  });
  const glow = useDerivedValue(() => { const r = ripples.value[slot]; return withAlpha(paramsOf(r ? r.v : 0).line, 0.45); });
  return (
    <Group transform={tf} opacity={opacity}>
      <Path path={path} color="rgba(255,255,255,0.07)" style="fill" />
      <Path path={path} style="stroke" strokeWidth={5 / k} color={glow}><BlurMask blur={2.4 / k} style="normal" /></Path>
      <Path path={path} style="stroke" strokeWidth={1.8 / k} color="rgba(255,255,255,0.95)" />
    </Group>
  );
}

/** `value` is a plain number for still blooms; the picker passes `source`, a shared value driven by the slider, so dragging never re-renders React. */
type Props = { value: number; source?: SharedValue<number>; size?: number; live?: boolean; breathe?: boolean };

export function Bloom({ value, source, size = 240, live = false, breathe = true }: Props) {
  const reduce = useReducedMotion();
  const animate = live && !reduce;
  const k = size / 240;
  const v0 = clampV(value);

  const target = useSharedValue(v0);
  const shown = useSharedValue(v0);   // what the inner sheets show
  const outer = useSharedValue(v0);   // what the outer sheet shows
  const ripples = useSharedValue<Ripple[]>([]);
  const now = useSharedValue(0);
  const lastEmit = useSharedValue(-1.2);
  const lastEmitV = useSharedValue(v0);
  const sway = useSharedValue(0);

  useEffect(() => {
    if (source) return;
    const v = clampV(value);
    target.value = v;
    if (!animate) {
      const to = (x: number) => (reduce ? x : withTiming(x, { duration: 350, easing: Easing.bezier(0.16, 1, 0.3, 1) }));
      shown.value = to(v);
      outer.value = to(v);
    }
  }, [value, source, animate, reduce]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (breathe && !reduce) sway.value = withRepeat(withTiming(1, { duration: 4000, easing: Easing.inOut(Easing.quad) }), -1, true);
    else sway.value = 0.5;
  }, [breathe, reduce, sway]);

  useFrameCallback((f) => {
    'worklet';
    const t = (f.timeSinceFirstFrame ?? 0) / 1000;
    const dt = Math.min(0.05, (f.timeSincePreviousFrame ?? 16) / 1000);
    const goal = source ? clampV(source.value) : target.value;
    shown.value += (goal - shown.value) * (1 - Math.exp(-dt / GLIDE));

    let list = ripples.value;
    // On the beat, or sooner when she has moved to a different mood, so the edge never waits long.
    const moved = Math.abs(shown.value - lastEmitV.value) > 0.4 && t - lastEmit.value > 0.5;
    if (t - lastEmit.value >= EMIT || moved) {
      list = [...list, { born: t, v: shown.value, merging: false, from: 0, mergeAt: 0 }];
      lastEmit.value = t;
      lastEmitV.value = shown.value;
    }
    let o = outer.value;
    const next: Ripple[] = [];
    for (let i = 0; i < list.length; i++) {
      const r = { ...list[i] };
      const s = (t - r.born) / TRAVEL;
      if (!r.merging && s >= 0.86) { r.merging = true; r.from = o; r.mergeAt = t; }
      if (r.merging) {
        const p = Math.min(1, (t - r.mergeAt) / MERGE);
        o = r.from + (r.v - r.from) * (p * p * (3 - 2 * p));
      }
      if (s < 1.2) next.push(r);
    }
    outer.value = o;
    ripples.value = next.slice(-SLOTS);
    now.value = t;
  }, animate);

  const rInner = useDerivedValue(() => radiiOf(shown.value));
  const rOuter = useDerivedValue(() => radiiOf(outer.value));
  const pInner = useDerivedValue(() => paramsOf(shown.value));
  const pOuter = useDerivedValue(() => paramsOf(outer.value));
  const root = useDerivedValue(() => [
    { translateX: size / 2 }, { translateY: size / 2 }, { scale: k },
    { rotate: ((sway.value * 2 - 1) * 4 * Math.PI) / 180 }, { scale: 1 + sway.value * 0.03 },
  ]);

  return (
    <View accessible accessibilityRole="image" accessibilityLabel={labelOf(v0)} style={{ width: size, height: size }}>
      <Canvas style={{ width: size, height: size }}>
        <Group transform={root}>
          <Sheet i={0} radii={rOuter} params={pOuter} k={k} />
          <Sheet i={1} radii={rInner} params={pInner} k={k} />
          <Sheet i={2} radii={rInner} params={pInner} k={k} />
          <Sheet i={3} radii={rInner} params={pInner} k={k} />
          {animate ? Array.from({ length: SLOTS }, (_, s) => <RippleRing key={s} slot={s} ripples={ripples} now={now} k={k} />) : null}
          <Circle r={4.2} color="rgba(255,255,255,0.92)" />
        </Group>
      </Canvas>
    </View>
  );
}
