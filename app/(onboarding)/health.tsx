import { useRouter } from 'expo-router';
import { Frame } from '@/features/onboarding/Frame';
import { ConditionPicker } from '@/features/health/ConditionPicker';
import { Text } from '@/ui/Text';
import { useDraft } from '@/store/onboarding';

export default function Health() {
  const router = useRouter();
  const { conditions, set } = useDraft();
  const next = () => router.push('/(onboarding)/stage');
  return (
    <Frame
      step={4}
      title="Anything we should already know?"
      sub="Conditions you already live with. Your doctor sees these at your first consultation, so you don't have to start by explaining them."
      onNext={next}
      next={conditions.length ? 'Continue' : 'Nothing to add'}
    >
      <ConditionPicker value={conditions} onChange={(v) => set({ conditions: v })} />
      {conditions.includes('pcos') ? (
        <Text variant="bodySm" color="inkSubtle" style={{ marginTop: 14 }}>PCOS widens your period predictions to match how PCOS cycles actually behave.</Text>
      ) : null}
    </Frame>
  );
}
