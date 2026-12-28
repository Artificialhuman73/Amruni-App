import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedProps, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';
import { motion } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';

const AnimatedPath = Animated.createAnimatedComponent(Path);

export type ChartPoint = { x: number; value: number };
export type ChartBand = { x: number; low: number; high: number };

/**
 * A small line chart with an optional shaded band (the recommended weight-gain
 * corridor, or her own recent range). Drawn in SVG; the data is also given to
 * screen readers as text by the caller, since a chart is not announceable.
 */
export function LineChart({ band, points, domain, nowX, height = 180, width = 320, tone }: {
  band?: ChartBand[]; points: ChartPoint[]; domain: { xMin: number; xMax: number; yMin: number; yMax: number }; nowX?: number | null;
  height?: number; width?: number; tone?: string;
}) {
  const { c } = useTheme();
  const pad = { l: 8, r: 8, t: 10, b: 10 };
  const w = width - pad.l - pad.r, h = height - pad.t - pad.b;
  const sx = (x: number) => pad.l + ((x - domain.xMin) / Math.max(1e-6, domain.xMax - domain.xMin)) * w;
  const sy = (y: number) => pad.t + (1 - (y - domain.yMin) / Math.max(1e-6, domain.yMax - domain.yMin)) * h;
  const line = tone ?? c.brand;

  const bandPath = band && band.length
    ? `M${band.map((b) => `${sx(b.x)} ${sy(b.high)}`).join(' L')} L${[...band].reverse().map((b) => `${sx(b.x)} ${sy(b.low)}`).join(' L')} Z`
    : null;
  const path = points.length > 1 ? `M${points.map((p) => `${sx(p.x)} ${sy(p.value)}`).join(' L')}` : null;
  const length = points.reduce((n, p, i) => (i ? n + Math.hypot(sx(p.x) - sx(points[i - 1].x), sy(p.value) - sy(points[i - 1].value)) : 0), 0) + 1;
  // The line draws from its start, and a new weight continues it instead of drawing it all again.
  const drawn = useSharedValue(0);
  useEffect(() => { drawn.value = withTiming(length, { duration: 700, easing: motion.expo }); }, [length, drawn]);
  const draw = useAnimatedProps(() => ({ strokeDashoffset: Math.max(0, length - drawn.value) }));

  return (
    <View style={{ width: '100%', aspectRatio: width / height }}>
      <Svg width="100%" height="100%" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" accessible={false}>
        <Rect x={0} y={0} width={width} height={height} fill="transparent" />
        {bandPath ? <Path d={bandPath} fill={c.successSoft} /> : null}
        {typeof nowX === 'number' ? <Line x1={sx(nowX)} x2={sx(nowX)} y1={pad.t} y2={height - pad.b} stroke={c.borderStrong} strokeDasharray="4 4" strokeWidth={1} /> : null}
        {path ? <AnimatedPath d={path} animatedProps={draw} strokeDasharray={[length, length]} fill="none" stroke={line} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" /> : null}
        {points.map((p, i) => <Circle key={i} cx={sx(p.x)} cy={sy(p.value)} r={i === points.length - 1 ? 5 : 3} fill={line} stroke={c.surface} strokeWidth={i === points.length - 1 ? 2 : 0} />)}
      </Svg>
    </View>
  );
}
