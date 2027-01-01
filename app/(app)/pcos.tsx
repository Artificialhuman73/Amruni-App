import { useEffect, useRef, useState } from 'react';
import { BackHandler, View } from 'react-native';
import { useRouter } from 'expo-router';
import Animated, { FadeIn, FadeInRight } from 'react-native-reanimated';
import { useMutation } from '@tanstack/react-query';
import { Page, Section } from '@/ui/Page';
import { Screen, AppBar } from '@/ui/Screen';
import { Text } from '@/ui/Text';
import { Card } from '@/ui/Surface';
import { ChoiceRow } from '@/ui/Choice';
import { Field } from '@/ui/Controls';
import { Button } from '@/ui/Button';
import { ProgressBar } from '@/ui/Feedback';
import { Note } from '@/ui/Rows';
import { useSnackbar } from '@/ui/Snackbar';
import { useConsentGate } from '@/features/consent/ConsentGate';
import { bmiOf } from '@/features/profile/fields';
import { meApi, type PcosAnswers } from '@/services/endpoints';
import { apiError } from '@/services/http';
import { useApp } from '@/store/app';
import { useWho } from '@/lib/who';
import { usePrivateScreen } from '@/lib/privacy';
import { useTheme } from '@/theme/ThemeProvider';

type Q = { id: 'irregular' | 'weightGain' | 'hairGrowth' | 'skinDarkening' | 'pimples' | 'regExercise' | 'fastFood'; q: string; help: string };
const QS: Q[] = [
  { id: 'irregular', q: 'Are your periods often irregular?', help: 'They vary a lot from month to month, or you sometimes skip one.' },
  { id: 'weightGain', q: 'Have you gained weight without a clear reason?', help: 'No real change in what you eat or how you move.' },
  { id: 'hairGrowth', q: 'Do you have extra hair growth?', help: 'Coarse or dark hair on the face, chin, chest or back.' },
  { id: 'skinDarkening', q: 'Has skin darkened in the folds?', help: 'Velvety dark patches on the neck, underarms or groin.' },
  { id: 'pimples', q: 'Do pimples keep coming back?', help: 'Often along the jaw.' },
  { id: 'regExercise', q: 'Do you exercise regularly?', help: 'A walk, yoga or the gym, most weeks.' },
  { id: 'fastFood', q: 'Do you eat fast food often?', help: 'Several times a week or more.' },
];
const RESULT = {
  low: { t: 'Few signs right now', b: 'Your answers do not point strongly to PCOS. If your periods change or something worries you, a gynaecologist can still help.' },
  moderate: { t: 'Some signs worth asking about', b: 'A few of your answers are common in PCOS. They are common for other reasons too, so a doctor would check with a scan or blood test.' },
  high: { t: 'Several signs worth checking', b: 'Your answers match a pattern doctors look into for PCOS. It is common and it can be managed well. A gynaecologist is the right next step.' },
} as const;

export default function Pcos() {
  usePrivateScreen();
  const router = useRouter();
  const { c } = useTheme();
  const snack = useSnackbar();
  const gate = useConsentGate('assessment');
  const { profile, health, patchHealth, patchProfile } = useApp();
  const { age, cycles } = useWho();
  const [i, setI] = useState(-1);
  const [a, setA] = useState<Partial<Record<Q['id'], boolean>>>({});
  const [h, setH] = useState(profile.heightCm ? String(profile.heightCm) : '');
  const [w, setW] = useState(profile.weightKg ? String(profile.weightKg) : '');
  const run = useMutation({ mutationFn: (x: PcosAnswers) => meApi.pcosScreening(x), onError: (e) => snack.show(apiError(e, 'We could not work this out just now. Your answers are still here.')) });
  const total = QS.length + 1;
  const back = () => (run.data ? router.back() : i >= 0 ? setI(i - 1) : router.back());

  // The phone's own back goes one question back too, and does not throw the answers away.
  const step = useRef<() => boolean>(() => false);
  useEffect(() => { step.current = () => { if (run.data || i < 0) return false; setI(i - 1); return true; }; });
  useEffect(() => { const s = BackHandler.addEventListener('hardwareBackPress', () => step.current()); return () => s.remove(); }, []);

  if (!cycles) return <Page title="PCOS check"><Text variant="body" color="inkMuted">This check is about ovaries and periods, so it does not apply to your profile. You can change your profile in Settings.</Text></Page>;
  if (run.data) {
    const r = RESULT[run.data.band];
    const has = health.conditions.some((x) => /pco/i.test(x));
    return (
      <Page title={r.t} intro={r.b} footer={<View style={{ gap: 8 }}><Button label="See a gynaecologist" onPress={() => router.replace({ pathname: '/(app)/(tabs)/consult', params: { spec: 'Gynaecology' } })} /><Button label="Done" variant="outlined" size="md" onPress={() => router.back()} /></View>}>
        {run.data.topFactors?.length ? <Section title="What stood out"><Card padded={16}><View style={{ gap: 6 }}>{run.data.topFactors.slice(0, 4).map((x) => <Text key={x} variant="body">{x}</Text>)}</View></Card></Section> : null}
        <Note>This is a screening from your own answers, not a diagnosis. Only a doctor can confirm PCOS.</Note>
        <Section title="Good to do meanwhile"><Text variant="body" color="inkMuted">Log your next two or three periods in Track. Real dates help a doctor more than anything else.</Text></Section>
        {!has ? <Button label="A doctor has already told me I have PCOS" variant="text" size="sm" onPress={() => { patchHealth({ conditions: [...health.conditions, 'pcos'] }); snack.show('Added to your record.'); }} /> : null}
      </Page>
    );
  }
  if (i < 0) return (
    <Page title="PCOS check" intro="Eight short questions, about a minute." footer={<Button label="Start" onPress={async () => { if (await gate.ensure()) setI(0); }} />}>
      <Text variant="bodyLg" color="inkMuted">PCOS (also called PCOD) is a common hormone pattern. It can bring irregular periods, acne, hair growth and weight changes, and it can be managed.</Text>
      <Note>This looks for signs in what you tell us. It is not a diagnosis, and it is not for use in pregnancy.</Note>
      {gate.sheet}
    </Page>
  );
  const q = QS[i];
  const hn = Number(h.replace(',', '.')); const wn = Number(w.replace(',', '.'));
  const bmi = hn >= 50 && hn <= 250 && wn >= 10 && wn <= 350 ? bmiOf(hn, wn) : null;
  const finish = (skip: boolean) => { if (!skip && bmi) patchProfile({ heightCm: hn, weightKg: wn }); run.mutate({ ...(a as Record<Q['id'], boolean>), age: age ?? undefined, bmi: skip ? undefined : bmi ?? undefined }); };
  return (
    <Screen footer={q ? undefined : <View style={{ gap: 8 }}><Button label="See my result" onPress={() => finish(false)} loading={run.isPending} disabled={!bmi} /><Button label="Skip this one" variant="text" size="sm" onPress={() => finish(true)} disabled={run.isPending} /></View>}>
      <AppBar onBack={back} />
      <View style={{ flexDirection: 'row', marginTop: 4 }}><ProgressBar value={(i + 1) / total} color={c.brand} /></View>
      <Animated.View key={i} entering={i === 0 ? FadeIn.duration(220) : FadeInRight.duration(260)} style={{ gap: 20, paddingTop: 28 }}>
        <View style={{ gap: 8 }}><Text variant="headline" accessibilityRole="header">{q ? q.q : 'Your height and weight'}</Text><Text variant="body" color="inkMuted">{q ? q.help : 'Weight for height is part of how doctors read these signs.'}</Text></View>
        {q ? (
          <View style={{ gap: 10 }}>{[true, false].map((v) => <ChoiceRow key={String(v)} label={v ? 'Yes' : 'No'} selected={a[q.id] === v} onPress={() => { setA({ ...a, [q.id]: v }); setTimeout(() => setI(i + 1), 180); }} />)}</View>
        ) : (
          <View style={{ flexDirection: 'row', gap: 12 }}><View style={{ flex: 1 }}><Field label="Height (cm)" error={h && !(hn >= 50 && hn <= 250) ? 'Enter a height between 50 and 250 cm.' : undefined} value={h} onChangeText={setH} keyboardType="decimal-pad" placeholder="160" /></View><View style={{ flex: 1 }}><Field label="Weight (kg)" error={w && !(wn >= 10 && wn <= 350) ? 'Enter a weight between 10 and 350 kg.' : undefined} value={w} onChangeText={setW} keyboardType="decimal-pad" placeholder="58" /></View></View>
        )}
      </Animated.View>
    </Screen>
  );
}
