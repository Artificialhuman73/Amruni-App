import { View } from 'react-native';
import type { ReactNode } from 'react';
import { useRouter } from 'expo-router';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Screen, AppBar } from '@/ui/Screen';
import { Text } from '@/ui/Text';
import { Button } from '@/ui/Button';
import { IconButton } from '@/ui/IconButton';
import { ProgressBar } from '@/ui/Feedback';
import { ChevronLeft } from '@/ui/icons';
import { useTheme } from '@/theme/ThemeProvider';
import { useSpoken } from '@/lib/i18n';

export const STEPS = 6;

/**
 * Every onboarding step wears this: a back target, a segmented progress bar
 * ("2 of 6"), a serif title and one primary action pinned above the keyboard.
 * Content enters with a short rise; reduced motion cuts it.
 */
export function Frame({ step, title, sub, children, onNext, next = 'Continue', nextDisabled, loading, secondary, hideBack }: {
  step: number; title: string; sub?: string; children: ReactNode; onNext: () => void; next?: string; nextDisabled?: boolean; loading?: boolean;
  secondary?: { label: string; onPress: () => void }; hideBack?: boolean;
}) {
  const router = useRouter();
  const say = useSpoken();
  const { c } = useTheme();
  return (
    <Screen
      soft
      footer={(
        <View style={{ gap: 6 }}>
          <Button label={next} onPress={onNext} disabled={nextDisabled} loading={loading} />
          {secondary ? <Button label={secondary.label} onPress={secondary.onPress} variant="text" size="sm" /> : null}
        </View>
      )}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', height: 48, marginLeft: -12 }}>
        {hideBack ? <View style={{ width: 12 }} /> : <IconButton icon={ChevronLeft} label="Back" onPress={() => router.back()} />}
        <View accessibilityRole="progressbar" accessibilityLabel={say(`Step ${step} of ${STEPS}`)} accessibilityValue={{ min: 0, max: STEPS, now: step }} style={{ flex: 1, flexDirection: 'row' }}>
          <ProgressBar value={step / STEPS} />
        </View>
        <Text variant="labelSm" color="inkSubtle" style={{ marginLeft: 12, marginRight: 4, color: c.inkSubtle }}>{step} of {STEPS}</Text>
      </View>
      <Animated.View entering={FadeInDown.duration(320)} style={{ marginTop: 20 }}>
        <Text variant="display" accessibilityRole="header">{title}</Text>
        {sub ? <Text variant="bodyLg" color="inkMuted" style={{ marginTop: 10 }}>{sub}</Text> : null}
      </Animated.View>
      <View style={{ marginTop: 24 }}>{children}</View>
    </Screen>
  );
}

export { AppBar };
