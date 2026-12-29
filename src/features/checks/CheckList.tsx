import { View } from 'react-native';
import { useEffect } from 'react';
import { Image } from 'expo-image';
import Animated, { FadeInDown, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { Press } from '@/ui/Press';
import { Text } from '@/ui/Text';
import { light, tap } from '@/lib/haptics';
import { useSpoken } from '@/lib/i18n';
import { motion } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';
import type { Tool } from '@/data/tools';
import { ART } from './art';
import { HOOKS } from './hooks';

const THUMB = 76;

/** The wide picture. It settles into its frame as it arrives. */
export function CheckPicture({ id, ratio = 4 / 3 }: { id: string; ratio?: number }) {
  const { c, dark } = useTheme();
  const reduce = useReducedMotion();
  const s = useSharedValue(reduce ? 1 : 1.08);
  useEffect(() => { s.value = withTiming(1, { duration: 700, easing: motion.expo }); }, [s]);
  const a = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  if (!ART[id]) return null;
  return (
    <View style={{ width: '100%', aspectRatio: ratio, maxHeight: 420, borderRadius: 28, overflow: 'hidden', backgroundColor: c.surface2 }} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      <Animated.View style={[{ flex: 1, opacity: dark ? 0.9 : 1 }, a]}>
        <Image source={ART[id].big} style={{ flex: 1 }} contentFit="cover" transition={160} />
      </Animated.View>
    </View>
  );
}

/** The one on top: a line to smile at, what it really is, and the picture. */
export function LeadCheck({ tool, onPress }: { tool: Tool; onPress: () => void }) {
  const say = useSpoken();
  const hook = HOOKS[tool.id] ?? tool.label;
  return (
    <Press accessibilityRole="button" accessibilityLabel={`${say(hook)} ${say(tool.label)}. ${say(tool.for)}`} onPress={() => { light(); onPress(); }} style={{ gap: 14 }}>
      <View style={{ gap: 4 }}>
        <Text variant="title">{hook}</Text>
        <Text variant="body" color="inkMuted">{`${say(tool.label)}. ${say(tool.for)}`}</Text>
      </View>
      <CheckPicture id={tool.id} />
    </Press>
  );
}

/** A row with a small picture. `value` replaces the line under the title, for a past result. */
export function CheckRow({ tool, value, onPress, last, at = 0 }: { tool: Tool; value?: string; onPress: () => void; last?: boolean; at?: number }) {
  const { c, dark } = useTheme();
  const say = useSpoken();
  const line = value ?? tool.for;
  return (
    <Animated.View entering={FadeInDown.duration(360).delay(Math.min(at, 6) * 45)}>
      <Press accessibilityRole="button" accessibilityLabel={`${say(tool.label)}. ${say(line)}`} onPress={() => { tap(); onPress(); }}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 16, paddingVertical: 14, borderTopWidth: 1, borderBottomWidth: last ? 1 : 0, borderColor: c.border }}>
        <Image source={ART[tool.id]?.small} style={{ width: THUMB, height: THUMB, borderRadius: 18, backgroundColor: c.surface2, opacity: dark ? 0.9 : 1 }} contentFit="cover" accessible={false} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text variant="titleSm">{tool.label}</Text>
          <Text variant="bodySm" color="inkMuted">{line}</Text>
        </View>
      </Press>
    </Animated.View>
  );
}
