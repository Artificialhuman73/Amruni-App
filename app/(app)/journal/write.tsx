import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BackHandler, TextInput, View, type TextInputInstance } from 'react-native';
import { useFocusEffect, useLocalSearchParams, useNavigation, usePreventRemove, useRouter } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import Animated, { FadeInLeft, FadeInRight, LinearTransition } from 'react-native-reanimated';
import { AppBar, Screen } from '@/ui/Screen';
import { Text } from '@/ui/Text';
import { Button } from '@/ui/Button';
import { Press } from '@/ui/Press';
import { Sheet } from '@/ui/Sheet';
import { Chip } from '@/ui/Controls';
import { Group } from '@/ui/Surface';
import { SwitchRow } from '@/ui/Rows';
import { Section } from '@/ui/Page';
import { EmptyState, Loading } from '@/ui/Feedback';
import { ChevronRight, CloudRain, WifiOff } from '@/ui/icons';
import { useSnackbar } from '@/ui/Snackbar';
import { Bloom } from '@/ui/bloom/Bloom';
import { labelOf } from '@/ui/bloom/bloomMath';
import { journalApi, moodApi, type MoodLog, type Weather } from '@/services/endpoints';
import { apiError } from '@/services/http';
import { qk, useCommunityTags, useJournal, useMoods } from '@/features/queries';
import { newestFirst, useMoodHandoff } from '@/features/mood/handoff';
import { captureContext } from '@/features/journal/context';
import { promptsFor } from '@/features/journal/prompts';
import { PROSE } from '@/features/journal/type';
import { SkyCard } from '@/features/journal/SkyCard';
import { askWeather, autoWeather } from '@/features/journal/weather';
import { tagLabel, tagsFor } from '@/features/community/tags';
import { fmt, timeLabel, today } from '@/lib/dates';
import { isOnline } from '@/lib/network';
import { useTr } from '@/lib/i18n';
import { readJSON, removeKey, writeJSON } from '@/lib/storage';
import { usePrivateScreen } from '@/lib/privacy';
import { confirm, tap } from '@/lib/haptics';
import { useWho } from '@/lib/who';
import { useApp } from '@/store/app';
import { motion } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';

const DRAFT = 'amruni_journal_draft';
type Draft = { text: string; tags: string[]; prompt: string | null; /** Picked on this page and not saved with an entry yet. */ made?: MoodLog | null; /** She took the weather off this page, so it must not come back by itself. */ noWeather?: boolean };
const SHOWN = 3;

/** What an older version stored was only the text. */
const readDraft = async (): Promise<Draft | null> => {
  const d = await readJSON<Draft | string | null>(DRAFT, null);
  return typeof d === 'string' ? { text: d, tags: [], prompt: null } : d;
};

/**
 * Writing, in two steps. First the page and nothing else. Then how she felt,
 * which travels with the entry along with where she was in her cycle or
 * pregnancy. Words are kept on the phone as they are typed, so a call never
 * costs an entry.
 */
export default function Write() {
  usePrivateScreen();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const router = useRouter();
  const nav = useNavigation();
  const tr = useTr();
  const { c } = useTheme();
  const qc = useQueryClient();
  const snack = useSnackbar();
  const who = useWho();
  const lifeStage = useApp((s) => s.user.lifeStage);
  const list = useJournal();
  const entry = id ? list.data?.find((e) => e.id === id) : undefined;
  const moods = useMoods(2);
  const insights = useQuery({ queryKey: ['mood-insights'], queryFn: moodApi.insights, staleTime: 5 * 60_000 });
  const allTags = useCommunityTags();

  const [step, setStep] = useState<0 | 1>(0);
  const [text, setText] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [prompt, setPrompt] = useState<string | null>(null);
  const [bring, setBring] = useState(false);
  const [mood, setMood] = useState<MoodLog | null>(null);
  const [weather, setWeather] = useState<Weather | null>(null);
  const [asking, setAsking] = useState(false);
  const [page, setPage] = useState(0);
  const [open, setOpen] = useState(false);
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  const input = useRef<TextInputInstance>(null);
  const [now] = useState(() => today());
  const date = entry?.date ?? now;

  const made = useRef<MoodLog | null>(null);
  const dropped = useRef(false);
  const auto = useApp((s) => s.prefs.journalWeather);
  const patchPrefs = useApp((s) => s.patchPrefs);
  const [check, setCheck] = useState<MoodLog['id'] | null>(null);

  /* ───────── what the page starts with ───────── */
  useEffect(() => {
    if (ready) return;
    if (id) {
      if (!entry) return;
      // eslint-disable-next-line react-hooks/set-state-in-effect -- fills the page once, when the saved entry has loaded
      setText(entry.text); setTags(entry.tags); setPrompt(entry.context?.prompt ?? null); setBring(!!entry.bringToAppointment);
      setMood(entry.mood ?? null); setWeather(entry.context?.weather ?? null); setReady(true);
      return;
    }
    let live = true;
    void readDraft().then((d) => {
      if (!live) return;
      if (d) { dropped.current = !!d.noWeather; setText(d.text); setTags(d.tags ?? []); setPrompt(d.prompt ?? null); if (d.made?.date === now) { made.current = d.made; setMood(d.made); setCheck(d.made.id); } }
      setReady(true);
    });
    return () => { live = false; };
  }, [id, entry, ready, now]);

  // A mood kept with the draft may have been deleted on the Moods page since.
  const { data: known, isFetching: checking } = moods;
  useEffect(() => {
    if (!check || checking || !known || !isOnline()) return;
    if (!known.some((m) => m.id === check) && made.current?.id === check) { made.current = null; setMood(null); }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- asked once, when the list has loaded
    setCheck(null);
  }, [check, checking, known]);

  const todays = useMemo(() => (moods.data ?? []).filter((m) => m.date === now).sort(newestFirst), [moods.data, now]);
  const day = todays.find((m) => m.scope === 'day') ?? null;
  const moments = useMemo(() => todays.filter((m) => m.scope === 'moment'), [todays]);
  // A mood named in the last three hours is almost always the one she is writing about.
  const suggested = useRef(false);
  useEffect(() => {
    if (id || suggested.current || !moods.data) return;
    suggested.current = true;
    const m = moments[0];
    // eslint-disable-next-line react-hooks/set-state-in-effect -- offered once, after moods load; removing it must not bring it back
    if (m && Date.now() - new Date(m.loggedAt).getTime() < 3 * 3_600_000) setMood((x) => x ?? m);
  }, [id, moods.data, moments]);

  // The mood picker hands its answer back when it closes.
  useFocusEffect(useCallback(() => {
    const { done, set } = useMoodHandoff.getState();
    if (!done) return;
    // Two picks in a row on one page are one mood. The one already saved with the page stays until the page is saved again.
    if (made.current) void moodApi.remove(made.current.id).catch(() => undefined);
    made.current = done; setMood(done); setTouched(true); set({ done: null });
    if (!id) void readDraft().then((d) => writeJSON(DRAFT, { ...(d ?? { text: '', tags: [], prompt: null }), made: done }));
  }, [id]));

  const context = useMemo(() => captureContext(now, who.cycles), [now, who.cycles]);
  const prompts = useMemo(() => promptsFor({ moments, day, context, insights: insights.data, stage: lifeStage }), [moments, day, context, insights.data, lifeStage]);
  const pages = Math.max(1, Math.ceil(prompts.length / SHOWN));
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  const offering = open || (!prompt && !text.trim());

  /* ───────── changing things ───────── */
  const keep = (d: Partial<Draft>) => { setTouched(true); if (!id) void writeJSON(DRAFT, { text, tags, prompt, made: made.current, noWeather: dropped.current, ...d }); };
  const type = (t: string) => { setText(t); keep({ text: t }); };
  const choose = (p: string | null) => { tap(); setPrompt(p); setOpen(false); keep({ prompt: p }); if (p) input.current?.focus(); };
  const toggle = (t: string) => { const n = tags.includes(t) ? tags.filter((x) => x !== t) : [...tags, t]; setTags(n); keep({ tags: n }); };
  const pickMood = () => { useMoodHandoff.getState().set({ start: mood, done: null, when: entry && entry.date !== now ? { date: entry.date, loggedAt: entry.mood?.loggedAt ?? entry.createdAt ?? `${entry.date}T12:00:00` } : null }); router.push({ pathname: '/mood', params: { scope: 'moment', from: 'journal' } }); };
  // The sky is looked up from the first word she writes, and first seen on the next step.
  const looking = useRef<Promise<Weather | null> | null>(null);
  const lookUp = useCallback((ask: boolean) => {
    if (dropped.current || looking.current) return;
    setAsking(true);
    const p = autoWeather(ask);
    looking.current = p;
    void p.then((w) => {
      looking.current = null; setAsking(false);
      if (w && !dropped.current) setWeather((x) => x ?? w);
    });
  }, []);
  const wants = auto && ready && !id && !weather && (touched || step === 1);
  useEffect(() => {
    if (!wants) return;
    const ask = step === 1 && !useApp.getState().prefs.weatherAsked;
    if (ask) patchPrefs({ weatherAsked: true });
    lookUp(ask);
  }, [wants, step, lookUp, patchPrefs]);
  const addWeather = async () => {
    setAsking(true);
    dropped.current = false; keep({});
    const p = askWeather();
    const sky = p.then((r) => ('weather' in r ? r.weather : null));
    looking.current = sky;
    const r = await p;
    if (looking.current === sky) looking.current = null;
    setAsking(false);
    if ('weather' in r) setWeather(r.weather); else snack.show(r.why);
  };
  const removeWeather = () => {
    dropped.current = true; setWeather(null); keep({});
    if (!id && auto) snack.show('Weather removed.', { label: 'Never add it', onPress: () => patchPrefs({ journalWeather: false }) });
  };

  const save = async () => {
    setBusy(true);
    // Saved before the sky arrived: give it a moment, never longer.
    const sky = weather ?? (looking.current ? await Promise.race([looking.current, new Promise<null>((r) => setTimeout(() => r(null), 2500))]) : null);
    const body = {
      date, text: text.trim(), tags, bringToAppointment: bring,
      moodLogId: mood ? String(mood.id) : !id && day ? String(day.id) : null,
      context: { ...(entry ? entry.context : context), prompt: prompt ?? undefined, weather: (dropped.current ? weather : sky) ?? undefined },
    };
    try {
      const saved = id ? await journalApi.update(id, body) : await journalApi.create(body);
      if (!id) await removeKey(DRAFT);
      if (made.current && entry?.mood?.source === 'journal') await moodApi.remove(entry.mood.id).catch(() => undefined);
      made.current = null;
      await qc.invalidateQueries({ queryKey: qk.journal });
      void qc.invalidateQueries({ queryKey: ['moods'] });
      confirm();
      setGuard(false);
      requestAnimationFrame(() => (id ? router.back() : router.replace({ pathname: '/journal/[id]', params: { id: saved.id, fresh: '1' } })));
    } catch (e) { snack.show(apiError(e, 'Not saved yet. Your words are still here.')); setBusy(false); }
  };

  /* ───────── leaving ───────── */
  // While it saves nobody goes back to the words: what is typed then would be lost.
  const back = useCallback(() => { if (busy) return true; if (step === 1) { setStep(0); return true; } return false; }, [step, busy]);
  useFocusEffect(useCallback(() => { const s = BackHandler.addEventListener('hardwareBackPress', back); return () => s.remove(); }, [back]));
  const [leave, setLeave] = useState<(() => void) | null>(null);
  const [guard, setGuard] = useState(true);
  // A new page is already kept as a draft; only changes to a saved one can be lost.
  usePreventRemove(guard && !!id && touched && !busy, ({ data }) => setLeave(() => () => { setGuard(false); requestAnimationFrame(() => nav.dispatch(data.action)); }));

  if (!ready && id && list.isError && !list.data) return <Screen scroll={false}><AppBar /><EmptyState icon={WifiOff} tone="error" title="This entry couldn't load" body="Your entries are safe. Check your connection and try again." action="Try again" onAction={() => void list.refetch()} /></Screen>;
  if (!ready) return <Screen scroll={false}><AppBar /><Loading /></Screen>;

  const serif = [PROSE, { color: c.ink }];
  return (
    <Screen
      footer={
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
          {step === 0 && words ? <Text variant="bodySm" color="inkMuted" accessibilityLiveRegion="none">{words === 1 ? '1 word' : `${words} words`}</Text> : null}
          <Button style={{ flex: 1 }} label={step === 0 ? 'Next' : id ? 'Save changes' : 'Save entry'} disabled={!text.trim()} loading={busy} onPress={() => (step === 0 ? setStep(1) : void save())} />
        </View>
      }
    >
      <AppBar title={fmt(date, { weekday: 'long', day: 'numeric', month: 'long' })} onBack={() => { if (!back()) router.back(); }} />
      {step === 0 ? (
        <Animated.View key="write" entering={FadeInLeft.duration(motion.slow).easing(motion.expo)} style={{ paddingTop: 14, flexGrow: 1 }}>
          {/* The question sits above the page, never inside it, so changing her mind never means deleting the app's words from her own. */}
          {prompt ? (
            <View style={{ marginBottom: 12 }}>
              <Text style={[PROSE, { fontStyle: 'italic', color: c.brand, lineHeight: 28 }]}>{prompt}</Text>
              <View style={{ flexDirection: 'row', gap: 4, marginLeft: -12 }}>
                <Button label="Change" variant="text" size="sm" onPress={() => setOpen(true)} />
                <Button label="Remove" variant="text" size="sm" onPress={() => choose(null)} />
              </View>
            </View>
          ) : null}
          <TextInput
            ref={input} value={text} onChangeText={type} multiline autoFocus={!id && !text} textAlignVertical="top" scrollEnabled={false} maxLength={10000}
            placeholder={tr(prompt ? 'Answer in your own words.' : 'Start anywhere.')} placeholderTextColor={c.inkSubtle} accessibilityLabel={tr(prompt ?? 'Your journal entry')} selectionColor={c.brand}
            style={[serif, { padding: 0, minHeight: offering ? 96 : 260 }]}
          />
          {offering ? (
            <Animated.View layout={LinearTransition.duration(motion.base)} style={{ marginTop: 12 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 44 }}>
                <Text variant="label" color="inkMuted" style={{ flex: 1 }}>If you'd like somewhere to start</Text>
                {open ? <Button label="Close" variant="text" size="sm" onPress={() => setOpen(false)} /> : null}
              </View>
              {prompts.slice(page * SHOWN, page * SHOWN + SHOWN).map((p) => (
                <Press key={p} accessibilityRole="button" accessibilityState={{ selected: p === prompt }} onPress={() => choose(p)} android_ripple={{ color: c.brandWash }}
                  style={{ minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderTopWidth: 1, borderTopColor: c.divider }}>
                  <Text variant="body" weight={p === prompt ? 'bold' : undefined} style={{ flex: 1 }}>{p}</Text>
                  <ChevronRight size={16} color={c.inkSubtle} />
                </Press>
              ))}
              {pages > 1 ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: c.divider, paddingTop: 4 }}>
                  <Button label="Back" variant="text" size="sm" disabled={page === 0} onPress={() => setPage(page - 1)} />
                  <Text variant="bodySm" color="inkMuted">{`${page + 1} of ${pages}`}</Text>
                  <Button label="More ideas" variant="text" size="sm" disabled={page === pages - 1} onPress={() => setPage(page + 1)} />
                </View>
              ) : null}
            </Animated.View>
          ) : !prompt ? <Button label="Need a prompt?" variant="text" size="sm" style={{ alignSelf: 'flex-start', marginLeft: -12, marginTop: 8 }} onPress={() => setOpen(true)} /> : null}
        </Animated.View>
      ) : (
        <Animated.View key="feel" entering={FadeInRight.duration(motion.slow).easing(motion.expo)} style={{ paddingTop: 12, gap: 26 }}>
          <View style={{ gap: 6 }}>
            <Text variant="headline" accessibilityRole="header">How were you feeling?</Text>
            <Text variant="body" color="inkMuted">It stays with the entry, so it means something when you read it back.</Text>
          </View>

          <Press accessibilityRole="button" accessibilityLabel={mood ? `${mood.words?.slice(0, 3).join(', ') || labelOf(mood.valence)}. Change how you felt` : 'Add how you feel right now, optional'} onPress={() => { tap(); pickMood(); }}
            android_ripple={{ color: c.brandWash }} style={{ alignItems: 'center', gap: 6, paddingVertical: 8 }}>
            <Bloom value={mood?.intensity ?? mood?.valence ?? day?.valence ?? 1} size={148} live />
            <Text variant="title" align="center">{mood ? mood.words?.slice(0, 3).join(', ') || labelOf(mood.valence) : day ? day.word || labelOf(day.valence) : 'Add how you feel'}</Text>
            <Text variant="bodySm" color="inkMuted" align="center">
              {mood ? [mood.scope === 'day' ? (date === now ? 'Today, overall' : 'The day overall') : timeLabel(mood.loggedAt), ...(mood.factors ?? []).slice(0, 3)].join(' · ') : day ? 'Today, overall' : 'Optional'}
            </Text>
            <Text variant="label" weight="bold" color="brand">{mood || day ? 'Change' : 'Choose'}</Text>
          </Press>

          {allTags.data?.length ? (
            <Section title="Tags">
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {tagsFor(allTags.data, who.cycles).map((t) => <Chip key={t.id} role="checkbox" label={tagLabel(t.id, t.label)} selected={tags.includes(t.id)} onPress={() => toggle(t.id)} />)}
              </View>
            </Section>
          ) : null}

          {weather ? (
            <View style={{ gap: 4 }}>
              <SkyCard weather={weather} />
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text variant="bodySm" color="inkSubtle" style={{ flex: 1 }}>{id ? 'Kept with this entry' : 'From a weather service, using your rough area'}</Text>
                <Button label="Remove" variant="text" size="sm" onPress={removeWeather} />
              </View>
            </View>
          ) : !id ? (
            <View style={{ gap: 4 }}>
              <Button label="Add today's weather" variant="tonal" size="md" icon={CloudRain} loading={asking} onPress={() => void addWeather()} />
              <Text variant="bodySm" color="inkSubtle">{auto ? 'Sends your rough area to a weather service.' : 'Sends your rough area to a weather service, only when you tap. Settings can do it for you.'}</Text>
            </View>
          ) : null}

          <Group><SwitchRow title="Bring this to my next appointment" desc="Your doctor sees it only when you mark it." value={bring} onChange={(v) => { setBring(v); setTouched(true); }} last /></Group>
        </Animated.View>
      )}

      <Sheet visible={!!leave} onClose={() => setLeave(null)} title="Leave without saving?">
        <View style={{ gap: 10 }}>
          <Text variant="body" color="inkMuted">Your changes to this entry will be lost.</Text>
          <Button label="Keep writing" onPress={() => setLeave(null)} />
          <Button label="Leave" variant="outlined" size="md" onPress={() => { if (made.current) void moodApi.remove(made.current.id).then(() => qc.invalidateQueries({ queryKey: ['moods'] })).catch(() => undefined); leave?.(); }} />
        </View>
      </Sheet>
    </Screen>
  );
}
