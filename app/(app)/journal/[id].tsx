import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { Canvas, Circle, RadialGradient, vec } from '@shopify/react-native-skia';
import { useQueryClient } from '@tanstack/react-query';
import Animated, { Easing, Extrapolation, FadeInDown, interpolate, useAnimatedReaction, useAnimatedScrollHandler, useAnimatedStyle, useReducedMotion, useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { AppBar, Screen } from '@/ui/Screen';
import { Text } from '@/ui/Text';
import { Button } from '@/ui/Button';
import { IconButton } from '@/ui/IconButton';
import { Sheet } from '@/ui/Sheet';
import { SwitchRow } from '@/ui/Rows';
import { EmptyState, Loading } from '@/ui/Feedback';
import { ChevronLeft, NotebookPen, Pencil, WifiOff } from '@/ui/icons';
import { useLayout, COLUMN } from '@/ui/layout';
import { useSnackbar } from '@/ui/Snackbar';
import { Bloom } from '@/ui/bloom/Bloom';
import { labelOf, washOf } from '@/ui/bloom/bloomMath';
import { journalApi, type Held, type JournalEntry } from '@/services/endpoints';
import { apiError } from '@/services/http';
import { qk, useCommunityTags, useJournal } from '@/features/queries';
import { describeContext } from '@/features/journal/context';
import { PROSE } from '@/features/journal/type';
import { weatherLine } from '@/features/journal/weather';
import { WeatherScene } from '@/features/journal/WeatherScene';
import { IdentityWarning, useIdentityGuard } from '@/features/community/identity';
import { tagLabel } from '@/features/community/tags';
import { HeldBack } from '@/features/community/HeldBack';
import { holdFor } from '@/lib/kind';
import { fmt, timeLabel } from '@/lib/dates';
import { useSpoken } from '@/lib/i18n';
import { fam } from '@/theme/type';
import { usePrivateScreen } from '@/lib/privacy';
import { confirm } from '@/lib/haptics';
import { GUTTER } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';

const AnimatedText = Animated.createAnimatedComponent(Text);

/**
 * Reading an entry back. The day returns before the words do: the sky she wrote
 * under fills the screen with the feeling standing in it, then the page, in
 * that mood's colour, rides up over it as she scrolls. One movement, read off
 * one scroll position.
 */
export default function Entry() {
  usePrivateScreen();
  const { id, fresh } = useLocalSearchParams<{ id: string; fresh?: string }>();
  const router = useRouter();
  const q = useJournal();
  const entry = q.data?.find((e) => e.id === id);
  if (entry) return <Read entry={entry} fresh={fresh === '1'} />;
  return (
    <Screen scroll={false}>
      <AppBar />
      {q.isLoading || q.isFetching ? <Loading /> : q.isError && !q.data ? <EmptyState icon={WifiOff} tone="error" title="This entry couldn't load" body="Your entries are safe. Check your connection and try again." action="Try again" onAction={() => void q.refetch()} /> : <EmptyState icon={NotebookPen} title="This entry isn't here any more" body="It may have been deleted on another phone." action="Back to my journal" onAction={() => router.replace('/journal')} />}
    </Screen>
  );
}

function Read({ entry, fresh }: { entry: JournalEntry; fresh: boolean }) {
  const router = useRouter();
  const { c, dark } = useTheme();
  const { width: W, height: H, insets } = useLayout();
  const reduce = useReducedMotion();
  const qc = useQueryClient();
  const snack = useSnackbar();
  const tags = useCommunityTags();
  const id = useIdentityGuard();
  const labels = useMemo(() => Object.fromEntries((tags.data ?? []).map((t) => [t.id, t.label])), [tags.data]);
  const [share, setShare] = useState(false);
  const [anonymous, setAnonymous] = useState(true);
  const [remove, setRemove] = useState(false);
  const [busy, setBusy] = useState(false);
  const [covered, setCovered] = useState(false);
  const say = useSpoken();

  const mood = entry.mood ?? null;
  const sky = entry.context?.weather ?? null;
  const wash = mood ? washOf(mood.intensity ?? mood.valence) : { top: c.bg, body: c.bg, ink: c.ink };
  const ink = wash.ink;
  const bar = insets.top + 56;
  const stage = sky ? Math.max(420, Math.round(H * 0.66)) : 0;
  const facts = describeContext(entry.context);
  const symptoms = entry.context?.symptoms ?? [];

  const y = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => { y.value = e.contentOffset.y; });
  const reach = Math.max(1, stage - bar);
  const heroStyle = useAnimatedStyle(() => (sky ? { opacity: interpolate(y.value, [0, reach * 0.62], [1, 0], Extrapolation.CLAMP), transform: [{ translateY: reduce ? 0 : interpolate(y.value, [0, reach], [0, 46], Extrapolation.CLAMP) }] } : {}));
  const skyStyle = useAnimatedStyle(() => ({ opacity: interpolate(y.value, [0, reach], [1, 0.35], Extrapolation.CLAMP), transform: [{ scale: reduce ? 1 : interpolate(y.value, [-120, 0, reach], [1.16, 1, 1.08], Extrapolation.CLAMP) }] }));
  const barStyle = useAnimatedStyle(() => ({ opacity: interpolate(y.value, sky ? [reach - 40, reach] : [4, 40], [0, 1], Extrapolation.CLAMP) }));
  useAnimatedReaction(() => !sky || y.value > reach - 20, (now, was) => { if (now !== was) scheduleOnRN(setCovered, now); });

  const patch = async (p: Partial<JournalEntry>) => {
    const put = (e: JournalEntry) => qc.setQueryData<JournalEntry[]>(qk.journal, (l) => l?.map((x) => (x.id === e.id ? e : x)));
    put({ ...entry, ...p });
    try {
      await journalApi.update(entry.id, { date: entry.date, text: entry.text, tags: entry.tags, moodLogId: entry.moodLogId ?? null, context: entry.context ?? {}, bringToAppointment: p.bringToAppointment ?? !!entry.bringToAppointment });
    } catch (e) { put(entry); snack.show(apiError(e, 'Could not change that. Try again.')); }
  };
  const [held, setHeld] = useState<Held | null>(null);
  const publish = async () => {
    const why = holdFor(entry.text);
    if (why) { setShare(false); setHeld(why); return; }
    setBusy(true);
    try {
      const post = await journalApi.share(entry.id, anonymous);
      await qc.invalidateQueries({ queryKey: qk.journal }); void qc.invalidateQueries({ queryKey: ['feed'] });
      setShare(false); confirm();
      // The safety check held it: help first, as it is for a post written in Community.
      if (post.published === false) setHeld(post.heldFor ?? 'care');
      else router.push({ pathname: '/community/[id]', params: { id: post.id } });
    } catch (e) { snack.show(apiError(e, 'Could not share this. Try again.')); } finally { setBusy(false); }
  };
  const erase = async () => {
    setBusy(true);
    try { await journalApi.remove(entry.id); setRemove(false); await Promise.all([qc.invalidateQueries({ queryKey: qk.journal }), qc.invalidateQueries({ queryKey: ['moods'] })]); snack.show('Entry deleted.'); router.back(); } catch (e) { snack.show(apiError(e)); setBusy(false); }
  };

  const onSky = '#FFFFFF';
  const control = covered ? ink : onSky;
  const rise = (i: number) => (reduce || !fresh ? undefined : FadeInDown.delay(120 + i * 90).duration(520).easing(Easing.bezier(0.16, 1, 0.3, 1)));
  const heading = (t: string) => <Text variant="titleSm" accessibilityRole="header" style={{ color: ink }}>{t}</Text>;
  const pills = (items: string[]) => (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {items.map((t) => <View key={t} style={{ paddingHorizontal: 14, paddingVertical: 7, borderRadius: 999, backgroundColor: mood ? 'rgba(255,255,255,0.6)' : c.surface2 }}><Text variant="bodySm" weight="semi" style={{ color: ink }}>{t}</Text></View>)}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: sky ? '#141A24' : wash.top }}>
      <StatusBar style={covered ? (mood || !dark ? 'dark' : 'light') : 'light'} />
      {sky ? <Animated.View style={[{ position: 'absolute', left: 0, right: 0, top: 0, height: H }, skyStyle]}><WeatherScene weather={sky} width={W} height={H} /></Animated.View> : null}

      <Animated.ScrollView onScroll={onScroll} scrollEventThrottle={16} showsVerticalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1 }}>
        <Animated.View style={[{ minHeight: stage, paddingTop: bar + (sky ? 0 : 8), alignItems: 'center', justifyContent: 'center', paddingHorizontal: GUTTER }, heroStyle]}>
          {sky ? (
            <>
              <AnimatedText entering={rise(0)} variant="body" weight="semi" align="center" style={{ color: onSky }}>
                {mood ? (mood.scope === 'day' ? 'How the day felt' : `${fmt(entry.date, { weekday: 'long' })}, ${timeLabel(mood.loggedAt)}`) : fmt(entry.date, { weekday: 'long', day: 'numeric', month: 'long' })}
              </AnimatedText>
              <AnimatedText entering={rise(1)} variant="displayLg" align="center" accessibilityRole="header" style={[{ color: onSky, fontSize: 46, lineHeight: 56, marginTop: 4 }, !mood && sky.tempC != null ? { fontFamily: fam.sansMedium, fontSize: 68, lineHeight: 80, letterSpacing: -2 } : null]}>
                {mood ? mood.word || labelOf(mood.valence) : sky.tempC != null ? `${sky.tempC}°` : sky.label}
              </AnimatedText>
              <AnimatedText entering={rise(2)} variant="body" align="center" style={{ color: onSky }}>{say(mood ? `${labelOf(mood.valence)}. ${weatherLine(sky)}` : sky.label)}</AnimatedText>
              {mood ? (
                <Animated.View entering={rise(3)} style={{ marginTop: 2, marginBottom: -30, width: 280, height: 260, alignItems: 'center', justifyContent: 'center' }}>
                  {/* Its own light, so the glass reads as an object in the sky. */}
                  <Canvas style={StyleSheet.absoluteFill} pointerEvents="none"><Circle cx={140} cy={130} r={130}><RadialGradient c={vec(140, 130)} r={130} colors={['rgba(255,255,255,0.96)', 'rgba(255,255,255,0.86)', 'rgba(255,255,255,0.4)', 'rgba(255,255,255,0.1)', 'rgba(255,255,255,0)']} positions={[0, 0.5, 0.68, 0.84, 1]} /></Circle></Canvas>
                  <Bloom value={mood.intensity ?? mood.valence} size={158} live />
                </Animated.View>
              ) : null}
            </>
          ) : mood ? (
            <View style={{ alignItems: 'center', gap: 4, paddingBottom: 8 }}>
              <Animated.View entering={rise(0)}><Bloom value={mood.intensity ?? mood.valence} size={176} live /></Animated.View>
              <AnimatedText entering={rise(1)} variant="displayLg" align="center" accessibilityRole="header" style={{ color: ink }}>{mood.word || labelOf(mood.valence)}</AnimatedText>
              <AnimatedText entering={rise(2)} variant="body" align="center" style={{ color: ink }}>{`${labelOf(mood.valence)}. ${mood.scope === 'day' ? 'How the day felt' : timeLabel(mood.loggedAt)}`}</AnimatedText>
            </View>
          ) : null}
        </Animated.View>

        {/* The page. Its top edge fades in from nothing, so the sky becomes it instead of stopping at a line. */}
        {sky ? <LinearGradient colors={[`${wash.top}00`, `${wash.top}26`, `${wash.top}8C`, `${wash.top}E0`, wash.top]} locations={[0, 0.25, 0.55, 0.82, 1]} style={{ height: 104 }} /> : null}
        <LinearGradient colors={[wash.top, wash.body]} style={{ flexGrow: 1, paddingHorizontal: GUTTER, paddingBottom: insets.bottom + 32, minHeight: H * 0.5 }}>
          <View style={{ width: '100%', maxWidth: COLUMN, alignSelf: 'center', gap: 28, paddingTop: sky ? 4 : 16 }}>
            <View style={{ gap: 14 }}>
              <Text variant="body" weight="semi" style={{ color: ink }}>{fmt(entry.date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</Text>
              {entry.context?.prompt ? <Text style={[PROSE, { fontStyle: 'italic', color: ink, opacity: 0.8 }]}>{entry.context.prompt}</Text> : null}
              {entry.text.split(/\n{2,}/).map((p, i) => <Text key={i} asIs selectable style={[PROSE, { color: ink }]}>{p}</Text>)}
            </View>
            {mood?.factors?.length ? <View style={{ gap: 10 }}>{heading('What was behind it')}{pills(mood.factors)}</View> : null}
            {facts.length || symptoms.length ? (
              <View style={{ gap: 10 }}>
                {heading('Where you were')}
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 32, rowGap: 12 }}>
                  {facts.map((f) => <View key={f.label} accessible><Text variant="bodySm" style={{ color: ink, opacity: 0.78 }}>{f.label}</Text><Text variant="body" weight="bold" style={{ color: ink }}>{f.value}</Text></View>)}
                </View>
                {symptoms.length ? pills(symptoms) : null}
              </View>
            ) : null}
            {entry.tags.length ? <View style={{ gap: 10 }}>{heading('Tags')}{pills(entry.tags.map((t) => tagLabel(t, labels[t])))}</View> : null}

            <View style={{ gap: 12, marginTop: 4 }}>
              <View style={{ backgroundColor: c.surface, borderRadius: 18, paddingHorizontal: 16 }}>
                <SwitchRow title="Bring this to my next appointment" desc={entry.bringToAppointment ? 'Your doctor can read this entry.' : 'Only you can read this entry.'} value={!!entry.bringToAppointment} onChange={(v) => { void patch({ bringToAppointment: v }); }} last />
              </View>
              {entry.sharedAsPostId
                ? <Button label="See your shared post" variant="outlined" size="md" bg={mood ? 'rgba(255,255,255,0.6)' : undefined} fg={mood ? ink : undefined} onPress={() => router.push({ pathname: '/community/[id]', params: { id: entry.sharedAsPostId! } })} />
                : <Button label="Share to community" variant="outlined" size="md" bg={mood ? 'rgba(255,255,255,0.6)' : undefined} fg={mood ? ink : undefined} onPress={() => { setAnonymous(true); setShare(true); }} />}
              <Button label="Delete entry" variant="text" size="md" fg={mood ? ink : c.alert} onPress={() => setRemove(true)} />
            </View>
          </View>
        </LinearGradient>
      </Animated.ScrollView>

      <View style={{ position: 'absolute', left: 0, right: 0, top: 0, height: bar }} pointerEvents="box-none">
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: wash.top }, barStyle]} />
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: insets.top + 4, paddingHorizontal: 8 }}>
          <IconButton icon={ChevronLeft} label="Go back" color={control} bg={covered ? undefined : 'rgba(255,255,255,0.18)'} onPress={() => (router.canGoBack() ? router.back() : router.replace('/journal'))} />
          <IconButton icon={Pencil} size={19} label="Edit this entry" color={control} bg={covered ? undefined : 'rgba(255,255,255,0.18)'} onPress={() => router.push({ pathname: '/journal/write', params: { id: entry.id } })} />
        </View>
      </View>

      <Sheet visible={share} onClose={() => { if (!busy) { id.cancel(); setShare(false); } }} title={id.asking ? "You're about to post as yourself" : 'Share to community'}>
        {id.asking ? <IdentityWarning onConfirm={id.confirm} onCancel={id.cancel} /> : (
          <View style={{ gap: 14 }}>
            <Text variant="body" color="inkMuted">This publishes a copy of your words. Your entry stays as it is. Your mood, weather and health details are never included.</Text>
            <SwitchRow title="Post anonymously" desc={anonymous ? 'Your name is hidden' : 'Your real name shows'} value={anonymous} onChange={(v) => (v ? setAnonymous(true) : id.guard(() => setAnonymous(false)))} last />
            <Button label="Share to community" loading={busy} onPress={() => void publish()} />
          </View>
        )}
      </Sheet>
      <HeldBack why={held} onClose={() => setHeld(null)} />
      <Sheet visible={remove} onClose={() => setRemove(false)} title="Delete this entry?">
        <View style={{ gap: 10 }}>
          <Text variant="body" color="inkMuted">{entry.sharedAsPostId ? 'It will be gone for good. The copy you shared stays in the community.' : 'It will be gone for good.'}</Text>
          <Button label="Keep it" onPress={() => setRemove(false)} />
          <Button label="Delete" variant="dangerSoft" size="md" loading={busy} onPress={() => void erase()} />
        </View>
      </Sheet>
    </View>
  );
}
