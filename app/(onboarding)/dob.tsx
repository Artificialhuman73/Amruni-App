import { View } from 'react-native';
import { useRouter } from 'expo-router';
import Animated, { FadeIn } from 'react-native-reanimated';
import { Frame } from '@/features/onboarding/Frame';
import { BirthDate } from '@/ui/BirthDate';
import { ChoiceRow } from '@/ui/Choice';
import { Text } from '@/ui/Text';
import { draftDob, useDraft } from '@/store/onboarding';
import { ageFromDob } from '@/lib/dates';
import { useTr } from '@/lib/i18n';

/**
 * Age decides which care and consent rules apply, so it is a real date. Under
 * 18, a parent or guardian must know. Self-attested for now: SRS FR-003 asks
 * for a legally reviewed guardian workflow, which is not built.
 */
export default function Dob() {
  const router = useRouter();
  const tr = useTr();
  const d = useDraft();
  const dob = draftDob(d);
  const age = ageFromDob(dob);
  const inRange = age != null && age >= 10 && age <= 110;
  const filled = d.day.length > 0 && d.month.length > 0 && d.year.length === 4;
  const error = filled && !dob ? 'That date does not exist, or is in the future. Check the day, month and year.'
    : dob && !inRange ? (age != null && age < 10 ? 'Amruni is for ages 10 and over.' : 'Please check the year.') : null;
  const minor = inRange && age < 18;
  const ok = Boolean(dob && inRange && (!minor || d.guardianOk));
  const first = d.name.trim().split(' ')[0];

  return (
    <Frame step={3} title={tr('When were you born, {name}?', { name: first })} sub="Your age sets which care and consent rules apply. Other people never see it."
      onNext={() => router.push('/(onboarding)/stage')} nextDisabled={!ok}>
      <BirthDate raw={{ d: d.day, m: d.month, y: d.year }} onRaw={(r) => d.set({ day: r.d, month: r.m, year: r.y, stage: null, guardianOk: false, student: d.student && (ageFromDob(draftDob({ day: r.d, month: r.m, year: r.y })) ?? 111) <= 35 })} />
      {error ? <Text variant="bodySm" color="alert" style={{ marginTop: 10 }} accessibilityLiveRegion="polite">{error}</Text> : null}
      {inRange ? (
        <Animated.View entering={FadeIn.duration(220)} style={{ marginTop: 16, gap: 8 }}>
          {minor ? <ChoiceRow kind="multi" label="A parent or guardian knows I use Amruni" desc="Needed if you are under 18. They should agree to it too." selected={d.guardianOk} onPress={() => d.set({ guardianOk: !d.guardianOk })} /> : null}
          {age <= 35 ? <ChoiceRow kind="multi" label="I am a student" desc="Adds help for exams, sleep and stress" selected={d.student} onPress={() => d.set({ student: !d.student })} /> : null}
        </Animated.View>
      ) : null}
      <View style={{ height: 8 }} />
    </Frame>
  );
}
