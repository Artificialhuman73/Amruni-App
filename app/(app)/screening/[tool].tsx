import { useEffect, useState } from 'react';
import { Linking, Pressable, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Animated, { Easing, FadeIn, FadeInRight, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { useQueryClient } from '@tanstack/react-query';
import { Screen, AppBar } from '@/ui/Screen';
import { Text } from '@/ui/Text';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Surface';
import { Heart, Phone, ShieldCheck, X } from '@/ui/icons';
import { IconButton } from '@/ui/IconButton';
import { useTheme } from '@/theme/ThemeProvider';
import { useSnackbar } from '@/ui/Snackbar';
import { useConsentGate } from '@/features/consent/ConsentGate';
import { useSosContacts } from '@/features/queries';
import { TOOLS, bandFor, hasRiskFlag, optionsFor } from '@/data/screening';
import { meApi } from '@/services/endpoints';
import { apiError } from '@/services/http';
import { readJSON, removeKey, writeJSON } from '@/lib/storage';
import { openComposer } from '@/lib/sos';
import { usePrivateScreen } from '@/lib/privacy';
import { confirm, tap } from '@/lib/haptics';

/**
 * Mental-wellness screening (PHQ-9, GAD-7, EPDS), done the way the SRS asks:
 *   FR-051  says first that this is not a diagnosis
 *   FR-042  saves as she answers; she can leave and resume
 *   FR-052  a risk answer shows a calm safety pathway BEFORE any score,
 *           with a human one tap away (Tele-MANAS, a counsellor, her person)
 *   FR-055  the result is a score range and what it suggests, never a label
 * The screen is private: no screenshots, blank in recents.
 */
type Phase = 'intro' | 'quiz' | 'safety' | 'result';
type Tool = { id: 'phq9' | 'gad7' | 'epds'; label: string; short: string; intro: string; riskItem: number | null; questions: string[]; bands: { max: number; level: string; msg: string }[] };

export default function Screening() {
  usePrivateScreen();
  const { tool: id = 'phq9' } = useLocalSearchParams<{ tool: string }>();
  const tool = (TOOLS as Record<string, Tool>)[id] ?? TOOLS.phq9 as Tool;
  const router = useRouter();
  const { c, dark } = useTheme();
  const qc = useQueryClient();
  const snack = useSnackbar();
  const gate = useConsentGate('assessment');
  const contacts = useSosContacts();
  const draftKey = `amruni_screening_${tool.id}`;

  const [phase, setPhase] = useState<Phase>('intro');
  const [answers, setAnswers] = useState<number[]>([]);
  const [i, setI] = useState(0);
  const [resume, setResume] = useState<number[] | null>(null);
  const [saving, setSaving] = useState(false);

  const total = tool.questions.length;
  const ground = dark ? c.bg : '#F8F3F8';

  useEffect(() => { void readJSON<number[] | null>(draftKey, null).then((d) => { if (d?.length && d.length < total) setResume(d); }); }, [draftKey, total]);

  const begin = async (from?: number[]) => {
    if (!(await gate.ensure())) return;
    if (from) { setAnswers(from); setI(from.length); } else { setAnswers([]); setI(0); }
    setPhase('quiz');
  };

  const answer = async (value: number) => {
    tap();
    const next = [...answers.slice(0, i), value];
    setAnswers(next);
    if (i + 1 < total) { void writeJSON(draftKey, next); setTimeout(() => setI(i + 1), 200); return; }
    await removeKey(draftKey);
    setSaving(true);
    try { await meApi.saveScreening({ tool: tool.id, score: next.reduce((a, b) => a + b, 0), answers: next }); await qc.invalidateQueries({ queryKey: ['screenings'] }); }
    catch (e) { snack.show(apiError(e, 'We could not save this result, but you can still read it.')); }
    setSaving(false);
    setPhase(hasRiskFlag(tool, next) ? 'safety' : 'result');
  };

  const score = answers.reduce((a, b) => a + b, 0);
  const band = bandFor(tool, score) as { level: string; msg: string; cls: string };
  const opts = optionsFor(tool, Math.min(i, total - 1)) as { label: string; value: number }[];

  /* ───────────── safety ───────────── */
  if (phase === 'safety') return <Safety ground={ground} onContinue={() => setPhase('result')} contacts={contacts.data ?? []} onCounsellor={() => router.replace('/samadhana')} />;

  /* ───────────── result ───────────── */
  if (phase === 'result') {
    const elevated = band.cls !== 'minimal';
    return (
      <Screen bg={ground} footer={(
        <View style={{ gap: 10 }}>
          <Button label="Talk to a counsellor" onPress={() => router.replace('/samadhana')} />
          <Button label="Back to Help" variant="outlined" size="md" onPress={() => router.replace('/(app)/(tabs)/help')} />
        </View>
      )}>
        <AppBar title="" />
        <Animated.View entering={FadeIn.duration(400)} style={{ gap: 14, paddingTop: 4 }}>
          <Text variant="headline">Your result</Text>
          <Card padded={20} tint={c.surface}>
            <Text variant="overline" color="inkSubtle">{tool.short} score</Text>
            <Text variant="displayLg" style={{ fontSize: 52, lineHeight: 58, marginTop: 4 }}>{score}</Text>
            <Text variant="titleSm" style={{ marginTop: 6 }}>Range: {band.level}</Text>
            <Text variant="body" color="inkMuted" style={{ marginTop: 8 }}>{band.msg}</Text>
          </Card>
          <Card padded={14} tint={c.warningBg} borderColor={c.warningBorder}>
            <Text variant="bodySm" style={{ color: c.warningInk }}>This is a screening tool, not a diagnosis, and it is not a substitute for a mental health professional. Only a qualified person can tell you what is going on.</Text>
          </Card>
          {elevated ? <Button label="Call Tele-MANAS · 14416" icon={Phone} variant="outlined" onPress={() => Linking.openURL('tel:14416')} /> : null}
          <Text variant="bodySm" color="inkSubtle">Saved privately to your record. It never appears on Home or in notifications.</Text>
        </Animated.View>
      </Screen>
    );
  }

  /* ───────────── intro ───────────── */
  if (phase === 'intro') {
    return (
      <Screen bg={ground} footer={(
        <View style={{ gap: 8 }}>
          {resume ? <Button label={`Pick up where you left off (${resume.length} of ${total})`} onPress={() => begin(resume)} /> : null}
          <Button label={resume ? 'Start again' : 'Begin'} variant={resume ? 'outlined' : 'filled'} size={resume ? 'md' : 'lg'} onPress={() => begin()} />
        </View>
      )}>
        <AppBar title="" />
        <View style={{ gap: 14, paddingTop: 8 }}>
          <Text variant="headline">{tool.label}</Text>
          <Text variant="body" color="inkMuted">{total} questions · about {total > 8 ? 3 : 2} minutes</Text>
          <Card padded={16}>
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <ShieldCheck size={22} color={c.mauve} />
              <View style={{ flex: 1, gap: 6 }}>
                <Text variant="body" weight="bold">This is a screening, not a diagnosis</Text>
                <Text variant="bodySm" color="inkMuted">It cannot tell you what is wrong, and it is not a substitute for a mental health professional. It helps you see whether talking to someone might be worth it.</Text>
              </View>
            </View>
          </Card>
          <Text variant="bodySm" color="inkSubtle">Your answers are private. They are saved to your record as you go, and only you (and a counsellor you choose) can see them. You can stop any time and pick up later.</Text>
          <Text variant="bodySm" color="inkSubtle">If you are in distress right now, you can call Tele-MANAS on 14416, any hour, free.</Text>
        </View>
        {gate.sheet}
      </Screen>
    );
  }

  /* ───────────── quiz ───────────── */
  return (
    <Screen bg={ground} scroll={false} padded={false}>
      <View style={{ paddingHorizontal: 8 }}>
        <AppBar title="" onBack={() => (i > 0 ? setI(i - 1) : router.back())} right={<IconButton icon={X} label="Pause and leave" onPress={() => router.back()} />} />
        <View accessibilityRole="progressbar" accessibilityLabel={`Question ${i + 1} of ${total}`} style={{ flexDirection: 'row', gap: 4, paddingHorizontal: 12, marginTop: 4 }}>
          {Array.from({ length: total }, (_, k) => <View key={k} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: k <= i ? c.mauve : c.border }} />)}
        </View>
      </View>
      <Animated.View key={i} entering={FadeInRight.duration(340).easing(Easing.bezier(0.16, 1, 0.3, 1))} style={{ flex: 1, paddingHorizontal: 22, paddingTop: 28 }}>
        <Text variant="bodySm" color="inkMuted">{i === 0 ? tool.intro : tool.id === 'epds' ? 'In the past 7 days' : 'Over the last 2 weeks, how often have you been bothered by'}</Text>
        <Text variant="headline" style={{ marginTop: 8, fontSize: 25, lineHeight: 31 }}>{tool.questions[i]}</Text>
        <View accessibilityRole="radiogroup" style={{ gap: 10, marginTop: 24 }}>
          {opts.map((o) => {
            const on = answers[i] === o.value;
            return (
              <Pressable key={o.label} accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={() => answer(o.value)} disabled={saving}
                style={{ minHeight: 58, borderRadius: 16, borderWidth: 1.5, borderColor: on ? c.mauve : c.borderStrong, backgroundColor: on ? c.mauveSoft : c.surface, paddingHorizontal: 18, justifyContent: 'center' }}>
                <Text variant="bodyLg" weight="semi">{o.label}</Text>
              </Pressable>
            );
          })}
        </View>
        <View style={{ flex: 1 }} />
        <Text variant="bodySm" color="inkSubtle" align="center" style={{ marginBottom: 24 }}>This is a screening questionnaire, not a diagnosis. Your answers are visible only to you and a counsellor you choose.</Text>
      </Animated.View>
    </Screen>
  );
}

/** FR-052: a calm, unhurried safety pathway, with a human one tap away. */
function Safety({ ground, onContinue, contacts, onCounsellor }: { ground: string; onContinue: () => void; contacts: { name: string; phone: string }[]; onCounsellor: () => void }) {
  const { c } = useTheme();
  const breathe = useSharedValue(0);
  useEffect(() => { breathe.value = withRepeat(withTiming(1, { duration: 3000, easing: Easing.inOut(Easing.quad) }), -1, true); confirm(); }, [breathe]);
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
          <Button label="Call Tele-MANAS · 14416" icon={Phone} bg={c.mauve} fg="#FFFFFF" onPress={() => Linking.openURL('tel:14416')} />
          <Button label="Talk to an Amruni counsellor" variant="outlined" onPress={onCounsellor} />
          {first ? <Button label={`Message ${first.name.split(' ')[0]}`} variant="outlined" onPress={messagePerson} /> : null}
        </View>
        <Card padded={14} style={{ alignSelf: 'stretch' }}>
          <Text variant="bodySm">If you might act on these thoughts right now, call <Text variant="bodySm" weight="bold" onPress={() => Linking.openURL('tel:112')} accessibilityRole="link">112</Text> or go to the nearest hospital emergency.</Text>
        </Card>
        <Button label="See my result" variant="text" onPress={onContinue} />
      </Animated.View>
    </Screen>
  );
}
