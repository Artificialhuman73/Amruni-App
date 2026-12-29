import { useEffect } from 'react';
import { View } from 'react-native';
import { Image } from 'expo-image';
import Animated, { FadeInDown, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { Press } from '@/ui/Press';
import { Text } from '@/ui/Text';
import { tap } from '@/lib/haptics';
import { useSpoken } from '@/lib/i18n';
import { motion } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';
import { FORM_ART } from './art';

type Item = { id: string; label: string };

/** The wide picture of a form, settling into its frame. Decoration: a screen reader skips it. */
export function FormPicture({ id }: { id: string }) {
  const { c, dark } = useTheme();
  const reduce = useReducedMotion();
  const s = useSharedValue(reduce ? 1 : 1.08);
  useEffect(() => { s.value = withTiming(1, { duration: 700, easing: motion.expo }); }, [s]);
  const settle = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  if (!FORM_ART[id]) return null;
  return (
    <View style={{ width: '100%', aspectRatio: 4 / 3, maxHeight: 420, borderRadius: 28, overflow: 'hidden', backgroundColor: c.surface2 }} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      <Animated.View style={[{ flex: 1, opacity: dark ? 0.9 : 1 }, settle]}>
        <Image source={FORM_ART[id].big} style={{ flex: 1 }} contentFit="cover" transition={160} />
      </Animated.View>
    </View>
  );
}

export function FormThumb({ id }: { id: string }) {
  const { c, dark } = useTheme();
  return <Image source={FORM_ART[id]?.small} style={{ width: 76, height: 76, borderRadius: 18, backgroundColor: c.surface2, opacity: dark ? 0.9 : 1 }} contentFit="cover" accessible={false} />;
}

/** A form with its small picture. */
export function FormRow({ form, line, onPress, last, at = 0 }: { form: Item; line: string; onPress: () => void; last?: boolean; at?: number }) {
  const { c } = useTheme();
  const say = useSpoken();
  return (
    <Animated.View entering={FadeInDown.duration(360).delay(Math.min(at, 6) * 45)}>
      <Press accessibilityRole="button" accessibilityLabel={`${say(form.label)}. ${say(line)}`} onPress={() => { tap(); onPress(); }}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 16, paddingVertical: 14, borderTopWidth: 1, borderBottomWidth: last ? 1 : 0, borderColor: c.border }}>
        <FormThumb id={form.id} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text variant="titleSm">{form.label}</Text>
          <Text variant="bodySm" color="inkMuted">{line}</Text>
        </View>
      </Press>
    </Animated.View>
  );
}
