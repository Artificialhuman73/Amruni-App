import { View } from 'react-native';
import { useRouter } from 'expo-router';
import Animated, { FadeIn } from 'react-native-reanimated';
import { Frame } from '@/features/onboarding/Frame';
import { Field, Segmented } from '@/ui/Controls';
import { ChoiceRow } from '@/ui/Choice';
import { Text } from '@/ui/Text';
import { useDraft } from '@/store/onboarding';
import type { Gender } from '@/lib/lifeStage';

/** Name and gender together: gender decides whether anything about periods is ever shown. */
export default function Name() {
  const router = useRouter();
  const { name, gender, periods, set } = useDraft();
  const ok = name.trim().length >= 2 && !!gender && (gender !== 'other' || !!periods);
  const next = () => { if (ok) router.push('/(onboarding)/dob'); };
  return (
    <Frame step={2} title="First, about you" sub="Your doctor sees this name on your appointments. A first name is enough." onNext={next} nextDisabled={!ok}>
      <View style={{ gap: 24 }}>
        <Field label="Your name" value={name} onChangeText={(v) => set({ name: v.replace(/\s{2,}/g, ' ').slice(0, 40) })}
          autoCapitalize="words" autoComplete="given-name" textContentType="givenName" returnKeyType="done" />
        <View style={{ gap: 8 }}>
          <Text variant="label" color="onBrandSoft">Gender</Text>
          <Segmented<Gender> label="Gender" value={gender} onChange={(g) => set({ gender: g, periods: g === 'male' ? 'never' : null, stage: null, goals: [] })}
            options={[{ id: 'female', label: 'Female' }, { id: 'male', label: 'Male' }, { id: 'other', label: 'Other' }]} />
          <Text variant="bodySm" color="inkSubtle">We use this only to show care that applies to you.</Text>
        </View>
        {gender === 'other' ? (
          <Animated.View entering={FadeIn.duration(220)} accessibilityRole="radiogroup" style={{ gap: 8 }}>
            <Text variant="label" color="onBrandSoft">Do you have periods?</Text>
            <ChoiceRow label="Yes" selected={periods === 'yes'} onPress={() => set({ periods: 'yes', stage: null, goals: [] })} />
            <ChoiceRow label="They have stopped" selected={periods === 'stopped'} onPress={() => set({ periods: 'stopped', stage: null, goals: [] })} />
            <ChoiceRow label="No, this does not apply to me" selected={periods === 'never'} onPress={() => set({ periods: 'never', stage: null, goals: [] })} />
          </Animated.View>
        ) : null}
      </View>
    </Frame>
  );
}
