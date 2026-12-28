import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { Frame } from '@/features/onboarding/Frame';
import { ChoiceRow } from '@/ui/Choice';
import { Segmented } from '@/ui/Controls';
import { Text } from '@/ui/Text';
import { stagesFor, suggestStage } from '@/lib/lifeStage';
import { draftCycles, draftDob, useDraft } from '@/store/onboarding';
import { ageFromDob } from '@/lib/dates';

/** Shows only stages that can apply. From 45, asks whether periods have stopped, because that, not age, separates the two. */
export default function StageStep() {
  const router = useRouter();
  const d = useDraft();
  const dob = draftDob(d);
  const age = ageFromDob(dob);
  const cycles = draftCycles(d);
  const askStopped = d.gender === 'female' && (age ?? 0) >= 45;
  const options = stagesFor(d.gender, age, cycles);
  const guess = suggestStage(dob, cycles, d.periods ?? undefined);
  const stage = options.some((o) => o.id === d.stage) ? d.stage! : options.some((o) => o.id === guess) ? guess : options[0].id;
  return (
    <Frame step={4} title="Where are you right now?" sub="This arranges what you see. You can change it any time, and it is never used as a diagnosis."
      onNext={() => { d.set({ stage }); router.push('/(onboarding)/goals'); }} nextDisabled={askStopped && !d.periods}>
      <View style={{ gap: 24 }}>
        {askStopped ? (
          <View style={{ gap: 8 }}>
            <Text variant="label" color="onBrandSoft">Have your periods stopped for a year or more?</Text>
            <Segmented label="Have your periods stopped" value={d.periods === 'never' ? null : d.periods} onChange={(p) => d.set({ periods: p, stage: null })}
              options={[{ id: 'stopped', label: 'Yes, stopped' }, { id: 'yes', label: 'No, not yet' }]} />
          </View>
        ) : null}
        <View accessibilityRole="radiogroup" style={{ gap: 8 }}>
          {options.map((s) => <ChoiceRow key={s.id} label={s.label} desc={s.desc} selected={s.id === stage} onPress={() => d.set({ stage: s.id })} />)}
        </View>
      </View>
    </Frame>
  );
}
