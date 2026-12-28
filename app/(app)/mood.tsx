import { useCallback, useEffect, useMemo, useState } from 'react';
import { BackHandler, Pressable, ScrollView, StyleSheet, TextInput, View, useWindowDimensions } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Canvas, Rect, RadialGradient, vec } from '@shopify/react-native-skia';
import Animated, { Easing, FadeInRight, useAnimatedReaction, useAnimatedStyle, useDerivedValue, useSharedValue, withTiming } from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { scheduleOnRN } from 'react-native-worklets';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Bloom } from '@/ui/bloom/Bloom';
import { fieldOf, labelOf } from '@/ui/bloom/bloomMath';
import { Text } from '@/ui/Text';
import { ChevronLeft, Plus, X } from '@/ui/icons';
import { useSnackbar } from '@/ui/Snackbar';
import { moodApi } from '@/services/endpoints';
import { apiError } from '@/services/http';
import { useApp } from '@/store/app';
import { cleanCustom, CUSTOM_MAX, orderedFactorGroups, orderedWords } from '@/features/mood/vocabulary';
import { newestFirst, useMoodHandoff } from '@/features/mood/handoff';
import { useMoods } from '@/features/queries';
import { fmt, today } from '@/lib/dates';
import { usePrivateScreen } from '@/lib/privacy';
import { useWho } from '@/lib/who';
import { confirm, tap } from '@/lib/haptics';
import { fam } from '@/theme/type';

/**
 * State of Mind, from the reference recording. One surface, three steps:
 *   1 feel      drag a continuous slider; the whole field answers (bloom,
 *               background, ink, button) and a haptic ticks each time the
 *               named state under her thumb changes
 *   2 words     as many as are true; the first she reaches for leads
 *   3 reasons   what's behind it, skippable
 * `moment` can be logged as often as she likes; `day` once per date.
 */
const EXPO = Easing.bezier(0.16, 1, 0.3, 1);
const THUMB = 44;

const clamp = (x: number, lo: number, hi: number) => { 'worklet'; return Math.min(hi, Math.max(lo, x)); };

export default function MoodPicker() {
  usePrivateScreen();
  const who = useWho();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width: W, height: H } = useWindowDimensions();
  const snack = useSnackbar();
  const qc = useQueryClient();
  const { scope: scopeParam, from } = useLocalSearchParams<{ scope?: string; from?: string }>();
  const scope = scopeParam === 'day' ? 'day' : 'moment';
  const journal = from === 'journal';
  // Coming back to a day already summed up, or to the mood on a journal page, starts from that answer.
  const logged = useMoods(2).data?.filter((m) => m.date === today()).sort(newestFirst).find((m) => m.scope === 'day');
  const [start] = useState(() => (journal ? useMoodHandoff.getState().start : scope === 'day' ? logged ?? null : null));
  const v0 = start ? start.intensity ?? start.valence : 0;
  const pregnancy = useApp((s) => s.settings.pregnancyMode);
  const vocab = useQuery({ queryKey: ['mood-vocab'], queryFn: moodApi.vocabulary, staleTime: 5 * 60_000 });

  const [when] = useState(() => (journal ? useMoodHandoff.getState().when : null));
  const [step, setStep] = useState(0);
  const [band, setBand] = useState(Math.round(v0));
  const [finalValue, setFinalValue] = useState(v0);
  const [picked, setPicked] = useState<string[]>(start?.words ?? []);
  const [factors, setFactors] = useState<string[]>(start?.factors ?? []);
  const [minted, setMinted] = useState<string[]>(start?.factors ?? []);
  const [writing, setWriting] = useState<'word' | 'factor' | null>(null);
  const [draft, setDraft] = useState('');
  const [saving, setSaving] = useState(false);

  // The slider's value lives on the UI thread. `colorVal` is the same value
  // eased a little, so background, ink and button move with the flower and never snap.
  const val = useSharedValue(v0);
  const colorVal = useSharedValue(v0);
  const trackW = useSharedValue(W - 48);
  // The light sits behind the flower, wherever the layout has put it.
  const glowY = useSharedValue(H * 0.48);
  const glow = useDerivedValue(() => vec(W / 2, glowY.value));

  useAnimatedReaction(() => val.value, (v) => { colorVal.value = withTiming(v, { duration: 240, easing: Easing.out(Easing.quad) }); });
  useAnimatedReaction(() => Math.round(val.value), (cur, prev) => {
    if (prev !== null && cur !== prev) scheduleOnRN(onBand, cur);
  });
  function onBand(b: number) { setBand(b); setPicked([]); tap(); }

  const goBack = useCallback(() => { if (step > 0) { setStep(step - 1); return true; } return false; }, [step]);
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', goBack);
    return () => sub.remove();
  }, [goBack]);

  /* ───────── field colours, animated ───────── */
  const field = useAnimatedStyle(() => ({ backgroundColor: fieldOf(colorVal.value).base }));
  const ink = useAnimatedStyle(() => ({ color: fieldOf(colorVal.value).ink }));
  const cta = useAnimatedStyle(() => ({ backgroundColor: fieldOf(colorVal.value).btn }));
  const track = useAnimatedStyle(() => ({ backgroundColor: 'rgba(255,255,255,0.42)' }));
  const circ = useAnimatedStyle(() => ({ backgroundColor: 'rgba(255,255,255,0.55)' }));

  /* ───────── slider ───────── */
  const setFromX = (x: number) => {
    'worklet';
    const usable = Math.max(1, trackW.value - THUMB);
    val.value = -3 + clamp((x - THUMB / 2) / usable, 0, 1) * 6;
  };
  const pan = Gesture.Pan().minDistance(0).onBegin((e) => setFromX(e.x)).onUpdate((e) => setFromX(e.x)).onEnd((e) => setFromX(e.x));
  const thumb = useAnimatedStyle(() => ({ transform: [{ translateX: ((val.value + 3) / 6) * Math.max(1, trackW.value - THUMB) }] }));
  const notchBase = useAnimatedStyle(() => ({ opacity: 0.35 }));
  const nudge = (d: number) => { const v = clamp(Math.round(val.value) + d, -3, 3); val.value = withTiming(v, { duration: 260, easing: EXPO }); };

  const words = useMemo(
    () => [...orderedWords(band, { pregnancy, usage: vocab.data?.words }), ...picked.filter((p) => !orderedWords(band, { pregnancy, usage: vocab.data?.words }).includes(p))],
    [band, pregnancy, vocab.data, picked],
  );
  const groups = useMemo(() => orderedFactorGroups({ pregnancy, cycles: who.cycles, usage: vocab.data?.factors, extra: minted }), [pregnancy, who.cycles, vocab.data, minted]);

  const fv = fieldOf(finalValue);
  const label = labelOf(step === 0 ? band : finalValue);
  const pickedLabel = picked.length === 0 ? label : picked.length <= 2 ? picked.join(' · ') : `${picked[0]} · ${picked[1]} +${picked.length - 2}`;
  const bloomSize = Math.round(Math.max(96, Math.min(250, W * 0.6, H * 0.29)));

  const next = () => {
    if (step === 0) { setFinalValue(Math.round(val.value * 4) / 4); setBand(Math.round(val.value)); setStep(1); return; }
    if (step === 1) { setStep(2); return; }
    void save();
  };

  const save = async () => {
    setSaving(true);
    try {
      const made = await moodApi.create({
        // A mood changed on last week's page still belongs to last week.
        date: when?.date ?? today(), loggedAt: when?.loggedAt ?? new Date().toISOString(), scope, source: journal ? 'journal' : 'checkin',
        valence: Math.round(finalValue), intensity: finalValue, words: picked, factors,
      });
      if (journal) {
        useMoodHandoff.getState().set({ start: null, done: made, when: null });
      }
      confirm();
      await Promise.all([qc.invalidateQueries({ queryKey: ['moods'] }), qc.invalidateQueries({ queryKey: ['mood-vocab'] })]);
      if (!journal) snack.show(scope === 'day' ? "Today's mood is saved." : 'Saved to your mood log.');
      router.back();
    } catch (e) {
      snack.show(apiError(e, 'We could not save that. Please try again.'));
      setSaving(false);
    }
  };

  const toggleWord = (w: string) => { tap(); setPicked((p) => (p.includes(w) ? p.filter((x) => x !== w) : [...p, w])); };
  const toggleFactor = (f: string) => { tap(); setFactors((p) => (p.includes(f) ? p.filter((x) => x !== f) : [...p, f])); };
  const commit = () => {
    const v = cleanCustom(draft);
    if (v) {
      confirm();
      if (writing === 'word') setPicked((p) => (p.includes(v) ? p : [...p, v]));
      else { setMinted((m) => (m.includes(v) ? m : [...m, v])); setFactors((f) => (f.includes(v) ? f : [...f, v])); }
    }
    setWriting(null); setDraft('');
  };

  const headline = when ? 'Choose how you were feeling' : scope === 'day' ? 'Taking today as a whole, how did it feel?' : "Choose how you're feeling right now";
  const title = when ? fmt(when.date, { weekday: 'long', day: 'numeric', month: 'long' }) : scope === 'day' ? 'How today felt' : 'Right now';
  const ctaLabel = step === 2 ? (saving ? 'Saving…' : 'Done') : 'Next';
  const ctaOff = (step === 1 && picked.length === 0) || saving;

  const chips = { fv, writing, draft, setDraft, commit, open: (w: 'word' | 'factor') => { tap(); setDraft(''); setWriting(w); } };

  return (
    <Animated.View style={[StyleSheet.absoluteFill, field]} accessibilityViewIsModal>
      <StatusBar style="dark" />
      <Canvas style={StyleSheet.absoluteFill} pointerEvents="none">
        <Rect x={0} y={0} width={W} height={H}>
          <RadialGradient c={glow} r={Math.max(W, 420) * 1.15} colors={['rgba(255,255,255,0.72)', 'rgba(255,255,255,0.6)', 'rgba(255,255,255,0.3)', 'rgba(255,255,255,0)']} positions={[0, 0.3, 0.55, 1]} />
        </Rect>
      </Canvas>

      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: insets.top + 8, paddingHorizontal: 12, height: insets.top + 60 }}>
        {step > 0 ? (
          <Animated.View style={[styles.circle, circ]}>
            <Pressable accessibilityRole="button" accessibilityLabel="Back a step" onPress={() => setStep(step - 1)} style={styles.circleHit}><ChevronLeft size={20} color={fv.ink} strokeWidth={2.2} /></Pressable>
          </Animated.View>
        ) : <View style={styles.circle} />}
        <Animated.Text style={[{ fontFamily: fam.sansBold, fontSize: 16 }, ink]}>{title}</Animated.Text>
        <Animated.View style={[styles.circle, circ]}>
          <Pressable accessibilityRole="button" accessibilityLabel="Close without logging" onPress={() => router.back()} style={styles.circleHit}><X size={18} color={fv.ink} strokeWidth={2.2} /></Pressable>
        </Animated.View>
      </View>

      {step === 0 ? (
        <Animated.View key="feel" entering={FadeInRight.duration(340).easing(EXPO)} style={{ flex: 1 }}>
          <Animated.Text style={[{ fontFamily: fam.sansBold, fontSize: 27, lineHeight: 34, letterSpacing: -0.5, textAlign: 'center', marginHorizontal: 32, marginTop: 20 }, ink]}>{headline}</Animated.Text>
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }} onLayout={(e) => { const { y, height } = e.nativeEvent.layout; glowY.value = insets.top + 60 + y + height / 2; }}>
            <Bloom value={band} source={val} size={bloomSize} live />
          </View>
          <Animated.Text accessibilityElementsHidden style={[{ fontFamily: fam.sansBold, fontSize: 27, letterSpacing: -0.5, textAlign: 'center' }, ink]}>{label}</Animated.Text>

          <View style={{ marginHorizontal: 24, marginTop: 22 }}>
            <GestureDetector gesture={pan}>
              <Animated.View
                accessible
                accessibilityRole="adjustable"
                accessibilityLabel="How you're feeling"
                accessibilityValue={{ text: label }}
                accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
                onAccessibilityAction={(e) => nudge(e.nativeEvent.actionName === 'increment' ? 1 : -1)}
                onLayout={(e) => { trackW.value = e.nativeEvent.layout.width; }}
                style={[styles.track, track]}
              >
                <View pointerEvents="none" style={{ position: 'absolute', left: THUMB / 2, right: THUMB / 2, top: 0, bottom: 0 }}>
                {[-3, -2, -1, 0, 1, 2, 3].map((n) => (
                  <Animated.View key={n} pointerEvents="none" style={[{ position: 'absolute', top: 22.5, left: `${(100 * (n + 3)) / 6}%`, marginLeft: -1.5, width: 3, height: 3, borderRadius: 1.5, backgroundColor: fieldOf(band).ink }, notchBase]} />
                ))}
                </View>
                <Animated.View pointerEvents="none" style={[styles.thumb, thumb]} />
              </Animated.View>
            </GestureDetector>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 10, paddingHorizontal: 8 }} accessibilityElementsHidden>
              <Animated.Text style={[styles.end, ink]}>Very unpleasant</Animated.Text>
              <Animated.Text style={[styles.end, ink]}>Very pleasant</Animated.Text>
            </View>
          </View>
        </Animated.View>
      ) : (
        <Animated.View key={`s${step}`} entering={FadeInRight.duration(340).easing(EXPO)} style={{ flex: 1 }}>
          <ScrollView contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 16 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            <View style={{ alignItems: 'center', marginTop: 8, marginBottom: 18 }}>
              <Bloom value={finalValue} size={Math.min(step === 1 ? 112 : 92, bloomSize)} />
              <Text variant="title" align="center" style={{ color: fv.ink, marginTop: 6, fontSize: 20 }}>{step === 1 ? label : pickedLabel}</Text>
            </View>
            {step === 1 ? (
              <>
                <Text variant="title" style={{ color: fv.ink, fontSize: 19 }}>Which words fit it best?</Text>
                <Text variant="labelSm" weight="semi" style={{ color: fv.ink, opacity: 0.7, marginTop: 4, marginBottom: 14 }}>
                  {picked.length > 1 ? `${picked.length} chosen. ${picked[0]} leads.` : 'Pick as many as are true.'}
                </Text>
                <Chips {...chips} items={words} on={picked} onToggle={toggleWord} add="word" />
              </>
            ) : (
              <>
                <Text variant="title" style={{ color: fv.ink, fontSize: 19, marginBottom: 14 }}>What's behind it?</Text>
                <View style={{ gap: 18 }}>
                  {groups.map((g) => (
                    <View key={g.label}>
                      <Text variant="overline" style={{ color: fv.ink, opacity: 0.6, marginBottom: 8 }}>{g.label}</Text>
                      <Chips {...chips} items={g.items} on={factors} onToggle={toggleFactor} add={g.label === 'Yours' ? 'factor' : undefined} />
                    </View>
                  ))}
                  {!groups.some((g) => g.label === 'Yours') ? <Chips {...chips} items={[]} on={[]} onToggle={() => undefined} add="factor" /> : null}
                </View>
                <Text variant="bodySm" align="center" style={{ color: fv.ink, opacity: 0.62, marginTop: 16 }}>Skip this if nothing stands out.</Text>
                {Math.round(finalValue) <= -2 ? (
                  <Pressable accessibilityRole="link" onPress={() => { router.back(); router.navigate('/(app)/(tabs)/help'); }} style={{ marginTop: 14, minHeight: 48, justifyContent: 'center' }}>
                    <Text variant="bodySm" align="center" style={{ color: fv.ink }}>You don't have to sit with it alone. <Text variant="bodySm" weight="bold" style={{ color: fv.ink, textDecorationLine: 'underline' }}>Talking to someone is here whenever you want it.</Text></Text>
                  </Pressable>
                ) : null}
              </>
            )}
          </ScrollView>
        </Animated.View>
      )}

      <View style={{ paddingHorizontal: 24, paddingTop: 12, paddingBottom: Math.max(insets.bottom, 12) + 12 }}>
        <Animated.View style={[styles.cta, cta, { opacity: ctaOff ? 0.45 : 1 }]}>
          <Pressable accessibilityRole="button" accessibilityLabel={ctaLabel} accessibilityState={{ disabled: ctaOff }} disabled={ctaOff} onPress={next} android_ripple={{ color: 'rgba(255,255,255,0.25)' }} style={styles.ctaHit}>
            <Text variant="button" style={{ color: '#FFFFFF', fontSize: 18 }}>{ctaLabel}</Text>
          </Pressable>
        </Animated.View>
      </View>
    </Animated.View>
  );
}

type ChipProps = {
  items: string[]; on: string[]; onToggle: (s: string) => void; add?: 'word' | 'factor';
  fv: { ink: string; btn: string }; writing: 'word' | 'factor' | null; draft: string; setDraft: (s: string) => void; commit: () => void; open: (w: 'word' | 'factor') => void;
};
/** Its own component, outside the screen, so typing a word of her own never remounts the field. */
function Chips({ items, on, onToggle, add, fv, writing, draft, setDraft, commit, open }: ChipProps) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {items.map((it) => {
        const sel = on.includes(it);
        return (
          <Pressable
            key={it}
            accessibilityRole="button"
            accessibilityState={{ selected: sel }}
            onPress={() => onToggle(it)}
            style={{ width: '48.6%', minHeight: 44, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: sel ? fv.btn : 'rgba(255,255,255,0.5)' }}
          >
            <Text variant="body" weight={sel ? 'bold' : 'medium'} align="center" style={{ color: sel ? '#FFFFFF' : fv.ink, fontSize: 14.5, lineHeight: 19 }}>{it}</Text>
          </Pressable>
        );
      })}
      {add ? (
        writing === add ? (
          <View style={{ width: '48.6%', minHeight: 44, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.9)', borderWidth: 1.5, borderColor: fv.ink, justifyContent: 'center', paddingHorizontal: 14 }}>
            <TextInput
              autoFocus
              value={draft}
              onChangeText={setDraft}
              maxLength={CUSTOM_MAX}
              placeholder={add === 'word' ? 'In your own words' : 'Something else'}
              placeholderTextColor={fv.ink + '73'}
              accessibilityLabel={add === 'word' ? 'In your own words' : 'Something else'}
              returnKeyType="done"
              onSubmitEditing={commit}
              onBlur={commit}
              style={{ fontFamily: fam.sansMedium, fontSize: 16, color: fv.ink, padding: 0, textAlign: 'center' }}
            />
          </View>
        ) : (
          <Pressable accessibilityRole="button" onPress={() => open(add)} style={{ width: '48.6%', minHeight: 44, borderRadius: 999, borderWidth: 1.5, borderStyle: 'dashed', borderColor: fv.ink, opacity: 0.65, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 6 }}>
            <Plus size={14} color={fv.ink} />
            <Text variant="body" weight="medium" style={{ color: fv.ink, fontSize: 14.5 }}>{add === 'word' ? 'Another word' : 'Add one'}</Text>
          </Pressable>
        )
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  circle: { width: 44, height: 44, borderRadius: 22 },
  circleHit: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  track: { height: 48, borderRadius: 24, justifyContent: 'center' },
  thumb: { position: 'absolute', top: 2, left: 0, width: THUMB, height: THUMB, borderRadius: THUMB / 2, backgroundColor: '#FFFFFF', elevation: 3, shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 6, shadowOffset: { width: 0, height: 2 } },
  end: { fontFamily: fam.sansSemi, fontSize: 11.5, letterSpacing: 0.6, textTransform: 'uppercase', opacity: 0.65 },
  cta: { alignSelf: 'center', width: '82%', minHeight: 56, borderRadius: 999, overflow: 'hidden', elevation: 3 },
  ctaHit: { minHeight: 56, alignItems: 'center', justifyContent: 'center' },
});

