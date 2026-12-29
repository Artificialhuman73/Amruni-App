import { useEffect, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { Blur, Canvas, Circle, Group, LinearGradient, Path, RadialGradient, Rect, Skia, vec } from '@shopify/react-native-skia';
import { cancelAnimation, Easing, useDerivedValue, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import type { Weather } from '@/services/endpoints';
import { PHOTOS } from './photos';
import { lightOf, moonAt, picturesFor, skyOf } from './sky';

/** Top and bottom of a plain sky, for the moment before a picture is there. */
const PLAIN = { dawn: '#8FA6CF', day: '#5F93C9', dusk: '#6B5B8E', night: '#101A33' };
/** The page covers the bottom of the sky, so the picture ends a little above it and its horizon is seen. */
const SEEN = 0.86;
/** Even scatter without randomness, so the sky is the same every time the page opens. */
const at = (i: number, k: number) => { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };

export function photoFor(weather: Weather) {
  const name = picturesFor(skyOf(weather).sky, lightOf(weather)).find((n) => PHOTOS[n]);
  return name ? PHOTOS[name] : undefined;
}

/** The lit part of the moon: its outer edge, then back along the line between light and dark. */
function moonPath(phase: number, x: number, y: number, r: number) {
  const p = Skia.PathBuilder.Make();
  const wax = phase <= 0.5; const inner = Math.cos(2 * Math.PI * (wax ? phase : 1 - phase)); const side = wax ? 1 : -1;
  for (let i = 0; i <= 40; i++) { const a = -Math.PI / 2 + (Math.PI * i) / 40; const px = x + side * r * Math.cos(a); const py = y + r * Math.sin(a); if (i) p.lineTo(px, py); else p.moveTo(px, py); }
  for (let i = 40; i >= 0; i--) { const a = -Math.PI / 2 + (Math.PI * i) / 40; p.lineTo(x + side * r * inner * Math.cos(a), y + r * Math.sin(a)); }
  return p.close().detach();
}

/**
 * The sky an entry was written under, as it was: the right picture for the weather and the hour,
 * rain as heavy as it fell, and the moon in the shape it had that night.
 * `still` is for a small preview.
 */
export function WeatherScene({ weather, width: W, height: H, still }: { weather: Weather; width: number; height: number; still?: boolean }) {
  const reduce = useReducedMotion();
  const calm = reduce || !!still;
  const { sky, fall } = skyOf(weather);
  const light = lightOf(weather);
  const photo = photoFor(weather);
  const snowing = sky === 'snow';
  const small = H < 260;

  const t = useSharedValue(0);
  const drift = useSharedValue(0);
  const flash = useSharedValue(0);
  useEffect(() => {
    if (calm) return;
    if (fall) t.value = withRepeat(withTiming(1, { duration: snowing ? 14000 : 2100 - fall * 900, easing: Easing.linear }), -1);
    if (sky === 'fog') drift.value = withRepeat(withTiming(1, { duration: 38000, easing: Easing.inOut(Easing.sin) }), -1, true);
    // Far-off lightning: a soft double glow now and then, never a strobe.
    if (sky === 'storm') flash.value = withRepeat(withDelay(6500, withSequence(withTiming(0.3, { duration: 110 }), withTiming(0.07, { duration: 240 }), withTiming(0.22, { duration: 140 }), withTiming(0, { duration: 1100 }))), -1);
    return () => { cancelAnimation(t); cancelAnimation(drift); cancelAnimation(flash); };
  }, [calm, fall, sky, snowing, t, drift, flash]);

  const drops = useMemo(() => Array.from({ length: Math.round((snowing ? 26 : 14) + fall * (small ? 24 : 58)) }, (_, i) => ({ x: at(i, 1), y: at(i, 2), n: at(i, 3) > 0.6 ? 2 : 1, len: (snowing ? 14 : 7 + fall * 15) + at(i, 4) * 14 })), [fall, snowing, small]);
  const falling = useDerivedValue(() => {
    const p = Skia.PathBuilder.Make();
    for (const d of drops) {
      // A whole number of falls per loop, so the loop has no seam.
      const go = (d.y + t.value * d.n) % 1;
      if (snowing) p.addCircle(d.x * W + Math.sin((t.value * d.n + d.y) * Math.PI * 2) * 10, go * (H + 20) - 10, 1.2 + d.len * 0.05);
      else { const y = go * (H + 60) - 30; const x = d.x * (W + 40) - (y / H) * 26; p.moveTo(x, y); p.lineTo(x - d.len * 0.12, y + d.len); }
    }
    return p.detach();
  }, [drops, snowing, W, H]);
  const fog1 = useDerivedValue(() => [{ translateX: -W * 0.25 + drift.value * W * 0.5 }]);
  const fog2 = useDerivedValue(() => [{ translateX: W * 0.25 - drift.value * W * 0.5 }]);

  const moon = useMemo(() => {
    if (light !== 'night' || (sky !== 'clear' && sky !== 'partly') || !weather.capturedAt) return null;
    const m = moonAt(new Date(weather.capturedAt));
    if (!m.up) return null;
    const r = small ? 11 : 24; const x = W * 0.8; const y = small ? H * 0.32 : H * 0.17;
    return { ...m, r, x, y, path: moonPath(m.phase, x, y, r) };
  }, [light, sky, weather.capturedAt, small, W, H]);

  const dim = photo ? photo.dim : 0.2;
  // Only behind the words, and in the sky's own colour, so a sunrise keeps its pink.
  const shade = (a: number) => `rgba(${photo?.tint ?? '8,12,24'},${a.toFixed(3)})`;
  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: photo?.end ?? PLAIN[light] }]} pointerEvents="none" importantForAccessibility="no-hide-descendants">
      {photo ? <Image source={photo.source} style={{ position: 'absolute', left: 0, top: 0, width: W, height: small ? H : H * SEEN }} contentFit="cover" contentPosition={small ? { top: '80%', left: '50%' } : 'center'} transition={220} /> : null}
      <Canvas style={StyleSheet.absoluteFill}>
        {sky === 'fog' ? (
          <Group opacity={light === 'night' ? 0.16 : 0.4}>
            <Group transform={fog1}><Blur blur={40} /><Rect x={-W * 0.3} y={H * 0.16} width={W * 1.6} height={H * 0.13} color="#FFFFFF" /></Group>
            <Group transform={fog2}><Blur blur={46} /><Rect x={-W * 0.3} y={H * 0.44} width={W * 1.6} height={H * 0.16} color="#FFFFFF" /></Group>
          </Group>
        ) : null}
        <Rect x={0} y={0} width={W} height={H}><LinearGradient start={vec(0, 0)} end={vec(0, H)} colors={small ? [shade(dim * 0.5), shade(dim), shade(dim)] : [shade(dim * 0.85), shade(dim), shade(dim), shade(dim * 0.3), shade(dim * 0.3)]} positions={small ? [0, 0.45, 1] : [0, 0.12, 0.5, 0.68, 1]} /></Rect>
        {moon ? (
          <>
            <Circle cx={moon.x} cy={moon.y} r={moon.r * 4}><RadialGradient c={vec(moon.x, moon.y)} r={moon.r * 4} colors={[`rgba(255,244,214,${0.34 * moon.lit})`, 'rgba(255,244,214,0)']} /></Circle>
            <Circle cx={moon.x} cy={moon.y} r={moon.r} color="rgba(214,222,240,0.07)" />
            <Path path={moon.path} color="#FBF2DC"><Blur blur={0.5} /></Path>
          </>
        ) : null}
        {fall ? <Path path={falling} style={snowing ? 'fill' : 'stroke'} strokeWidth={0.8 + fall * 0.6} strokeCap="round" color={snowing ? 'rgba(255,255,255,0.8)' : `rgba(255,255,255,${0.26 + fall * 0.16})`} /> : null}
        {sky === 'storm' ? <Rect x={0} y={0} width={W} height={H} opacity={flash}><LinearGradient start={vec(W * 0.7, 0)} end={vec(W * 0.2, H)} colors={['#E9EEFF', 'rgba(190,205,255,0.35)', 'rgba(190,205,255,0)']} /></Rect> : null}
      </Canvas>
    </View>
  );
}
