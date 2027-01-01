import { openExternal } from '@/lib/openExternal';
import { useEffect, useRef, useState } from 'react';
import { BackHandler, Pressable, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Animated, { Easing, FadeIn, FadeInDown, FadeInLeft, FadeInRight, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { useQueryClient } from '@tanstack/react-query';
import { Screen, AppBar } from '@/ui/Screen';
import { Page } from '@/ui/Page';
import { Text } from '@/ui/Text';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Surface';
import { EmptyState, ProgressBar } from '@/ui/Feedback';
import { Note } from '@/ui/Rows';
import { FileText, Heart, Lock, Phone, X } from '@/ui/icons';
import { IconButton } from '@/ui/IconButton';
import { useTheme } from '@/theme/ThemeProvider';
import { useSnackbar } from '@/ui/Snackbar';
import { useConsentGate } from '@/features/consent/ConsentGate';
import { useSosContacts } from '@/features/queries';
import { SKIPPED, itemText, nextOf, optionsOf, specOf, toolById, toolFits, type Care, type Tool } from '@/data/tools';
import { meApi } from '@/services/endpoints';
import { apiError } from '@/services/http';
import { readJSON, removeKey, writeJSON } from '@/lib/storage';
import { openComposer } from '@/lib/sos';
import { usePrivateScreen } from '@/lib/privacy';
import { useApp } from '@/store/app';
import { CheckPicture } from '@/features/checks/CheckList';
import { useWho } from '@/lib/who';
import { confirm, tap } from '@/lib/haptics';
import { useTr } from '@/lib/i18n';

/**
 * Runs any self-check in src/data/tools.ts.
 *   FR-051  says first that this is not a diagnosis
 *   FR-042  saves as you go; leave and resume
 *   FR-052  a risk answer opens help at once, before any score
 *   FR-055  the result is a range and a next step, never a label
 */
type Phase = 'intro' | 'quiz' | 'safety' | 'result';

export default function Screening() {
  const { tool: id } = useLocalSearchParams<{ tool: string }>();
  const router = useRouter();
  const tool = toolById(id);
  const who = useWho();
  if (!tool || !toolFits(tool, who)) return <Page title="Self-check"><EmptyState icon={FileText} title="This check is not here" action="See all checks" onAction={() => router.replace('/checks')} /></Page>;
  return <Runner key={tool.id} tool={tool} />;
}

function Runner({ tool }: { tool: Tool }) {
  usePrivateScreen();
  const router = useRouter();
  const { c, dark } = useTheme();
  const qc = useQueryClient();
  const snack = useSnackbar();
  const gate = useConsentGate('assessment');
  const contacts = useSosContacts();
  const kn = useApp((s) => s.prefs.language) === 'kn';
  const who = useWho();
  const draftKey = `amruni_screening_${tool.id}`;

  const [phase, setPhase] = useState<Phase>('intro');
  const [answers, setAnswers] = useState<number[]>([]);
  const [i, setI] = useState(0);
  const [back, setBack] = useState(false);
  const [resume, setResume] = useState<number[] | null>(null);
  const [saved, setSaved] = useState<'no' | 'saving' | 'yes'>('no');
  const lock = useRef(false);

  const total = tool.items.length;
  const ground = dark ? c.bg : '#F8F3F8';
  useEffect(() => { void readJSON<number[] | null>(draftKey, null).then((d) => { if (d?.length && d.length < total) setResume(d); }); }, [draftKey, total]);

  const begin = async (from?: number[]) => {
    if (!(await gate.ensure())) return;
    setAnswers(from ?? []); setI(from?.length ?? 0); setBack(false); lock.current = false; setPhase('quiz');
  };
  const save = async (a: number[]) => {
    setSaved('saving');
    const r = tool.result(a);
    try { await meApi.saveScreening({ tool: tool.id, score: r.score, answers: a, summary: r.summary }); await removeKey(draftKey); await qc.invalidateQueries({ queryKey: ['screenings'] }); setSaved('yes'); }
    catch (e) { setSaved('no'); snack.show(apiError(e, 'We could not save this result, but you can still read it.')); }
  };
  const go = (n: number) => { lock.current = false; setBack(false); setI(n); setPhase('quiz'); };
  const answer = (value: number) => {
    if (lock.current) return;
    lock.current = true; tap();
    const a = [...answers.slice(0, i), value];
    const n = nextOf(tool, i, a);
    while (a.length < Math.min(n, total)) a.push(SKIPPED);
    setAnswers(a);
    const done = n >= total;
    if (done) void save(a); else void writeJSON(draftKey, a);
    // A risk answer goes straight to help, even mid-way. C-SSRS runs its few questions first unless there is intent.
    const danger = tool.risk?.(i, value) && (tool.id !== 'cssrs' || i >= 3);
    const late = done && a.some((v, k) => v !== SKIPPED && tool.risk?.(k, v));
    setTimeout(() => { if (danger || late) setPhase('safety'); else if (done) setPhase('result'); else go(n); }, 180);
  };
  const stepBack = () => { let p = i - 1; while (p > 0 && answers[p] === SKIPPED) p -= 1; if (p < 0) return false; lock.current = false; setBack(true); setI(p); return true; };

  const backRef = useRef<() => boolean>(() => false);
  useEffect(() => { backRef.current = () => phase === 'quiz' && stepBack(); });
  useEffect(() => { const h = BackHandler.addEventListener('hardwareBackPress', () => backRef.current()); return () => h.remove(); }, []);

  if (phase === 'safety') {
    const n = answers.length;
    return <Safety ground={ground} more={n < total} onContinue={() => (n < total ? go(n) : setPhase('result'))} contacts={contacts.data ?? []} onCounsellor={() => router.replace('/samadhana')} />;
  }

  if (phase === 'result') {
    const r = tool.result(answers);
    return (
      <Screen bg={ground} footer={<NextStep care={r.care} tool={tool} />}>
        <AppBar onBack={() => router.back()} />
        <Animated.View entering={FadeInDown.duration(420)} style={{ gap: 16, paddingTop: 8 }}>
          <Text variant="headline" accessibilityRole="header">{r.headline}</Text>
          <Text variant="bodyLg" color="inkMuted">{r.body}</Text>
          {r.lines ? (
            <Card padded={16}><View style={{ gap: 14 }}>{r.lines.map((l) => (
              <View key={l.label} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'baseline' }}><Text variant="body" weight="semi" style={{ flexGrow: 1 }}>{l.label}</Text><Text variant="body">{l.value}</Text>{l.note ? <Text variant="bodySm" color="inkMuted">{l.note}</Text> : null}</View>
            ))}</View></Card>
          ) : r.hideScore ? null : <Text variant="body">{`${tool.short} score: ${r.score}`}</Text>}
          <Note tone="warning">{tool.id === 'menopause' ? 'This is a list to take to a doctor, not a test.' : 'This is a screening, not a diagnosis. Only a qualified person can tell you what is going on.'}</Note>
          {r.care !== 'self' ? <Button label="Call Tele-MANAS 14416" icon={Phone} variant="outlined" size="md" onPress={() => void openExternal('tel:14416')} /> : null}
          <Text variant="bodySm" color="inkMuted">{saved === 'yes' ? 'Saved to your record. It never appears on Home or in notifications.' : saved === 'saving' ? 'Saving…' : 'Not saved yet.'}</Text>
          {saved === 'no' ? <Button label="Try saving again" variant="tonal" size="sm" onPress={() => void save(answers)} /> : null}
        </Animated.View>
      </Screen>
    );
  }

  const urgent = tool.id === 'cssrs';
  const help = <Button label="Need help now? Call 14416, free" icon={Phone} variant={urgent ? 'tonal' : 'text'} onPress={() => void openExternal('tel:14416')} />;
  if (phase === 'intro') return (
    <Page title={tool.label} bg={ground} intro={tool.intro} footer={(
      <View style={{ gap: 8 }}>
        <Button label={resume ? `Carry on from question ${resume.length + 1}` : 'Begin'} onPress={() => void begin(resume ?? undefined)} />
        {resume ? <Button label="Start again" variant="outlined" size="md" onPress={() => void begin()} /> : null}
      </View>
    )}>
      {/* On the questions about ending your life, help comes first and nothing may push it off the screen. */}
      {urgent ? help : null}
      <Text variant="body" color="inkMuted">{`${total} questions, about ${tool.minutes} ${tool.minutes === 1 ? 'minute' : 'minutes'}. Stop any time and pick up later.`}</Text>
      <Note icon={Lock}>{tool.group === 'doctor' ? 'This helps your doctor. It does not give you a result by itself. Only you, and a clinician you choose, can see your answers.' : 'This is a screening, not a diagnosis. It helps you see whether talking to someone might be worth it. Only you, and a clinician you choose, can see your answers.'}</Note>
      {urgent ? null : help}
      <CheckPicture id={tool.id} />
      {tool.rights ? <Text variant="bodySm" color="inkMuted">{tool.rights}</Text> : null}
      {gate.sheet}
    </Page>
  );

  const item = tool.items[i];
  const move = (back ? FadeInLeft : FadeInRight).duration(260).easing(Easing.bezier(0.16, 1, 0.3, 1));
  return (
    <Screen bg={ground}>
      <AppBar onBack={() => { if (!stepBack()) setPhase('intro'); }} right={<IconButton icon={X} label="Pause and leave" onPress={() => router.back()} />} />
      <View accessibilityRole="progressbar" accessibilityLabel={`Question ${i + 1} of ${total}`} style={{ flexDirection: 'row', marginTop: 4 }}><ProgressBar value={(i + 1) / total} /></View>
      <Animated.View key={i} entering={move} style={{ paddingTop: 28, paddingBottom: 24 }}>
        <Text variant="body" color="inkMuted">{item.lead ?? tool.recall}</Text>
        <Text variant="headline" accessibilityRole="header" style={{ marginTop: 8 }}>{kn && item.kn ? item.kn : itemText(item, who.cycles)}</Text>
        {item.kn ? <Text variant="bodyLg" color="inkMuted" style={{ marginTop: 8 }}>{kn ? item.text : item.kn}</Text> : null}
        <View accessibilityRole="radiogroup" style={{ gap: 10, marginTop: 24 }}>
          {optionsOf(tool, i).map((o) => {
            const on = answers[i] === o.value;
            return (
              <Pressable key={o.label} accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={() => answer(o.value)}
                style={({ pressed }) => ({ minHeight: 56, borderRadius: 16, borderWidth: 1.5, borderColor: on ? c.mauve : c.borderStrong, backgroundColor: on || pressed ? c.mauveSoft : c.surface, paddingHorizontal: 18, paddingVertical: 12, justifyContent: 'center' })}>
                <Text variant="bodyLg" weight="semi">{o.label}</Text>
              </Pressable>
            );
          })}
        </View>
      </Animated.View>
    </Screen>
  );
}

/** The three levels: look after yourself, talk to a counsellor, see a doctor. */
function NextStep({ care, tool }: { care: Care; tool: Tool }) {
  const router = useRouter();
  const doctor = () => router.replace({ pathname: '/(app)/(tabs)/consult', params: { spec: specOf(tool) } });
  const counsellor = () => router.replace('/samadhana');
  if (care === 'self') return <Button label="Done" onPress={() => router.back()} />;
  return (
    <View style={{ gap: 8 }}>
      <Button label={care === 'doctor' ? 'Find a doctor' : 'Talk to a counsellor, free'} onPress={care === 'doctor' ? doctor : counsellor} />
      <Button label={care === 'doctor' ? 'Talk to a counsellor first' : 'Not now'} variant="outlined" size="md" onPress={care === 'doctor' ? counsellor : () => router.back()} />
    </View>
  );
}

/** FR-052: a calm, unhurried safety pathway, with a human one tap away. */
function Safety({ ground, onContinue, more, contacts, onCounsellor }: { ground: string; onContinue: () => void; more: boolean; contacts: { name: string; phone: string }[]; onCounsellor: () => void }) {
  const tr = useTr();
  const { c } = useTheme();
  const breathe = useSharedValue(0);
  const still = useReducedMotion();
  useEffect(() => { if (!still) breathe.value = withRepeat(withTiming(1, { duration: 3000, easing: Easing.inOut(Easing.quad) }), -1, true); confirm(); }, [breathe, still]);
  const ring = useAnimatedStyle(() => ({ transform: [{ scale: 0.86 + breathe.value * 0.14 }], opacity: 0.55 + breathe.value * 0.45 }));
  const first = contacts[0];
  const messagePerson = async () => {
    if (!first) return;
    await openComposer(contacts.map((x) => x.phone), 'I am not doing so well today and would like to talk. Could you call me when you can?').catch(() => undefined);
  };
  return (
    <Screen bg={ground}>
      <Animated.View entering={FadeIn.duration(700)} style={{ alignItems: 'center', paddingTop: 40, gap: 12 }}>
        <View style={{ width: 120, height: 120, alignItems: 'center', justifyContent: 'center' }}>
          <Animated.View style={[{ position: 'absolute', width: 120, height: 120, borderRadius: 60, backgroundColor: c.mauveSoft }, ring]} />
          <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center' }}><Heart size={28} color={c.mauve} /></View>
        </View>
        <Text variant="headline" align="center">Thank you for telling us.</Text>
        <Text variant="bodyLg" color="inkMuted" align="center" style={{ maxWidth: 300 }}>What you're feeling matters, and you don't have to carry it alone. Talking to someone today can help.</Text>
        <View style={{ alignSelf: 'stretch', gap: 10, marginTop: 14 }}>
          <Button label="Call Tele-MANAS 14416" icon={Phone} bg={c.mauve} fg={c.onTone} onPress={() => openExternal('tel:14416')} />
          <Button label="Talk to an Amruni counsellor" variant="outlined" onPress={onCounsellor} />
          {first ? <Button label={tr('Message {who}', { who: first.name.split(' ')[0] })} variant="outlined" onPress={messagePerson} /> : null}
        </View>
        <Card padded={14} style={{ alignSelf: 'stretch' }}>
          <Text variant="body">If you might act on these thoughts right now, call 112 or go to the nearest hospital emergency.</Text>
          <View style={{ marginTop: 10 }}><Button label="Call 112" icon={Phone} variant="dangerSoft" size="md" onPress={() => void openExternal('tel:112')} /></View>
        </Card>
        <Button label={more ? 'Carry on with the questions' : 'See my result'} variant="text" onPress={onContinue} />
      </Animated.View>
    </Screen>
  );
}
