import { ageFromDob } from '@/lib/dates';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import Animated, { Easing, FadeInDown, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { Screen } from '@/ui/Screen';
import { Text } from '@/ui/Text';
import { Button } from '@/ui/Button';
import { useLayout } from '@/ui/layout';
import { Camellia } from '@/ui/bloom/Camellia';
import { useCamelliaFeel } from '@/ui/bloom/useCamelliaFeel';
import { draftCycles, draftDob, useDraft } from '@/store/onboarding';
import { useApp } from '@/store/app';
import { settingsFromGoals, suggestStage } from '@/lib/lifeStage';
import { confirm } from '@/lib/haptics';
import { useTr } from '@/lib/i18n';

/**
 * The camellia blooms at double speed and the account is written in one
 * commit. The next step is offered, not left to be found: a ten-second mood
 * check-in, or straight to Home.
 */
export default function Ready() {
  const d = useDraft();
  const tr = useTr();
  const { patchUser, patchHealth, completeOnboarding, setIntent } = useApp();
  const { short } = useLayout();
  const reduce = useReducedMotion();
  const [busy, setBusy] = useState(false);
  const t = useSharedValue(reduce ? 3.4 : 0);
  useCamelliaFeel(t);
  const dob = draftDob(d);
  const stage = d.stage ?? suggestStage(dob, draftCycles(d));
  const first = d.name.trim().split(' ')[0];

  useEffect(() => {
    if (reduce) { confirm(); return undefined; }
    t.value = withTiming(3.4, { duration: 1700, easing: Easing.linear });
    // "Done" is felt once the flower is open, not on top of its petals.
    const id = setTimeout(confirm, 1700);
    return () => clearTimeout(id);
  }, [t, reduce]);

  const open = (first_: 'mood' | null) => {
    if (busy) return;
    setBusy(true);
    patchUser({ name: d.name.trim(), dob });
    if (d.conditions.length) patchHealth({ conditions: d.conditions });
    setIntent(first_);
    completeOnboarding({
      stage, goals: d.goals, settings: settingsFromGoals(stage, d.goals),
      profile: { gender: d.gender ?? undefined, periods: d.periods ?? (d.gender === 'female' ? 'yes' : undefined), student: (ageFromDob(dob) ?? 111) <= 35 && d.student || undefined },
    });
    d.reset();
  };
  const enter = (delay: number) => FadeInDown.delay(reduce ? 0 : delay).duration(420);

  return (
    <Screen soft footer={(
      <Animated.View entering={enter(900)} style={{ gap: 6 }}>
        <Button label="How are you feeling today?" onPress={() => open('mood')} loading={busy} />
        <Button label="Go to Home" variant="text" size="sm" onPress={() => open(null)} disabled={busy} />
      </Animated.View>
    )}>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 16 }}>
        <Camellia t={t} size={short ? 120 : 220} />
        <Animated.View entering={enter(600)} style={{ alignItems: 'center' }}>
          <Text variant="displayLg" align="center" style={{ marginTop: 24 }}>{tr('Welcome, {name}.', { name: first })}</Text>
          <Text variant="bodyLg" color="inkMuted" align="center" style={{ marginTop: 10, maxWidth: 320 }}>Your space is ready. What you add stays private until you choose to share it.</Text>
        </Animated.View>
      </View>
    </Screen>
  );
}
