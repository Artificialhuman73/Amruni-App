import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Frame } from '@/features/onboarding/Frame';
import { Text } from '@/ui/Text';
import { Radio } from '@/ui/Controls';
import { useTheme } from '@/theme/ThemeProvider';
import { stagesFor, suggestStage } from '@/lib/lifeStage';
import { draftCycles, draftDob, useDraft } from '@/store/onboarding';
import { tap } from '@/lib/haptics';
import { ageFromDob } from '@/lib/dates';

export default function StageStep() {
  const router = useRouter();
  const { c } = useTheme();
  const d = useDraft();
  const stage = d.stage ?? suggestStage(draftDob(d));
  return (
    <Frame step={5} title="Which stage are you in?" sub="This organises what you see. It is never used to guess a diagnosis." onNext={() => { d.set({ stage }); router.push('/(onboarding)/goals'); }}>
      <View accessibilityRole="radiogroup" style={{ gap: 8 }}>
        {stagesFor(d.gender, ageFromDob(draftDob(d)), draftCycles(d)).map((s) => {
          const on = s.id === stage;
          return (
            <Pressable
              key={s.id}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              accessibilityLabel={`${s.label}. ${s.desc}`}
              onPress={() => { tap(); d.set({ stage: s.id }); }}
              android_ripple={{ color: c.brandWash }}
              style={{ minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 14, borderWidth: 1.5, borderColor: on ? c.brand : c.border, backgroundColor: on ? c.surface : c.surface + 'B3' }}
            >
              <View style={{ flex: 1 }}>
                <Text variant="body" weight="bold">{s.label}</Text>
                <Text variant="bodySm" color="inkSubtle">{s.desc}</Text>
              </View>
              <Radio selected={on} />
            </Pressable>
          );
        })}
      </View>
    </Frame>
  );
}
