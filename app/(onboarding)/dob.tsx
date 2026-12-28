import { useRef } from 'react';
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Frame } from '@/features/onboarding/Frame';
import { Field, Checkbox, type InputRef } from '@/ui/Controls';
import { Text } from '@/ui/Text';
import { Card } from '@/ui/Surface';
import { Info } from '@/ui/icons';
import { useTheme } from '@/theme/ThemeProvider';
import { draftDob, useDraft } from '@/store/onboarding';
import { ageFromDob } from '@/lib/dates';
import { stageLabel, suggestStage } from '@/lib/lifeStage';
import { tap } from '@/lib/haptics';

/**
 * Age sets which care and consent rules apply, so it is asked as a real date
 * (day, month, year), not a slider. A woman under 18 confirms a parent or
 * guardian knows she is using Amruni. Self-attested for now: SRS FR-003 calls
 * for a legally reviewed guardian-consent workflow, which is not built yet.
 */
export default function Dob() {
  const router = useRouter();
  const { c } = useTheme();
  const d = useDraft();
  const month = useRef<InputRef>(null);
  const year = useRef<InputRef>(null);

  const dob = draftDob(d);
  const age = ageFromDob(dob);
  const inRange = age != null && age >= 10 && age <= 110;
  const minor = age != null && age < 18;
  const filled = d.day.length > 0 && d.month.length > 0 && d.year.length === 4;
  const error = filled && !dob ? 'That date does not exist. Check the day and month.'
    : dob && !inRange ? (age != null && age < 10 ? 'Amruni is for ages 10 and over.' : 'Please check the year.') : null;
  const ok = Boolean(dob && inRange && (!minor || d.guardianOk));

  const go = () => {
    d.set({ stage: d.stage ?? suggestStage(dob) });
    router.push('/(onboarding)/health');
  };

  return (
    <Frame step={3} title={`When were you born${d.name ? `, ${d.name.trim().split(' ')[0]}` : ''}?`} sub="Your age sets which care and consent rules apply. It never appears on your profile." onNext={go} nextDisabled={!ok}>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Field label="Day" style={{ flex: 1 }} value={d.day} onChangeText={(v) => { const x = v.replace(/\D/g, '').slice(0, 2); d.set({ day: x }); if (x.length === 2) month.current?.focus(); }} keyboardType="number-pad" maxLength={2} placeholder="DD" autoFocus />
        <Field label="Month" style={{ flex: 1 }} inputRef={month} value={d.month} onChangeText={(v) => { const x = v.replace(/\D/g, '').slice(0, 2); d.set({ month: x }); if (x.length === 2) year.current?.focus(); }} keyboardType="number-pad" maxLength={2} placeholder="MM" />
        <Field label="Year" style={{ flex: 1.4 }} inputRef={year} value={d.year} onChangeText={(v) => d.set({ year: v.replace(/\D/g, '').slice(0, 4) })} keyboardType="number-pad" maxLength={4} placeholder="YYYY" />
      </View>
      {error ? <Text variant="bodySm" color="emergency" style={{ marginTop: 10 }} accessibilityLiveRegion="polite">{error}</Text> : null}

      {dob && inRange ? (
        <Animated.View entering={FadeInDown.duration(360)} style={{ marginTop: 20, gap: 12 }}>
          <Card padded={16}>
            <Text variant="overline" color="brand">Age {age}</Text>
            <Text variant="titleSm" style={{ marginTop: 3 }}>{stageLabel(suggestStage(dob))}</Text>
            <Text variant="bodySm" color="inkMuted" style={{ marginTop: 4 }}>You can change your life stage on a later screen.</Text>
          </Card>
          {minor ? (
            <Pressable
              accessibilityRole="checkbox"
              accessibilityState={{ checked: d.guardianOk }}
              onPress={() => { tap(); d.set({ guardianOk: !d.guardianOk }); }}
              style={{ flexDirection: 'row', gap: 12, padding: 14, borderRadius: 14, backgroundColor: c.warningBg, borderWidth: 1, borderColor: d.guardianOk ? c.warning : c.warningBorder }}
            >
              <Checkbox checked={d.guardianOk} color={c.warning} />
              <View style={{ flex: 1, gap: 4 }}>
                <Text variant="bodySm" style={{ color: c.warningInk }}>A parent or guardian knows I am using Amruni and agrees.</Text>
                <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
                  <Info size={14} color={c.warning} />
                  <Text variant="labelSm" weight="regular" style={{ color: c.warningInk, flex: 1 }}>Under 18? Guardian confirmation by SMS is coming.</Text>
                </View>
              </View>
            </Pressable>
          ) : null}
        </Animated.View>
      ) : null}
    </Frame>
  );
}
