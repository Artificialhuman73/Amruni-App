import { Press } from '@/ui/Press';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BackHandler, Pressable, StyleSheet, TextInput, View, useWindowDimensions } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Canvas, Rect, RadialGradient, vec } from '@shopify/react-native-skia';
import Animated, { Easing, FadeInRight, useAnimatedReaction, useAnimatedScrollHandler, useAnimatedStyle, useDerivedValue, useFrameCallback, useSharedValue, withTiming } from 'react-native-reanimated';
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
import { hasKannada, useTr } from '@/lib/i18n';
import { confirm, light, tap } from '@/lib/haptics';
import { fam } from '@/theme/type';

/**
 * State of Mind, from the reference recording. One surface, three steps:
 *   1 feel      drag a slider with no steps; the whole field answers (bloom,
 *               background, ink, button). Fine ticks run under the thumb, with
 *               a firmer one each time the name of the feeling changes
 *   2 words     as many as are true; the first she reaches for leads
 *   3 reasons   what's behind it, skippable
 * It is one flower all the way through: it glides up and keeps moving.
 * `moment` can be logged as often as she likes; `day` once per date.
 */
const EXPO = Easing.bezier(0.16, 1, 0.3, 1);
const THUMB = 44;
/** These lines are animated, so they do not pass through Text, which picks the Kannada face. */
const knFace = (s: string) => (hasKannada(s) ? { fontFamily: fam.kannadaBold, letterSpacing: 0 } : null);

const clamp = (x: number, lo: number, hi: number) => { 'worklet'; return Math.min(hi, Math.max(lo, x)); };

export default function MoodPicker() {
  usePrivateScreen();
  const who = useWho();
  const tr = useTr();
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
  // A phone on its side is short: the flower gets its own column, and stays there through all three steps.
  const side = H < 480 && W > H;
  const sideW = side ? Math.round(W * 0.38) : 0;
  const bloomSize = Math.round(Math.max(96, side ? Math.min(230, H * 0.56, sideW * 0.9) : Math.min(250, W * 0.6, H * 0.29)));
  const sideY = useSharedValue(-1);
  const sideK = useSharedValue(1);
  const smallSize = Math.min(step === 1 ? 112 : 92, bloomSize);
  // The flower's middle on the first step, measured below the top bar. Below zero until the layout is known.
  const restY = useSharedValue(-1);
  // Smaller than drawn when there is little room, as on a phone held sideways.
  const restK = useSharedValue(1);
  // 0 on the slider, 1 above the words and the reasons.
  const up = useSharedValue(0);
  const small = useSharedValue(Math.min(112, bloomSize));
  const scrolled = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => { scrolled.value = e.contentOffset.y; });
  const flowerY = useDerivedValue(() => restY.value + (8 + small.value / 2 - scrolled.value - restY.value) * up.value);
  const flower = useAnimatedStyle(() => (side ? {
    opacity: sideY.value < 0 ? 0 : 1,
    transform: [{ translateY: sideY.value - bloomSize / 2 }, { scale: sideK.value }],
  } : {
    opacity: restY.value < 0 && up.value < 1 ? 0 : 1,
    transform: [{ translateY: flowerY.value - bloomSize / 2 }, { scale: restK.value + (small.value / bloomSize - restK.value) * up.value }],
  }));
  // The light sits behind the flower, wherever that is.
  const barH = insets.top + 60;
  const glow = useDerivedValue(() => vec(side ? insets.left + sideW / 2 : W / 2, barH + (side ? Math.max(0, sideY.value) : restY.value < 0 ? H * 0.4 : flowerY.value)));
  useEffect(() => {
    scrolled.value = 0;
    up.value = withTiming(step > 0 ? 1 : 0, { duration: 520, easing: EXPO });
    if (step > 0) small.value = withTiming(smallSize, { duration: 420, easing: EXPO });
  }, [step, smallSize, up, small, scrolled]);

  // Followed once a frame. A new timing on every change never got past its first frame, so the colours waited for the thumb to stop.
  useFrameCallback((f) => {
    const d = val.value - colorVal.value;
    if (d !== 0) colorVal.value = Math.abs(d) < 0.004 ? val.value : colorVal.value + d * (1 - Math.exp(-(f.timeSincePreviousFrame ?? 16) / 90));
  });
  useAnimatedReaction(() => Math.round(val.value), (cur, prev) => {
    if (prev !== null && cur !== prev) scheduleOnRN(onBand, cur);
  });
  function onBand(b: number) { setBand(b); setPicked([]); lastTick.current = Date.now(); light(); }
  // The grain under the thumb. A fast drag would run the ticks together into a buzz, so they keep a distance.
  const lastTick = useRef(0);
  function onGrain() { const now = Date.now(); if (now - lastTick.current < 40) return; lastTick.current = now; tap(); }
  useAnimatedReaction(() => Math.round(val.value * 10), (cur, prev) => {
    if (prev !== null && cur !== prev) scheduleOnRN(onGrain);
  });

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
  const nudge = (d: number) => { const v = clamp(Math.round(val.value) + d, -3, 3); val.value = withTiming(v, { duration: 260, easing: EXPO }); };

  const words = useMemo(
    () => [...orderedWords(band, { pregnancy, usage: vocab.data?.words }), ...picked.filter((p) => !orderedWords(band, { pregnancy, usage: vocab.data?.words }).includes(p))],
    [band, pregnancy, vocab.data, picked],
  );
  const groups = useMemo(() => orderedFactorGroups({ pregnancy, cycles: who.cycles, usage: vocab.data?.factors, extra: minted }), [pregnancy, who.cycles, vocab.data, minted]);

  const fv = fieldOf(finalValue);
  const label = labelOf(step === 0 ? band : finalValue);
  const pickedLabel = picked.length === 0 ? label : picked.length <= 2 ? picked.join(' · ') : `${picked[0]} · ${picked[1]} +${picked.length - 2}`;

  const next = () => {
    if (step === 0) { const v = Math.round(val.value * 100) / 100; setFinalValue(v); setBand(Math.round(v)); setStep(1); return; }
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

      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: insets.top + 8, paddingHorizontal: 12, height: barH }}>
        {step > 0 ? (
          <Animated.View style={[styles.circle, circ]}>
            <Pressable accessibilityRole="button" accessibilityLabel={tr('Back a step')} onPress={() => setStep(step - 1)} style={styles.circleHit}><ChevronLeft size={20} color={fv.ink} strokeWidth={2.2} /></Pressable>
          </Animated.View>
        ) : <View style={styles.circle} />}
        <Animated.Text style={[{ fontFamily: fam.sansBold, fontSize: 16 }, ink, knFace(tr(title))]}>{tr(title)}</Animated.Text>
        <Animated.View style={[styles.circle, circ]}>
          <Pressable accessibilityRole="button" accessibilityLabel={tr('Close without logging')} onPress={() => router.back()} style={styles.circleHit}><X size={18} color={fv.ink} strokeWidth={2.2} /></Pressable>
        </Animated.View>
      </View>

      <View style={{ flex: 1, overflow: 'hidden', paddingLeft: side ? insets.left + sideW : 0, paddingRight: side ? insets.right : 0 }} onLayout={(e) => { const h = e.nativeEvent.layout.height; sideY.value = h / 2; sideK.value = Math.min(1, h / bloomSize); }}>
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 0, left: side ? insets.left + (sideW - bloomSize) / 2 : (W - bloomSize) / 2, width: bloomSize, height: bloomSize }, flower]}>
        <Bloom value={step === 0 ? band : finalValue} source={val} size={bloomSize} live />
      </Animated.View>
      {step === 0 ? (
        <Animated.View key="feel" entering={FadeInRight.duration(340).easing(EXPO)} style={{ flex: 1, justifyContent: 'center' }}>
          <Animated.Text style={[{ fontFamily: fam.sansBold, fontSize: 27, lineHeight: 34, letterSpacing: -0.5, textAlign: 'center', marginHorizontal: side ? 24 : 32, marginTop: side ? 0 : 20 }, ink, knFace(tr(headline))]}>{tr(headline)}</Animated.Text>
          {side ? <View style={{ height: 14 }} /> : <View style={{ flex: 1 }} onLayout={(e) => { const { y, height } = e.nativeEvent.layout; restY.value = y + height / 2; restK.value = Math.min(1, Math.max(0.2, height / bloomSize)); }} />}
          <Animated.Text accessibilityElementsHidden style={[{ fontFamily: fam.sansBold, fontSize: 27, letterSpacing: -0.5, textAlign: 'center' }, ink, knFace(tr(label))]}>{tr(label)}</Animated.Text>

          <View style={{ marginHorizontal: 24, marginTop: side ? 14 : 22 }}>
            <GestureDetector gesture={pan}>
              <Animated.View
                accessible
                accessibilityRole="adjustable"
                accessibilityLabel={tr("How you're feeling")}
                accessibilityValue={{ text: tr(label) }}
                accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
                onAccessibilityAction={(e) => nudge(e.nativeEvent.actionName === 'increment' ? 1 : -1)}
                onLayout={(e) => { trackW.value = e.nativeEvent.layout.width; }}
                style={[styles.track, track]}
              >
                <Animated.View pointerEvents="none" style={[styles.thumb, thumb]} />
              </Animated.View>
            </GestureDetector>
            <View style={{ flexDirection: 'row', gap: 16, marginTop: 10, paddingHorizontal: 8 }} accessibilityElementsHidden>
              <Animated.Text style={[styles.end, ink, knFace(tr('Very unpleasant'))]}>{tr('Very unpleasant')}</Animated.Text>
              <Animated.Text style={[styles.end, { textAlign: 'right' }, ink, knFace(tr('Very pleasant'))]}>{tr('Very pleasant')}</Animated.Text>
            </View>
          </View>
        </Animated.View>
      ) : (
        <Animated.View key={`s${step}`} entering={FadeInRight.duration(340).easing(EXPO)} style={{ flex: 1 }}>
          <Animated.ScrollView onScroll={onScroll} scrollEventThrottle={16} contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 16 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            <View style={{ alignItems: 'center', marginTop: 8, marginBottom: 18 }}>
              {side ? null : <View style={{ height: smallSize }} />}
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
          </Animated.ScrollView>
        </Animated.View>
      )}
      </View>

      <View style={{ paddingHorizontal: 24, paddingTop: side ? 6 : 12, paddingBottom: Math.max(insets.bottom, 12) + (side ? 4 : 12) }}>
        <Animated.View style={[styles.cta, cta, { opacity: ctaOff ? 0.45 : 1 }]}>
          <Pressable accessibilityRole="button" accessibilityLabel={tr(ctaLabel)} accessibilityState={{ disabled: ctaOff }} disabled={ctaOff} onPress={next} android_ripple={{ color: 'rgba(255,255,255,0.25)' }} style={styles.ctaHit}>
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
          <Press key={it}
            accessibilityRole="button"
            accessibilityState={{ selected: sel }}
            onPress={() => onToggle(it)}
            style={{ width: '48.6%', minHeight: 44, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: sel ? fv.btn : 'rgba(255,255,255,0.5)' }}
          >
            <Text variant="body" weight={sel ? 'bold' : 'medium'} align="center" style={{ color: sel ? '#FFFFFF' : fv.ink, fontSize: 14.5, lineHeight: 19 }}>{it}</Text>
          </Press>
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
          <Press accessibilityRole="button" onPress={() => open(add)} style={{ width: '48.6%', minHeight: 44, borderRadius: 999, borderWidth: 1.5, borderStyle: 'dashed', borderColor: fv.ink, opacity: 0.65, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 6 }}>
            <Plus size={14} color={fv.ink} />
            <Text variant="body" weight="medium" style={{ color: fv.ink, fontSize: 14.5 }}>{add === 'word' ? 'Another word' : 'Add one'}</Text>
          </Press>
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
  end: { flex: 1, fontFamily: fam.sansSemi, fontSize: 11.5, letterSpacing: 0.6, textTransform: 'uppercase', opacity: 0.65 },
  cta: { alignSelf: 'center', width: '82%', minHeight: 56, borderRadius: 999, overflow: 'hidden', elevation: 3 },
  ctaHit: { minHeight: 56, alignItems: 'center', justifyContent: 'center' },
});

