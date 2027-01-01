import { openExternal } from '@/lib/openExternal';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BackHandler, View, type ScrollViewInstance } from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Screen, AppBar } from '@/ui/Screen';
import { Page, Section } from '@/ui/Page';
import { Text } from '@/ui/Text';
import { Card } from '@/ui/Surface';
import { Button } from '@/ui/Button';
import { EmptyState, ProgressBar, Skeleton } from '@/ui/Feedback';
import { Note } from '@/ui/Rows';
import { FileText, Lock, Phone } from '@/ui/icons';
import { useSnackbar } from '@/ui/Snackbar';
import { AnswerList, say } from '@/features/forms/Answers';
import { FormPicture, FormThumb } from '@/features/forms/FormList';
import { FieldView } from '@/features/forms/FieldView';
import { useConsentGate } from '@/features/consent/ConsentGate';
import { askAgain, carryOver, answered, dangerIn, fieldsFor, formById, sectionsFor, selfHarmFlag, showAnswer, VERSION, type Answers, type Ctx, type Danger } from '@/data/caseHistory';
import { fillIn, knownFor, movedOn, sourceOf, type Known } from '@/data/known';
import { useHistory, useMeds, usePredictions } from '@/features/queries';
import { DOSHA, needsSupport, scorePrakriti } from '@/data/intake';
import { srqResult, SRQ_BANDS } from '@/data/counselling';
import { intakeApi } from '@/services/endpoints';
import { apiError, statusOf } from '@/services/http';
import { readJSON, writeJSON } from '@/lib/storage';
import { usePrivateScreen } from '@/lib/privacy';
import { useWho } from '@/lib/who';
import { useApp } from '@/store/app';
import { fmt, dayFrom } from '@/lib/dates';
import { learnedCycle } from '@/lib/cycle';
import { confirm, warn } from '@/lib/haptics';

const KEY = 'amruni_form_drafts';
type Drafts = Record<string, { answers: Answers; at: number; step: number }>;
type Prakriti = { label: string; percent: Record<string, number>; dominant: 'vata' | 'pitta' | 'kapha'; answered: number; total: number };

const stamp = () => Date.now();
/** "None of these" to the emergency question says nothing worth reading first. A real tick stays. */
const calm = ({ redFlags, ...a }: Answers): Answers => (Array.isArray(redFlags) && redFlags.some((x) => x !== 'None of these') ? { redFlags, ...a } : a);

/** One topic per page, saved as you go, checked for emergencies before anything else, read back before it is sent. */
export default function Intake() {
  usePrivateScreen();
  const { form: id, appointmentId } = useLocalSearchParams<{ form: string; appointmentId?: string }>();
  const form = formById(id);
  const router = useRouter();
  const qc = useQueryClient();
  const snack = useSnackbar();
  const gate = useConsentGate('assessment');
  const who = useWho();
  const profile = useApp((s) => s.profile);
  const scroll = useRef<ScrollViewInstance>(null);
  const ctx: Ctx = useMemo(() => ({ cycles: who.cycles, gender: who.gender ?? null, age: who.age, periods: profile.periods }), [who.cycles, who.gender, who.age, profile.periods]);

  // What she has already told the app, so the form does not ask for it again.
  const cycle = useApp((s) => s.cycle); const pregnancy = useApp((s) => s.pregnancy); const health = useApp((s) => s.health);
  const stage = useApp((s) => s.prefs.stage); const told = useApp((s) => s.prefs.cycleTold);
  const meds = useMeds().medications; const history = useHistory().data; const ml = usePredictions(who.predictions).data;
  const known: Known = useMemo(() => {
    const words = (l?: { text?: string; title?: string }[]) => (l ?? []).map((x) => x.text ?? x.title ?? '').filter(Boolean);
    const learned = ml?.ready && ml.cyclesKnown ? learnedCycle(cycle, ml).cycleLength : null;
    return knownFor({
      cycles: who.cycles, pregnant: stage === 'pregnancy', cycle, learned, told, pregnancyStart: pregnancy.lastPeriodStart, profile,
      conditions: health.conditions, allergies: health.allergies, meds, family: words(history?.family), operations: words(history?.procedures),
    });
  }, [who.cycles, stage, cycle, ml, told, pregnancy.lastPeriodStart, profile, health, meds, history]);

  const spots = useRef<Record<string, number>>({});
  const top = useRef(0);

  const [answers, setAnswers] = useState<Answers>({});
  const [step, setStep] = useState(-1);
  const [skipped, setSkipped] = useState<string[]>([]);
  const [opened, setOpened] = useState<string[]>([]);
  const [tried, setTried] = useState(false);
  const [alarm, setAlarm] = useState<Danger | null>(null);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [changing, setChanging] = useState(false);
  // Parts still to be asked again when last time's answers are used for a new visit.
  const [due, setDue] = useState<string[]>([]);
  // The start page opens in front of whoever is near, so private answers wait for a tap.
  const [bare, setBare] = useState(false);
  const [draft, setDraft] = useState<Drafts[string] | null>(null);
  const last = useQuery({ queryKey: ['intake-latest', id], queryFn: () => intakeApi.latest(id), enabled: !!form, retry: 1 });
  const earlier = last.data?.answers && Object.keys(last.data.answers).length ? last.data : null;

  useEffect(() => { void readJSON<Drafts>(KEY, {}).then((d) => setDraft(d[id] ?? null)); }, [id]);

  // Sensitive answers stay in memory: a draft file on the phone is not the place for them.
  const hidden = useMemo(() => new Set(form?.sections.filter((s) => s.sensitive).flatMap((s) => s.fields.map((f) => f.id)) ?? []), [form]);
  const keep = async (a: Answers | null, at: number) => {
    const all = await readJSON<Drafts>(KEY, {});
    if (a) all[id] = { answers: Object.fromEntries(Object.entries(a).filter(([k]) => !hidden.has(k))), at: stamp(), step: at }; else delete all[id];
    await writeJSON(KEY, all);
  };

  // Filling it newly: what was said last time stands under each question. Private parts and answers true only on the day are left out.
  const before: Answers = useMemo(() => (earlier ? carryOver(earlier.answers) : {}), [earlier]);

  const sections = form ? sectionsFor(form, answers, ctx) : [];
  const review = step === sections.length;
  const s = sections[step];
  const toTop = () => scroll.current?.scrollTo({ y: 0, animated: false });
  const goTo = (n: number) => { setStep(n); if (n >= sections.length) setChanging(false); setTried(false); toTop(); };
  const back = () => { if (alarm) { setAlarm(null); return true; } if (due.length) { setDue([]); setChanging(false); goTo(-1); return true; } if (changing) { goTo(sections.length); return true; } if (step >= 0 && !sent) { goTo(step - 1); return true; } return false; };
  const backRef = useRef(back);
  useEffect(() => { backRef.current = back; });
  // Only while this screen is in front: SOS can be open on top of it.
  useFocusEffect(useCallback(() => { const h = BackHandler.addEventListener('hardwareBackPress', () => backRef.current()); return () => h.remove(); }, []));

  if (!form) return <Page title="Form"><EmptyState icon={FileText} title="This form is not here" action="Go back" onAction={() => router.back()} /></Page>;

  const begin = async (a?: Answers, at = 0) => {
    if (!(await gate.ensure())) return;
    const list = sectionsFor(form, a ?? {}, ctx);
    // A draft leaves its private part out, so picking up later starts there rather than past it.
    const lost = a && a === draft?.answers ? list.findIndex((x) => x.sensitive) : -1;
    const again = lost >= 0 && lost < at;
    setDue([]); setChanging(false); setSkipped([]); setOpened([]);
    const from = Math.min(again ? lost : at, list.length);
    setAnswers(fillIn(a ? list.slice(from) : form.sections, a ?? {}, ctx, known)); goTo(from);
    if (again) snack.show('Private answers are never kept on the phone, so this part starts empty.');
  };
  // Last time's answers, for this visit: ask what may have changed since, then read it all back.
  const reuse = async (old: Answers) => {
    if (!(await gate.ensure())) return;
    const a = carryOver(old); const stale = movedOn(a, known); for (const x of stale) delete a[x];
    const list = sectionsFor(form, a, ctx); const now = askAgain(form, a, ctx);
    const again = list.filter((x) => now.includes(x.id) || x.fields.some((f) => stale.includes(f.id))).map((x) => x.id);
    setSkipped([]); setOpened([]); setAnswers(fillIn(list.filter((x) => again.includes(x.id)), a, ctx, known)); setDue(again); setChanging(again.length > 0);
    goTo(again.length ? list.findIndex((x) => x.id === again[0]) : list.length);
  };
  const problem = (fid: string, x = s): string | null => {
    const f = x?.fields.find((y) => y.id === fid); const v = answers[fid];
    if (!f) return null;
    if (f.id === 'redFlags' && !answered(v)) return 'Choose a symptom or select Others.';
    if (f.required && !answered(v)) return f.kind === 'multi' ? 'Choose at least one, or “None of these”.' : 'This one is needed.';
    if (f.kind === 'number' && v != null && !(Number(v) >= (f.min ?? 0) && Number(v) <= (f.max ?? 1e9))) return `Enter a number from ${f.min} to ${f.max}.`;
    return null;
  };
  // After changing one part from the read-back, go straight there again, unless the change opened something that has to be answered.
  const onward = () => {
    if (!changing) return goTo(step + 1);
    const left = due.filter((x) => x !== s.id && sections.some((y) => y.id === x)); setDue(left);
    if (left.length) return goTo(sections.findIndex((x) => x.id === left[0]));
    const open = sections.findIndex((x) => !skipped.includes(x.id) && !(x.gated && !opened.includes(x.id)) && fieldsFor(x, answers, ctx).some((f) => problem(f.id, x)));
    return goTo(open >= 0 ? open : sections.length);
  };
  const next = () => {
    const shut = s.gated && !opened.includes(s.id);
    const wrong = shut ? undefined : fieldsFor(s, answers, ctx).find((f) => problem(f.id));
    if (wrong) {
      setTried(true); warn(); snack.show('Something on this page still needs an answer.');
      scroll.current?.scrollTo({ y: Math.max(0, (spots.current[wrong.id] ?? 0) - 24), animated: true });
      return;
    }
    void keep(answers, step + 1);
    const danger = shut ? null : dangerIn(s, answers);
    if (danger) { warn(); setAlarm(danger); return; }
    onward();
  };
  // Answers to questions that no longer apply are dropped, so a doctor never reads a stale branch.
  const clean = () => {
    const out: Answers = {};
    for (const x of sections) if (!skipped.includes(x.id)) for (const f of fieldsFor(x, answers, ctx)) if (answered(answers[f.id])) out[f.id] = answers[f.id];
    return out;
  };
  const prakriti = form.id === 'ayurveda' ? (scorePrakriti(answers) as Prakriti | null) : null;
  const submit = async () => {
    setBusy(true);
    try {
      await intakeApi.submit({ formId: form.id, answers: { ...clean(), _version: VERSION }, skippedSections: skipped, prakriti, appointmentId });
      await keep(null, 0); await qc.invalidateQueries({ queryKey: ['intakes'] }); await qc.invalidateQueries({ queryKey: ['intake-latest', id] });
      confirm(); setSent(true); toTop();
    } catch (e) { snack.show(statusOf(e) === 404 ? "The clinic's server cannot take this form yet. Your answers are kept on this phone." : apiError(e, 'Not sent yet. Your answers are kept on this phone.')); }
    finally { setBusy(false); }
  };

  if (alarm) return <Urgent kind={alarm} women={who.gender !== 'male'} onContinue={() => { setAlarm(null); onward(); }} onBack={() => setAlarm(null)} />;

  if (sent) {
    const srq = form.id === 'counselling' ? srqResult(answers) as { band: 'low' | 'moderate' | 'high' | null; urgent: boolean } : null;
    const help = selfHarmFlag(answers) || (form.id === 'homeopathy' && needsSupport(answers));
    return (
      <Page title="Saved to your record" footer={<Button label={appointmentId ? 'Back to my appointment' : 'Done'} onPress={() => (appointmentId ? router.replace({ pathname: '/waiting/[id]', params: { id: appointmentId } }) : router.back())} />}>
        <Animated.View entering={FadeInDown.duration(360)} style={{ gap: 16 }}>
          <Text variant="bodyLg" color="inkMuted">{appointmentId ? 'Your doctor can read it before you meet, so you will not have to repeat yourself.' : 'It goes with you to your next consultation. Fill it again any time things change.'}</Text>
          {help ? <Card padded={16}><Text variant="body" weight="bold">You do not have to carry this alone</Text><Text variant="body" color="inkMuted" style={{ marginTop: 4, marginBottom: 12 }}>Tele-MANAS counsellors answer day and night, free, in Kannada and English.</Text><Button label="Call Tele-MANAS 14416" icon={Phone} size="md" onPress={() => void openExternal('tel:14416')} /></Card> : null}
          {prakriti ? (
            <Card padded={16}>
              <Text variant="titleSm">{`Your answers lean ${prakriti.label}`}</Text>
              <Text variant="bodySm" color="inkMuted" style={{ marginTop: 4 }}>Ayurveda describes three tendencies, and most people are a mix. This is a starting sketch; your physician confirms it in person.</Text>
              <View style={{ gap: 14, marginTop: 16 }}>{(['vata', 'pitta', 'kapha'] as const).map((k) => <View key={k} style={{ gap: 6 }}><View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text variant="body" weight="semi">{DOSHA[k].name}</Text><Text variant="body">{`${prakriti.percent[k]}%`}</Text></View><View style={{ flexDirection: 'row' }}><ProgressBar value={prakriti.percent[k] / 100} /></View><Text variant="bodySm" color="inkMuted">{`${DOSHA[k].element}. ${DOSHA[k].trait}.`}</Text></View>)}</View>
              <Text variant="body" style={{ marginTop: 16 }}>{DOSHA[prakriti.dominant].note}</Text>
            </Card>
          ) : null}
          {srq?.band ? <Card padded={16}><Text variant="titleSm">{SRQ_BANDS[srq.band].title}</Text><Text variant="body" color="inkMuted" style={{ marginTop: 6 }}>{SRQ_BANDS[srq.band].body}</Text></Card> : null}
          {!appointmentId ? <Button label={form.id === 'counselling' ? 'Book a free session' : 'Find a doctor'} variant="tonal" size="md" onPress={() => (form.id === 'counselling' ? router.replace('/samadhana') : router.replace({ pathname: '/(app)/(tabs)/consult', params: { spec: form.specialties[0] } }))} /> : null}
        </Animated.View>
      </Page>
    );
  }

  const all = earlier ? calm(earlier.answers) : {};
  const open = Object.fromEntries(Object.entries(all).filter(([k]) => k !== 'redFlags' && !hidden.has(k)));
  const covered = Object.keys(all).some((k) => !(k in open) && answered(all[k]));
  if (step < 0) return (
    <Page title={form.label} intro={earlier ? undefined : form.intro} footer={(
      <View style={{ gap: 8 }}>
        <Button label={draft ? 'Carry on where I left off' : earlier ? 'Use my last answers' : 'Begin'} loading={last.isLoading && !draft} onPress={() => void (draft ? begin(draft.answers, draft.step) : earlier ? reuse(earlier.answers) : begin())} />
        {draft && earlier ? <Button label="Use my last answers" variant="outlined" size="md" onPress={() => void reuse(earlier.answers)} /> : null}
        {draft || earlier ? <Button label="Fill it newly" variant="outlined" size="md" onPress={() => void begin()} /> : null}
        {appointmentId ? <Button label="Skip for now" variant="text" size="md" onPress={() => router.back()} /> : null}
      </View>
    )}>
      {last.isLoading ? <Skeleton h={220} r={28} /> : earlier ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
          <FormThumb id={form.id} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text variant="titleSm" accessibilityRole="header">What you said last time</Text>
            {earlier.submittedAt ? <Text variant="bodySm" color="inkMuted">{`Filled ${fmt(dayFrom(earlier.submittedAt), { day: 'numeric', month: 'long', year: 'numeric' })}`}</Text> : null}
          </View>
        </View>
      ) : (
        <>
          <FormPicture id={form.id} />
          <Text variant="body" color="inkMuted">{`About ${form.minutes} minutes. Stop any time, and pick up later.`}</Text>
        </>
      )}
      {earlier ? (
        <>
          <AnswerList formId={form.id} answers={bare ? calm(earlier.answers) : open} />
          {!bare && covered ? <Button label="Show private answers" variant="tonal" size="md" onPress={() => setBare(true)} /> : null}
          <Text variant="body" color="inkMuted">Use these answers and we ask again only what may be different now. You can change any part before it is sent.</Text>
        </>
      ) : null}
      <Note icon={Lock}>Stored encrypted. Only you, and a doctor you book and share with, can read it.</Note>
      {gate.sheet}
    </Page>
  );

  const shut = s?.gated && !opened.includes(s.id);
  return (
    <Screen scrollProps={{ ref: scroll } as never} footer={review ? <Button label="Save to my record" onPress={submit} loading={busy} />
      : shut ? <View style={{ gap: 8 }}><Button label={s.gate?.enter ?? 'I am ready'} onPress={() => { setOpened([...opened, s.id]); setSkipped(skipped.filter((x) => x !== s.id)); }} /><Button label={s.gate?.skip ?? 'Skip this part'} variant="outlined" size="md" onPress={() => { setSkipped([...new Set([...skipped, s.id])]); onward(); }} /></View>
        : <Button label={changing && !due.length ? 'Done' : changing ? 'Next' : step === sections.length - 1 ? 'Read it back' : 'Next'} onPress={next} />}>
      <AppBar title={form.label} onBack={() => back()} />
      <View accessibilityRole="progressbar" accessibilityLabel={`Part ${Math.min(step + 1, sections.length)} of ${sections.length}`} style={{ flexDirection: 'row', marginTop: 4 }}><ProgressBar value={(step + (review ? 0 : 0.5)) / sections.length} /></View>
      {review ? (
        <View style={{ gap: 24, paddingTop: 24 }}>
          <View style={{ gap: 6 }}><Text variant="headline" accessibilityRole="header">Does this look right?</Text><Text variant="body" color="inkMuted">Tap a part to change it.</Text></View>
          {sections.map((x, i) => {
            const got = fieldsFor(x, answers, ctx).filter((f) => answered(answers[f.id]));
            return (
              <Section key={x.id} title={x.title} action={<Button label="Change" variant="text" size="sm" onPress={() => { setChanging(true); goTo(i); }} />}>
                {got.length && !skipped.includes(x.id) ? <Card padded={16}><View style={{ gap: 12 }}>{got.map((f) => <View key={f.id}><Text variant="bodySm" color="inkMuted">{f.label}</Text><Text variant="body">{f.kind === 'date' ? fmt(String(answers[f.id]), { day: 'numeric', month: 'long', year: 'numeric' }) : f.kind === 'dates' ? (answers[f.id] as string[]).map((d) => fmt(d)).join(', ') : f.unit ? `${showAnswer(answers[f.id])} ${f.unit}` : showAnswer(answers[f.id])}</Text></View>)}</View></Card>
                  : <Text variant="body" color="inkMuted">{skipped.includes(x.id) ? 'Skipped' : 'Nothing added'}</Text>}
              </Section>
            );
          })}
        </View>
      ) : (
        <Animated.View key={s.id} entering={FadeInDown.duration(280)} onLayout={(e) => { top.current = e.nativeEvent.layout.y; }} style={{ gap: 28, paddingTop: 24 }}>
          <View style={{ gap: 6 }}><Text variant="headline" accessibilityRole="header">{shut ? s.gate?.title ?? s.title : s.title}</Text>{shut ? <Text variant="bodyLg" color="inkMuted">{[s.gate?.body, s.gate?.who].filter(Boolean).join(' ')}</Text> : s.note ? <Text variant="body" color="inkMuted">{s.note}</Text> : null}</View>
          {shut ? null : fieldsFor(s, answers, ctx).map((f) => <View key={f.id} onLayout={(e) => { spots.current[f.id] = top.current + e.nativeEvent.layout.y; }}><FieldView f={f} value={answers[f.id]} from={sourceOf(known, f.id, answers[f.id])}
            last={!s.sensitive && answered(before[f.id]) && JSON.stringify(before[f.id]) !== JSON.stringify(answers[f.id]) ? say(f, before[f.id]) : undefined} onLast={() => setAnswers((a) => ({ ...a, [f.id]: before[f.id] }))} bilingual={form.bilingual} error={tried || f.kind === 'number' ? problem(f.id) : null} onChange={(v) => { const a = { ...answers, [f.id]: v }; if (v === undefined) delete a[f.id]; setAnswers(a); void keep(a, step); }} /></View>)}
        </Animated.View>
      )}
    </Screen>
  );
}

const URGENT: Record<Danger, { title: string; body: string }> = {
  medical: { title: 'Please get help now', body: 'What you ticked can be serious. Do not wait for an appointment. Call an ambulance or go to the nearest hospital, and take someone with you.' },
  harm: { title: 'Please talk to someone now', body: 'What you are feeling matters, and you do not have to face it alone. A trained person can talk with you this minute.' },
  unsafe: { title: 'You deserve to be safe', body: 'This is not your fault. If you are in danger, call 112. If it is safer, go to a neighbour, a friend or any public place first.' },
};

/**
 * Not a dead end: the number first, then the way onward for someone who has already been seen.
 * Someone being hurt at home is not offered the contact alert: a contact may be the person hurting them.
 */
function Urgent({ kind, women, onContinue, onBack }: { kind: Danger; women: boolean; onContinue: () => void; onBack: () => void }) {
  const router = useRouter();
  return (
    <Screen>
      <AppBar onBack={onBack} />
      <View style={{ gap: 16, paddingTop: 24 }}>
        <Text variant="display" accessibilityRole="header">{URGENT[kind].title}</Text>
        <Text variant="bodyLg" color="inkMuted">{URGENT[kind].body}</Text>
        {kind === 'harm' ? <Button label="Call Tele-MANAS 14416" icon={Phone} onPress={() => void openExternal('tel:14416')} /> : null}
        <Button label="Call 112" icon={Phone} variant="danger" onPress={() => void openExternal('tel:112')} />
        {kind === 'unsafe' && women ? <Button label="Call the women's helpline, 181" icon={Phone} variant="outlined" onPress={() => void openExternal('tel:181')} /> : null}
        {kind === 'unsafe' ? null : <Button label="Alert my emergency contacts" variant="outlined" onPress={() => router.push('/sos')} />}
        <Button label="I am safe, or already have help" variant="text" onPress={onContinue} />
      </View>
    </Screen>
  );
}
