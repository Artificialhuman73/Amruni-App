import { useMemo } from 'react';
import { Canvas, Circle, Group, LinearGradient, Path, RadialGradient, Shadow, Skia, vec } from '@shopify/react-native-skia';
import { useDerivedValue, useSharedValue, type SharedValue } from 'react-native-reanimated';

/**
 * The Amruni camellia, from the "Camellia Bloom Login Animation" design:
 * three staggered rings of petals (13, 10, 7) that unfurl outside-in with a
 * back-out curl, then a gold core and a phyllotaxis stamen spiral.
 *
 * `t` is seconds since the bloom began. The drawing is a pure function of `t`,
 * so the sign-in screen owns the clock (and can jump it when she taps to skip).
 * Past t ≈ 3.3 s the flower never changes again.
 */
const RINGS = [
  { n: 13, L: 330, w: 122, rot: 0, dur: 1.6, stag: 0.048, curl: 28, c: ['#B33D58', '#EE7E86', '#FBDAD4'] },
  { n: 10, L: 248, w: 102, rot: 15, dur: 1.5, stag: 0.05, curl: 36, c: ['#A2334F', '#E96C7E', '#F8C8C6'] },
  { n: 7, L: 158, w: 76, rot: 27, dur: 1.45, stag: 0.055, curl: 46, c: ['#86254A', '#DC5573', '#F2ADB3'] },
];
const RING_START = [0.15, 0.85, 1.5];
const CORE_POP = 1.9;
const DEEP = '#86254A';
const GOLD = { deep: '#B8860F', mid: '#E0AC30', light: '#FFF6DC' };
const DEG = Math.PI / 180;

/** The settled time: nothing moves after this. */
export const CAMELLIA_SETTLED = 3.4;

function petalSvg(L: number, w: number) {
  return `M0 0 C ${-w * 0.5} ${-L * 0.1}, ${-w} ${-L * 0.44}, ${-w * 0.6} ${-L * 0.82}`
    + ` C ${-w * 0.33} ${-L}, ${w * 0.33} ${-L}, ${w * 0.6} ${-L * 0.82}`
    + ` C ${w} ${-L * 0.44}, ${w * 0.5} ${-L * 0.1}, 0 0 Z`;
}

function easeOutBack(x: number) {
  'worklet';
  const c1 = 1.70158; const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}
function unfurl(t: number, a: number, b: number) {
  'worklet';
  if (t <= a) return 0;
  if (t >= b) return 1;
  return easeOutBack((t - a) / (b - a));
}
const lerp = (a: number, b: number, x: number) => { 'worklet'; return a + (b - a) * x; };

function Petal({ t, ring, index, path }: { t: SharedValue<number>; ring: number; index: number; path: ReturnType<typeof Skia.Path.MakeFromSVGString> }) {
  const r = RINGS[ring];
  const start = RING_START[ring] + index * r.stag;
  const angle = r.rot + (360 / r.n) * index;
  const tf = useDerivedValue(() => {
    const p = Math.min(1.05, unfurl(t.value, start, start + r.dur));
    const curl = (1 - p) * r.curl;
    return [
      { rotate: (angle + curl) * DEG },
      { scaleX: lerp(0.17, 1, p) }, { scaleY: lerp(0.09, 1, p) },
      { rotate: curl * 0.4 * DEG },
    ];
  });
  const opacity = useDerivedValue(() => (t.value <= start ? 0 : 1));
  const spec = useDerivedValue(() => Math.min(1, Math.max(0, unfurl(t.value, start, start + r.dur))) * 0.22);
  return (
    <Group transform={tf} opacity={opacity}>
      <Path path={path!} style="fill">
        <LinearGradient start={vec(0, 0)} end={vec(r.w * 0.24, -r.L)} colors={[r.c[0], r.c[1], r.c[2], '#FFF6FA']} positions={[0, 0.34, 0.82, 1]} />
        <Shadow dx={0} dy={9} blur={12} color="rgba(92,16,36,0.28)" />
      </Path>
      <Group opacity={spec}>
        <Path path={Skia.Path.MakeFromSVGString(`M0 ${-r.L * 0.06} L0 ${-r.L * 0.9}`)!} style="stroke" strokeWidth={r.w * 0.05} color="#FFFFFF" strokeCap="round" />
      </Group>
    </Group>
  );
}

/** 54 gold stamens on a golden-angle spiral, popping out of the core. */
const STAMEN = Array.from({ length: 54 }, (_, j) => {
  const a = j * 137.5 * DEG;
  const rad = 14 + 46 * Math.sqrt(j / 54);
  return { x: Math.cos(a) * rad, y: Math.sin(a) * rad, s: lerp(4.2, 8.4, 1 - rad / 62) };
});

function Core({ t }: { t: SharedValue<number> }) {
  const disc = useDerivedValue(() => lerp(20, 58, Math.min(1, unfurl(t.value, CORE_POP, CORE_POP + 0.85))));
  const discOpacity = useDerivedValue(() => Math.min(1, Math.max(0, (t.value - (CORE_POP - 1.6)) / 0.5)));
  const stamen = useDerivedValue(() => Math.min(1.08, unfurl(t.value, CORE_POP, CORE_POP + 0.85)));
  const stamenOpacity = useDerivedValue(() => Math.min(1, Math.max(0, (t.value - (CORE_POP - 0.05)) / 0.5)));
  const stamenTf = useDerivedValue(() => [{ scale: stamen.value }]);
  return (
    <>
      <Group opacity={discOpacity}>
        <Circle r={disc} cx={0} cy={0}>
          <RadialGradient c={vec(-12, -14)} r={72} colors={['rgba(238,126,134,0.9)', DEEP]} />
          <Shadow dx={0} dy={5} blur={6} color="rgba(92,16,36,0.45)" />
        </Circle>
      </Group>
      <Group opacity={stamenOpacity} transform={stamenTf}>
        {STAMEN.map((d, i) => (
          <Group key={i}>
            <Circle cx={d.x} cy={d.y + d.s * 0.5} r={d.s} color="rgba(134,37,74,0.5)" />
            <Circle cx={d.x} cy={d.y} r={d.s}>
              <RadialGradient c={vec(d.x - d.s * 0.3, d.y - d.s * 0.4)} r={d.s * 1.5} colors={[GOLD.light, GOLD.mid, GOLD.deep]} positions={[0, 0.45, 1]} />
            </Circle>
            <Circle cx={d.x - d.s * 0.28} cy={d.y - d.s * 0.32} r={d.s * 0.28} color="rgba(255,253,240,0.92)" />
          </Group>
        ))}
      </Group>
    </>
  );
}

export function Camellia({ t, size = 300 }: { t: SharedValue<number>; size?: number }) {
  const paths = useMemo(() => RINGS.map((r) => Skia.Path.MakeFromSVGString(petalSvg(r.L, r.w))), []);
  const k = size / 900;
  return (
    <Canvas style={{ width: size, height: size }} accessibilityLabel="Amruni camellia">
      <Group transform={[{ translateX: size / 2 }, { translateY: size / 2 }, { scale: k }]}>
        {RINGS.map((r, ri) => Array.from({ length: r.n }, (_, i) => <Petal key={`${ri}-${i}`} t={t} ring={ri} index={i} path={paths[ri]} />))}
        <Core t={t} />
      </Group>
    </Canvas>
  );
}

/** The settled flower, used as the logo wherever a screen needs the mark. */
export function CamelliaMark({ size = 96 }: { size?: number }) {
  const t = useSharedValue(CAMELLIA_SETTLED + 4);
  return <Camellia t={t} size={size} />;
}
