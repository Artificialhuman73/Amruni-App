import Svg, { Circle, Path } from 'react-native-svg';
import { shapeOf, tonesOf } from './bloomMath';

/** The mood's flower at list size: its true outline and colour, cheap enough for hundreds of rows. */
export function MoodMark({ value, size = 22, color }: { value: number | null; size?: number; color?: string }) {
  if (value === null) return <Svg width={size} height={size} viewBox="0 0 100 100"><Circle cx={50} cy={50} r={26} stroke={color ?? '#B9A9B1'} strokeWidth={9} fill="none" /></Svg>;
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Path d={shapeOf(value)} fill={color ?? tonesOf(value).core} />
      <Circle cx={50} cy={50} r={12} fill="#FFFFFF" opacity={0.75} />
    </Svg>
  );
}
