import { useRouter } from 'expo-router';
import { Frame } from '@/features/onboarding/Frame';
import { ConditionPicker } from '@/features/health/ConditionPicker';
import { Text } from '@/ui/Text';
import { draftCycles, useDraft } from '@/store/onboarding';

/** Optional, and last: by now it is clear why a doctor would want to know. */
export default function Health() {
  const router = useRouter();
  const d = useDraft();
  const { conditions, set } = d;
  const next = () => router.push('/(onboarding)/ready');
  return (
    <Frame step={6} title="Anything you already live with?" sub="Optional. Doctors you book can see this, so you do not have to explain it each time."
      onNext={next} next={conditions.length ? 'Finish' : 'Skip for now'}>
      <ConditionPicker cycles={draftCycles(d)} value={conditions} onChange={(v) => set({ conditions: v })} />
      {conditions.includes('pcos') ? <Text variant="bodySm" color="inkSubtle" style={{ marginTop: 14 }}>With PCOS we widen your period predictions, because cycles vary more.</Text> : null}
    </Frame>
  );
}
