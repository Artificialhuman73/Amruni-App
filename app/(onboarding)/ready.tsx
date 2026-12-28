import { useEffect, useState } from 'react';
import { View } from 'react-native';
import Animated, { Easing, FadeInDown, useSharedValue, withTiming } from 'react-native-reanimated';
import { Screen } from '@/ui/Screen';
import { Text } from '@/ui/Text';
import { Button } from '@/ui/Button';
import { Chip } from '@/ui/Controls';
import { Camellia } from '@/ui/bloom/Camellia';
import { draftDob, useDraft } from '@/store/onboarding';
import { useApp } from '@/store/app';
import { GOALS, settingsFromGoals, stageLabel, suggestStage } from '@/lib/lifeStage';
import { confirm } from '@/lib/haptics';
import { useSnackbar } from '@/ui/Snackbar';
import { apiError } from '@/services/http';

/**
 * "Welcome." The camellia blooms once more (at double speed, 1.7 s), the
 * summary of what she chose rises beneath it, and only now is the account
 * written: name, birth date, conditions, stage and goals in one commit.
 * Marking the account onboarded is what moves her into the app.
 */
export default function Ready() {
  const d = useDraft();
  const { patchUser, patchHealth, completeOnboarding } = useApp();
  const snack = useSnackbar();
  const [busy, setBusy] = useState(false);
  const t = useSharedValue(0);
  const dob = draftDob(d);
  const stage = d.stage ?? suggestStage(dob);
  const first = d.name.trim().split(' ')[0] || 'there';

  useEffect(() => { t.value = withTiming(3.4, { duration: 1700, easing: Easing.linear }); confirm(); }, [t]);

  const open = async () => {
    setBusy(true);
    try {
      patchUser({ name: d.name.trim(), dob });
      if (d.conditions.length) patchHealth({ conditions: d.conditions });
      completeOnboarding({ stage, goals: d.goals, settings: settingsFromGoals(stage, d.goals), profile: {} });
      d.reset();
    } catch (e) {
      snack.show(apiError(e, 'We could not save that. Please try again.'));
      setBusy(false);
    }
  };

  return (
    <Screen soft scroll={false} footer={(
      <Animated.View entering={FadeInDown.delay(1900).duration(500)}>
        <Button label="Open Amruni" onPress={open} loading={busy} />
      </Animated.View>
    )}>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <Camellia t={t} size={220} />
        <Animated.View entering={FadeInDown.delay(1400).duration(500)}>
          <Text variant="displayLg" align="center" style={{ marginTop: 28 }}>Welcome, {first}.</Text>
        </Animated.View>
        <Animated.View entering={FadeInDown.delay(1550).duration(500)}>
          <Text variant="bodyLg" color="inkMuted" align="center" style={{ marginTop: 10, maxWidth: 300 }}>Your space is ready. Everything you add stays private until you choose to share it.</Text>
        </Animated.View>
        <Animated.View entering={FadeInDown.delay(1700).duration(500)} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center', marginTop: 22, maxWidth: 320 }}>
          <Chip kind="mood" label={stageLabel(stage)} />
          {d.goals.slice(0, 3).map((g) => <Chip key={g} kind="mood" label={GOALS.find((x) => x.id === g)!.label} />)}
        </Animated.View>
      </View>
    </Screen>
  );
}
