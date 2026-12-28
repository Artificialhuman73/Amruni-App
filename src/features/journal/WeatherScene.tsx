import { useEffect, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { Image, type ImageSource } from 'expo-image';
import { Blur, Canvas, Circle, Group, LinearGradient, Path, Rect, Skia, vec } from '@shopify/react-native-skia';
import { Easing, useDerivedValue, useReducedMotion, useSharedValue, withRepeat, withTiming, cancelAnimation } from 'react-native-reanimated';
import type { Weather } from '@/services/endpoints';

/** Photographs for the skies we have; the rest are drawn. */
const PHOTOS: Record<string, ImageSource> = {
  'bright-day': require('../../../assets/weather/bright-day.webp'), 'bright-night': require('../../../assets/weather/bright-night.webp'),
  'grey-day': require('../../../assets/weather/grey-day.webp'), 'grey-night': require('../../../assets/weather/grey-night.webp'),
  'wet-day': require('../../../assets/weather/wet-day.webp'), 'wet-night': require('../../../assets/weather/wet-night.webp'),
  'storm-day': require('../../../assets/weather/storm-day.webp'),
};
/** Top, middle, horizon. */
const SKIES: Record<Weather['mood'], { day: string[]; night: string[] }> = {
  bright: { day: ['#2E6FC4', '#5FA0DC', '#9FC8E8'], night: ['#0B1733', '#16264D', '#2A3E6B'] },
  grey: { day: ['#4A5A6E', '#6B7B8E', '#93A1AF'], night: ['#141A24', '#222B38', '#38434F'] },
  wet: { day: ['#33465C', '#4A6076', '#6B8092'], night: ['#0D141C', '#18232F', '#2A3846'] },
  storm: { day: ['#232A3B', '#333B52', '#4A5268'], night: ['#07090F', '#12161F', '#222836'] },
  cold: { day: ['#5C7189', '#8098AE', '#AEC2D4'], night: ['#121A26', '#1F2B3A', '#33455A'] },
};
/** Even scatter without randomness, so the sky is the same every time the page opens. */
const at = (i: number, k: number) => { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };

/** The sky she was writing under, behind the feeling and never in front of it. */
export function WeatherScene({ weather, width: W, height: H }: { weather: Weather; width: number; height: number }) {
  const reduce = useReducedMotion();
  const key = `${weather.mood}-${weather.isDay ? 'day' : 'night'}`;
  const photo = PHOTOS[key];
  const sky = SKIES[weather.mood][weather.isDay ? 'day' : 'night'];
  const falling = weather.mood === 'wet' || weather.mood === 'storm' ? 'rain' : weather.mood === 'cold' ? 'snow' : null;
  const t = useSharedValue(0);
  const drift = useSharedValue(0);
  useEffect(() => {
    if (reduce) return;
    t.value = withRepeat(withTiming(1, { duration: falling === 'snow' ? 14000 : 1400, easing: Easing.linear }), -1);
    drift.value = withRepeat(withTiming(1, { duration: 46000, easing: Easing.inOut(Easing.sin) }), -1, true);
    return () => { cancelAnimation(t); cancelAnimation(drift); };
  }, [reduce, falling, t, drift]);

  const drops = useMemo(() => Array.from({ length: 34 }, (_, i) => ({ x: at(i, 1), y: at(i, 2), n: at(i, 3) > 0.6 ? 2 : 1, len: 14 + at(i, 4) * 16 })), []);
  const rain = useDerivedValue(() => {
    const p = Skia.PathBuilder.Make();
    for (const d of drops) {
      // A whole number of falls per loop, so the loop has no seam.
      const y = ((d.y + t.value * d.n) % 1) * (H + 60) - 30;
      const x = d.x * (W + 40) - (y / H) * 26;
      p.moveTo(x, y); p.lineTo(x - d.len * 0.12, y + d.len);
    }
    return p.detach();
  });
  const snow = useDerivedValue(() => {
    const p = Skia.PathBuilder.Make();
    for (const d of drops) {
      const y = ((d.y + t.value * d.n) % 1) * (H + 20) - 10;
      p.addCircle(d.x * W + Math.sin((t.value * d.n + d.y) * Math.PI * 2) * 10, y, 1.2 + d.len * 0.05);
    }
    return p.detach();
  });
  const stars = useMemo(() => {
    const p = Skia.PathBuilder.Make();
    for (let i = 0; i < 40; i++) p.addCircle(at(i, 5) * W, at(i, 6) * H * 0.55, 0.5 + at(i, 7) * 1);
    return p.detach();
  }, [W, H]);
  const c1 = useDerivedValue(() => [{ translateX: -W * 0.1 + drift.value * W * 0.3 }]);
  const c2 = useDerivedValue(() => [{ translateX: W * 0.15 - drift.value * W * 0.25 }]);
  const cloud = weather.mood === 'bright' ? 0.35 : 0.5;
  const tint = weather.isDay ? '#FFFFFF' : '#8FA0B8';

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none" importantForAccessibility="no-hide-descendants">
      {photo ? <Image source={photo} style={StyleSheet.absoluteFill} contentFit="cover" contentPosition={{ top: '30%', left: '50%' }} /> : null}
      <Canvas style={StyleSheet.absoluteFill}>
        {photo ? null : (
          <>
            <Rect x={0} y={0} width={W} height={H}><LinearGradient start={vec(0, 0)} end={vec(0, H * 0.75)} colors={sky} /></Rect>
            {!weather.isDay && weather.mood !== 'storm' ? <Path path={stars} color="rgba(255,255,255,0.7)" /> : null}
            <Group transform={c1} opacity={cloud}><Blur blur={26} /><Circle cx={W * 0.25} cy={H * 0.2} r={56} color={tint} /><Circle cx={W * 0.42} cy={H * 0.17} r={70} color={tint} /><Circle cx={W * 0.6} cy={H * 0.21} r={50} color={tint} /></Group>
            <Group transform={c2} opacity={cloud * 0.7}><Blur blur={34} /><Circle cx={W * 0.55} cy={H * 0.36} r={62} color={tint} /><Circle cx={W * 0.78} cy={H * 0.33} r={80} color={tint} /><Circle cx={W * 0.98} cy={H * 0.38} r={56} color={tint} /></Group>
          </>
        )}
        {falling === 'rain' ? <Path path={rain} style="stroke" strokeWidth={1.1} strokeCap="round" color="rgba(255,255,255,0.34)" /> : null}
        {falling === 'snow' ? <Path path={snow} color="rgba(255,255,255,0.75)" /> : null}
        {/* Keeps the white words readable over any sky. */}
        <Rect x={0} y={0} width={W} height={H}><LinearGradient start={vec(0, 0)} end={vec(0, H)} colors={['rgba(8,12,24,0.42)', 'rgba(8,12,24,0.3)', 'rgba(8,12,24,0.42)']} /></Rect>
      </Canvas>
    </View>
  );
}
