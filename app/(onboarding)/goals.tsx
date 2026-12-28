import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { Frame } from '@/features/onboarding/Frame';
import { Text } from '@/ui/Text';
import { Check } from '@/ui/icons';
import { useTheme } from '@/theme/ThemeProvider';
import { GOALS, type GoalId } from '@/lib/lifeStage';
import { useDraft } from '@/store/onboarding';
import { tap } from '@/lib/haptics';

export default function Goals() {
  const router = useRouter();
  const { c } = useTheme();
  const { goals, set } = useDraft();
  const toggle = (id: GoalId) => { tap(); set({ goals: goals.includes(id) ? goals.filter((g) => g !== id) : [...goals, id] }); };
  return (
    <Frame
      step={6}
      title="What brings you here?"
      sub="Pick as many as fit. Home is arranged around them."
      onNext={() => router.push('/(onboarding)/ready')}
      next={goals.length ? `Finish · ${goals.length} chosen` : 'Finish'}
    >
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {GOALS.map((g) => {
          const on = goals.includes(g.id);
          return (
            <Pressable
              key={g.id}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: on }}
              accessibilityLabel={`${g.label}. ${g.desc}`}
              onPress={() => toggle(g.id)}
              android_ripple={{ color: c.brandWash }}
              style={{ width: '48.7%', minHeight: 96, padding: 12, borderRadius: 16, borderWidth: 1.5, borderColor: on ? c.brand : c.border, backgroundColor: on ? c.surface : c.surface + 'B3' }}
            >
              <Text variant="body" weight="bold" style={{ paddingRight: 18 }}>{g.label}</Text>
              <Text variant="labelSm" weight="regular" color="inkSubtle" style={{ marginTop: 4 }}>{g.desc}</Text>
              {on ? (
                <Animated.View entering={ZoomIn.duration(240)} style={{ position: 'absolute', top: 10, right: 10, width: 20, height: 20, borderRadius: 10, backgroundColor: c.brand, alignItems: 'center', justifyContent: 'center' }}>
                  <Check size={12} color={c.onBrand} strokeWidth={3} />
                </Animated.View>
              ) : null}
            </Pressable>
          );
        })}
      </View>
    </Frame>
  );
}
