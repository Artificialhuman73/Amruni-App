import { View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { shapeOf } from '@/ui/bloom/bloomMath';
import { Text } from '@/ui/Text';
import { useTheme } from '@/theme/ThemeProvider';

/** The colour an anonymous name already carries, so the same person is easy to follow down a thread. */
const TONES: Record<string, string> = {
  Violet: '#7A4FC0', Amber: '#C07A0A', Quiet: '#6C7F92', Coral: '#D9614C', Golden: '#C2920E', Misty: '#6E93A8', Rosy: '#C9487D', Sage: '#5E8A5A',
  Silver: '#7E8794', Dusky: '#8A5A78', Sunny: '#D98A12', Gentle: '#4E9A8B', Warm: '#C5633A', Soft: '#A06BB5', Bright: '#3E86C9',
};
const hash = (s: string) => { let h = 7; for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };

/** A flower for an anonymous name, an initial for a real one. */
export function Avatar({ name, anonymous, size = 40 }: { name: string; anonymous: boolean; size?: number }) {
  const { c } = useTheme();
  if (!anonymous) {
    return (
      <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: c.brandSoft, alignItems: 'center', justifyContent: 'center' }}>
        <Text variant="label" weight="bold" maxFontSizeMultiplier={1.2} style={{ color: c.onBrandSoft, fontSize: size * 0.4, lineHeight: size * 0.55 }}>{name.trim()[0]?.toUpperCase() ?? '?'}</Text>
      </View>
    );
  }
  const h = hash(name);
  const tone = TONES[name.match(/^[A-Z][a-z]+/)?.[0] ?? ''] ?? Object.values(TONES)[h % 15];
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: `${tone}26`, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size * 0.66} height={size * 0.66} viewBox="0 0 100 100">
        <Path d={shapeOf([-3, -2, 2, 3][h % 4])} fill={tone} /><Circle cx={50} cy={50} r={13} fill="#FFFFFF" opacity={0.85} />
      </Svg>
    </View>
  );
}
