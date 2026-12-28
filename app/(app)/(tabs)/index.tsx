import { useState } from 'react';
import { Linking, Pressable, RefreshControl, View } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import Animated, { FadeInDown, FadeOut, LinearTransition, useReducedMotion } from 'react-native-reanimated';
import { useQueryClient } from '@tanstack/react-query';
import { Screen } from '@/ui/Screen';
import { Section } from '@/ui/Page';
import { Text } from '@/ui/Text';
import { Card, Group } from '@/ui/Surface';
import { Button } from '@/ui/Button';
import { Press } from '@/ui/Press';
import { OfflineBanner, Skeleton } from '@/ui/Feedback';
import { IconTile, LinkRow, useTone, type Tone } from '@/ui/Rows';
import { useSnackbar } from '@/ui/Snackbar';
import { Baby, Bell, BookOpen, Calendar, ClipboardList, Droplet, FileText, Flower2, HandHeart, HeartPulse, Leaf, MapPin, MessageCircle, Package, Phone, Pill, ShieldCheck, Sprout, Star, Stethoscope, UserPlus, Users, Video } from '@/ui/icons';
import { PhotoAvatar } from '@/features/profile/PhotoAvatar';
import { MoodCard } from '@/features/mood/MoodCard';
import { LEAD, type Kind, type Thing } from '@/features/home/now';
import { useHome } from '@/features/home/useHome';
import { qk, useMoods, useSosContacts } from '@/features/queries';
import { FOCUS } from '@/data/focus';
import { SHELF } from '@/data/learn';
import { useApp } from '@/store/app';
import { useTheme } from '@/theme/ThemeProvider';
import { PHASES } from '@/lib/cycle';
import { fmt, greeting, today } from '@/lib/dates';
import { doctorName, whenLabel } from '@/lib/appointments';
import { medsApi, type MedsToday } from '@/services/endpoints';
import { apiError } from '@/services/http';
import { confirm } from '@/lib/haptics';
import { useLayout } from '@/ui/layout';

const ICON: Record<Kind, typeof Stethoscope> = { join: Video, request: ShieldCheck, dose: Pill, visit: Calendar, form: ClipboardList, notes: FileText, period: Droplet, postnatal: HeartPulse, camp: MapPin, pregnancy: Baby, program: Sprout, care: Users };

function useTake() {
  const qc = useQueryClient(); const snack = useSnackbar();
  return async (d: MedsToday) => {
    confirm();
    try {
      await medsApi.take(d.id, today(), d.slot); await qc.invalidateQueries({ queryKey: qk.meds });
      snack.show(`${d.name} marked as taken.`, { label: 'Undo', onPress: () => void medsApi.undo(d.id, today(), d.slot).then(() => qc.invalidateQueries({ queryKey: qk.meds })).catch((e) => snack.show(apiError(e))) });
    } catch (e) { snack.show(apiError(e)); }
  };
}

/** The one thing that matters most this minute. */
function Lead({ t, onTake }: { t: Thing; onTake: (d: MedsToday) => void }) {
  const router = useRouter();
  const [bg] = useTone(t.tone);
  const still = useReducedMotion();
  const open = () => router.push(t.href);
  return (
    <Animated.View key={t.kind + t.title} entering={still ? undefined : FadeInDown.duration(420)} exiting={still ? undefined : FadeOut.duration(160)}>
      <Card padded={20} tint={bg} borderColor="transparent" onPress={open} label={`${t.title}. ${t.body}`} style={{ borderRadius: 26 }}>
        <Text variant="headline" style={{ fontSize: 25, lineHeight: 31 }}>{t.title}</Text>
        <Text variant="body" color="inkMuted" style={{ marginTop: 4 }}>{t.body}</Text>
        <View style={{ flexDirection: 'row', marginTop: 18 }}><Button label={t.action} size="md" icon={t.kind === 'join' ? Video : undefined} onPress={() => (t.dose ? onTake(t.dose) : open())} style={{ paddingHorizontal: 22 }} /></View>
      </Card>
    </Animated.View>
  );
}

function Quick({ icon, label, tone, onPress }: { icon: typeof Stethoscope; label: string; tone: Tone; onPress: () => void }) {
  return (
    <Press to={0.95} accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={{ flex: 1, alignItems: 'center', gap: 8, paddingVertical: 4 }}>
      <IconTile icon={icon} tone={tone} size={58} />
      <Text variant="labelSm" weight="semi" align="center">{label}</Text>
    </Press>
  );
}

export default function Home() {
  const large = useApp((s) => s.prefs.largeUi);
  return large ? <HomeLarge /> : <HomeUsual />;
}

function HomeUsual() {
  const router = useRouter();
  const { c } = useTheme();
  const { wide } = useLayout();
  const qc = useQueryClient();
  const name = useApp((s) => s.user.name);
  const [busy, setBusy] = useState(false);
  const h = useHome();
  const moods = useMoods(30); const contacts = useSosContacts();
  const take = useTake();
  const go = (x: Href) => router.push(x);
  const refresh = async () => { setBusy(true); try { await qc.invalidateQueries(); } finally { setBusy(false); } };

  const lead = h.list[0] && h.list[0].score >= LEAD ? h.list[0] : null;
  const also = h.list.filter((t) => t !== lead).slice(0, 3);
  const phase = !h.pregnant && h.who.predictions && h.cv.phase && lead?.kind !== 'period' ? h.cv : null;
  const steps = [
    { done: !!moods.data?.length, title: 'Log how you feel', value: 'About a minute', icon: Flower2, href: '/mood' as Href },
    { done: !!contacts.data?.length, title: 'Add an emergency contact', value: 'So SOS has someone to reach', icon: UserPlus, href: '/sos' as Href },
    { done: !!h.meds.medications.length, title: 'Add your medicines', value: 'We will remind you', icon: Pill, href: '/medicines' as Href },
    { done: !!h.visits?.length, title: 'See who can help you', value: 'Pick what is troubling you', icon: Stethoscope, href: '/triage' as Href },
  ];
  const known = !!moods.data && !!contacts.data && !!h.meds.data && !!h.visits;
  const starting = known && steps.filter((s) => s.done).length < 2;
  const focus = h.who.cycles
    ? [...FOCUS].sort((a, b) => Number(b.id === 'menopause') * Number(['menopause', 'perimenopause'].includes(h.stage ?? '')) - Number(a.id === 'menopause') * Number(['menopause', 'perimenopause'].includes(h.stage ?? ''))).map((f) => ({ key: f.id, title: f.title, line: f.card, href: { pathname: '/focus/[id]', params: { id: f.id } } as Href }))
    : SHELF.filter((x) => x.id === 'low-mood' || x.id === 'bp').map((x) => ({ key: x.id, title: x.title, line: x.summary ?? '', href: { pathname: '/learn/[id]', params: { id: x.id } } as Href }));

  return (
    <Screen tabbed scrollProps={{ refreshControl: <RefreshControl refreshing={busy} onRefresh={refresh} tintColor={c.brand} colors={[c.brand]} /> }}>
      <View style={{ marginHorizontal: -20, marginTop: -8 }}><OfflineBanner /></View>
      <View style={{ gap: 26, paddingTop: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
          <View style={{ flex: 1 }}>
            <Text variant="body" color="inkMuted">{greeting()}</Text>
            <Text variant="headline" accessibilityRole="header" numberOfLines={1}>{name || 'Welcome'}</Text>
          </View>
          <Press to={0.94} accessibilityRole="button" accessibilityLabel="Profile and settings" onPress={() => go('/settings')} style={{ borderRadius: 25 }}><PhotoAvatar size={50} /></Press>
        </View>

        <Animated.View layout={LinearTransition.duration(260)} style={{ gap: 12 }}>
          {h.loading ? <Skeleton h={150} r={26} /> : lead ? <Lead t={lead} onTake={(d) => void take(d)} /> : null}
          <MoodCard />
          {also.length ? <Group>{also.map((t, i) => <LinkRow key={t.kind} icon={ICON[t.kind]} tone={t.tone} title={t.title} value={t.body} onPress={() => go(t.href)} last={i === also.length - 1 && !phase} />)}{phase ? <LinkRow icon={Flower2} tone="success" title={PHASES[phase.phase!].name} value={`Day ${phase.cycleDay}${phase.nextPeriod ? `, next period around ${fmt(phase.nextPeriod)}` : ''}`} onPress={() => go('/(app)/(tabs)/track')} last /> : null}</Group>
            : phase ? <Group><LinkRow icon={Flower2} tone="success" title={PHASES[phase.phase!].name} value={`Day ${phase.cycleDay}${phase.nextPeriod ? `, next period around ${fmt(phase.nextPeriod)}` : ''}`} onPress={() => go('/(app)/(tabs)/track')} last /></Group> : null}
          {h.pregnant && !h.pv.known ? <Group><LinkRow icon={Baby} title="Set your due date" value="To start your week-by-week guide" onPress={() => go('/(app)/(tabs)/track')} last /></Group> : null}
        </Animated.View>

        <View style={{ flexDirection: 'row', gap: 4 }}>
          <Quick icon={Stethoscope} label="See a doctor" tone="sky" onPress={() => router.navigate('/(app)/(tabs)/consult')} />
          <Quick icon={ClipboardList} label="Self-checks" tone="brand" onPress={() => go('/checks')} />
          <Quick icon={MessageCircle} label="Free counselling" tone="mauve" onPress={() => go('/samadhana')} />
          <Quick icon={Leaf} label="Yoga and reiki" tone="success" onPress={() => go('/therapies')} />
        </View>

        {starting ? <Section title="A good start"><Group>{steps.filter((s) => !s.done).map((s, i, x) => <LinkRow key={s.title} icon={s.icon} tone="brand" title={s.title} value={s.value} onPress={() => go(s.href)} last={i === x.length - 1} />)}</Group></Section> : null}

        <Section title={h.who.cycles ? 'Two times in life that need more care' : 'Worth a few minutes'}>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            {focus.map((f, i) => (
              <Card key={f.key} padded={18} tint={i ? c.mauveSoft : c.brandSoft} borderColor="transparent" onPress={() => go(f.href)} label={`${f.title}. ${f.line}`} style={{ flex: 1, minHeight: 148, borderRadius: 24, justifyContent: 'space-between' }}>
                <Text variant="title" style={{ lineHeight: 26 }}>{f.title}</Text>
                <Text variant="bodySm" color="inkMuted" style={{ marginTop: 14 }}>{f.line}</Text>
              </Card>
            ))}
          </View>
        </Section>

        <Section title="Yours">
          <Group>
            <LinkRow icon={BookOpen} tone="brand" title="Journal" value="Private, only you can read it" onPress={() => go('/journal')} />
            <LinkRow icon={HandHeart} tone="mauve" title="Community" value="Anonymous by default" onPress={() => go('/community')} />
            <LinkRow icon={FileText} tone="sky" title="Health record" value="History, reports, prescriptions" onPress={() => go('/record')} last />
          </Group>
        </Section>

        <Section title="More from Amruni">
          <View key={wide ? 'row' : 'column'} style={{ flexDirection: wide ? 'row' : 'column', gap: 12 }}>
            <View style={{ flex: wide ? 1 : undefined }}><Group>
              <LinkRow icon={Sprout} tone="success" title="Programs" value="A few minutes a day" onPress={() => go('/programs')} />
              <LinkRow icon={MapPin} tone="warning" title="Health camps" value="Check-ups near you" onPress={() => go('/camps')} />
              <LinkRow icon={BookOpen} tone="sky" title="Learn" value="Short reading in plain words" onPress={() => go('/learn')} last />
            </Group></View>
            <View style={{ flex: wide ? 1 : undefined }}><Group>
              <LinkRow icon={Package} tone="brand" title="Store" value="Care kits, delivered" onPress={() => go('/store')} />
              <LinkRow icon={Star} tone="mauve" title="Harmony plans" value="Programs and extras in one price" onPress={() => go('/plans')} />
              <LinkRow icon={Bell} title="Reminders" value="Choose what we remind you about" onPress={() => go('/settings/notifications')} last />
            </Group></View>
          </View>
        </Section>
      </View>
    </Screen>
  );
}

/** Larger, plainer Home: the next visit, today's medicines, one tap to call someone. */
function HomeLarge() {
  const router = useRouter();
  const h = useHome();
  const name = useApp((s) => s.user.name);
  const contacts = useSosContacts();
  const take = useTake();
  const caller = contacts.data?.[0];
  const big = { fontSize: 20, lineHeight: 28 };
  return (
    <Screen tabbed>
      <View style={{ gap: 20, paddingTop: 12 }}>
        <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
          <View style={{ flex: 1 }}><Text variant="bodyLg" color="inkMuted" style={big}>{greeting()}</Text><Text variant="display" accessibilityRole="header">{name || 'Welcome'}</Text></View>
          <Pressable accessibilityRole="button" accessibilityLabel="Profile and settings" onPress={() => router.push('/settings')}><PhotoAvatar size={60} /></Pressable>
        </View>
        <Card padded={20}>
          <Text variant="title">Next visit</Text>
          {h.next ? <><Text variant="bodyLg" style={[big, { marginTop: 6 }]}>{`${whenLabel(h.next)}\n${doctorName(h.next)}`}</Text><View style={{ marginTop: 16 }}><Button label="Open" size="lg" onPress={() => router.push({ pathname: '/waiting/[id]', params: { id: h.next!.appointmentId } })} /></View></>
            : <><Text variant="bodyLg" color="inkMuted" style={[big, { marginTop: 6 }]}>Nothing booked</Text><View style={{ marginTop: 16 }}><Button label="See a doctor" size="lg" variant="tonal" onPress={() => router.navigate('/(app)/(tabs)/consult')} /></View></>}
        </Card>
        <Card padded={20}>
          <Text variant="title">Medicines today</Text>
          {h.meds.today.length ? h.meds.today.map((d) => (
            <View key={`${d.id}-${d.slot}`} style={{ marginTop: 14, gap: 10 }}>
              <Text variant="bodyLg" weight="semi" style={big}>{[d.name, d.dose].filter(Boolean).join(', ')}</Text>
              {d.taken ? <Text variant="bodyLg" weight="bold" color="success" style={big}>Taken</Text> : <Button label="I took it" onPress={() => void take(d)} />}
            </View>
          )) : <Text variant="bodyLg" color="inkMuted" style={[big, { marginTop: 6 }]}>Nothing to take</Text>}
        </Card>
        <Button label="How are you feeling?" variant="tonal" size="lg" onPress={() => router.push({ pathname: '/mood', params: { scope: 'moment' } })} />
        {caller ? <Button label={`Call ${caller.name.split(' ')[0]}`} icon={Phone} variant="outlined" size="lg" onPress={() => void Linking.openURL(`tel:${caller.phone}`)} /> : null}
      </View>
    </Screen>
  );
}
