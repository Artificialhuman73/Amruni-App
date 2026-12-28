import { useRouter } from 'expo-router';
import { Frame } from '@/features/onboarding/Frame';
import { Field } from '@/ui/Controls';
import { Text } from '@/ui/Text';
import { useDraft } from '@/store/onboarding';

export default function Name() {
  const router = useRouter();
  const { name, set } = useDraft();
  const ok = name.trim().length >= 2;
  return (
    <Frame step={2} title="What should we call you?" sub="The name your doctor will see on your appointments. A first name is enough." onNext={() => router.push('/(onboarding)/dob')} nextDisabled={!ok}>
      <Field
        label="Your name"
        value={name}
        onChangeText={(v) => set({ name: v.replace(/\s{2,}/g, ' ').slice(0, 40) })}
        autoFocus
        autoCapitalize="words"
        autoComplete="given-name"
        textContentType="givenName"
        returnKeyType="next"
        onSubmitEditing={() => ok && router.push('/(onboarding)/dob')}
      />
      <Text variant="bodySm" color="inkSubtle" style={{ marginTop: 12 }}>In Community you always post under an anonymous name instead.</Text>
    </Frame>
  );
}
