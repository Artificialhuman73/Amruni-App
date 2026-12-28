import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { Frame } from '@/features/onboarding/Frame';
import { ChoiceRow } from '@/ui/Choice';
import { useLayout } from '@/ui/layout';
import { useTr } from '@/lib/i18n';
import { goalsFor, suggestStage, type GoalId } from '@/lib/lifeStage';
import { draftCycles, draftDob, useDraft } from '@/store/onboarding';
import { ageFromDob } from '@/lib/dates';

export default function Goals() {
  const router = useRouter();
  const tr = useTr();
  const { wide } = useLayout();
  const d = useDraft();
  const dob = draftDob(d);
  const cycles = draftCycles(d);
  const options = goalsFor(cycles, ageFromDob(dob), d.stage ?? suggestStage(dob, cycles), d.student);
  const chosen = d.goals.filter((g) => options.some((o) => o.id === g));
  const toggle = (id: GoalId) => d.set({ goals: chosen.includes(id) ? chosen.filter((g) => g !== id) : [...chosen, id] });
  return (
    <Frame step={5} title="What would help most?" sub="Pick as many as you like. Home is arranged around them."
      onNext={() => { d.set({ goals: chosen }); router.push('/(onboarding)/health'); }}
      next={chosen.length ? tr('Continue with {n}', { n: chosen.length }) : 'Continue'}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {options.map((g) => (
          <View key={g.id} style={{ width: wide ? '49%' : '100%' }}>
            <ChoiceRow kind="multi" label={g.label} desc={g.desc} selected={chosen.includes(g.id)} onPress={() => toggle(g.id)} />
          </View>
        ))}
      </View>
    </Frame>
  );
}
