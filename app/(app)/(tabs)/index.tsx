import { openExternal } from '@/lib/openExternal';
import { useState } from 'react';
import { RefreshControl, useWindowDimensions, View } from 'react-native';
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
import { Baby, BookOpen, Calendar, ClipboardList, Droplet, FileText, Flower2, HandHeart, HeartPulse, LayoutGrid, Leaf, MapPin, MessageCircle, Phone, Pill, ShieldCheck, Sprout, Stethoscope, UserPlus, Users, Video } from '@/ui/icons';
import { PhotoAvatar } from '@/features/profile/PhotoAvatar';
import { MoodCard } from '@/features/mood/MoodCard';
import { LEAD, type Kind, type Thing } from '@/features/home/now';
import { useHome } from '@/features/home/useHome';
import { qk, useMoods, useSosContacts } from '@/features/queries';
import { FOCUS } from '@/data/focus';
import { useApp } from '@/store/app';
import { useTheme } from '@/theme/ThemeProvider';
import { PHASES } from '@/lib/cycle';
import { clock, fmtRange, greeting, today } from '@/lib/dates';
import { doctorName, whenLabel } from '@/lib/appointments';
import { medsApi, type MedsToday } from '@/services/endpoints';
import { apiError } from '@/services/http';
import { confirm } from '@/lib/haptics';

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
      <Card padded={20} tint={bg} borderColor="transparent" onPress={open} accessible={false} style={{ borderRadius: 26 }}>
        <Text variant="headline" style={{ fontSize: 25, lineHeight: 31 }}>{t.title}</Text>
        <Text variant="body" color="inkMuted" style={{ marginTop: 4 }}>{t.body}</Text>
        <View style={{ flexDirection: 'row', marginTop: 18 }}><Button label={t.action} size="md" icon={t.kind === 'join' ? Video : undefined} onPress={() => (t.dose ? onTake(t.dose) : open())} style={{ paddingHorizontal: 22 }} /></View>
      </Card>
    </Animated.View>
  );
}

function Quick({ icon, label, tone, onPress, half }: { icon: typeof Stethoscope; label: string; tone: Tone; onPress: () => void; half: boolean }) {
  return (
    <Press to={0.95} accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={[{ alignItems: 'center', gap: 8, paddingVertical: 4 }, half ? { width: '48%' } : { flex: 1 }]}>
      <IconTile icon={icon} tone={tone} size={58} />
      <Text variant="labelSm" weight="semi" align="center">{label}</Text>
    </Press>
  );
}

/** A big button to a part of the app. Two to a row, or one with large text. */
function Place({ icon: Icon, label, tone, onPress, wide }: { icon: typeof Stethoscope; label: string; tone: Tone; onPress: () => void; wide: boolean }) {
  const [bg, fg] = useTone(tone);
  return (
    <Card padded={16} tint={bg} borderColor="transparent" onPress={onPress} label={label}
      style={{ flexGrow: 1, flexBasis: wide ? '100%' : '45%', minHeight: wide ? 76 : 116, borderRadius: 22, flexDirection: wide ? 'row' : 'column', alignItems: wide ? 'center' : 'flex-start', justifyContent: wide ? 'flex-start' : 'space-between', gap: 14 }}>
      <Icon size={30} color={fg} strokeWidth={1.9} />
      <Text variant="bodyLg" weight="bold" style={{ flexShrink: 1 }}>{label}</Text>
    </Card>
  );
}

export default function Home() {
  const large = useApp((s) => s.prefs.largeUi);
  return large ? <HomeLarge /> : <HomeUsual />;
}

function HomeUsual() {
  const router = useRouter();
  const { c } = useTheme();
  const qc = useQueryClient();
  const name = useApp((s) => s.user.name);
  const [busy, setBusy] = useState(false);
  const h = useHome();
  const moods = useMoods(30); const contacts = useSosContacts();
  const take = useTake();
  const go = (x: Href) => router.push(x);
  const refresh = async () => { setBusy(true); try { await qc.invalidateQueries(); } finally { setBusy(false); } };

  const lead = h.list[0] && h.list[0].score >= LEAD ? h.list[0] : null;
  const also = h.list.filter((t) => t !== lead).slice(0, 2);
  const phase = !h.pregnant && h.who.predictions && h.cv.phase && !h.list.some((t) => t.kind === 'period') ? h.cv : null;
  // The same range as Track, so the two never disagree.
  const phaseLine = phase ? `Day ${phase.cycleDay}${h.range ? `, next period around ${fmtRange(h.range.start, h.range.end)}` : ''}` : '';
  const large = useWindowDimensions().fontScale > 1.3;
  const steps = [
    { done: !!contacts.data?.length, title: 'Add an emergency contact', value: 'So SOS has someone to reach', icon: UserPlus, href: '/sos?add=1' as Href },
    { done: !!h.meds.medications.length, title: 'Add your medicines', value: 'We will remind you', icon: Pill, href: '/medicines' as Href },
    { done: !!h.visits?.length, title: 'See who can help you', value: 'Pick what is troubling you', icon: Stethoscope, href: '/triage' as Href },
  ];
  const known = !!moods.data && !!contacts.data && !!h.meds.data && !!h.visits;
  // The mood card above already asks how she feels, so it counts here but is not listed twice.
  const starting = known && steps.filter((s) => s.done).length + (moods.data?.length ? 1 : 0) < 2;
  // Both topics stay in sight, small, with the one about her stage first (AA-36). Adults only: menopause means little at fifteen.
  const mine = ['menopause', 'perimenopause'].includes(h.stage ?? '') ? 'menopause' : 'postnatal';
  const topics = h.who.cycles && !h.who.minor ? [...FOCUS].sort((x, y) => Number(y.id === mine) - Number(x.id === mine)) : [];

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
          {also.length ? <Group>{also.map((t, i) => <LinkRow key={t.kind} icon={ICON[t.kind]} tone={t.tone} title={t.title} value={t.body} onPress={() => go(t.href)} last={i === also.length - 1 && !phase} />)}{phase ? <LinkRow icon={Flower2} tone="success" title={PHASES[phase.phase!].name} value={phaseLine} onPress={() => go('/(app)/(tabs)/track')} last /> : null}</Group>
            : phase ? <Group><LinkRow icon={Flower2} tone="success" title={PHASES[phase.phase!].name} value={phaseLine} onPress={() => go('/(app)/(tabs)/track')} last /></Group> : null}
          {h.pregnant && !h.pv.known ? <Group><LinkRow icon={Baby} title="Set your due date" value="To start your week-by-week guide" onPress={() => go('/(app)/(tabs)/track')} last /></Group> : null}
        </Animated.View>

        <View style={{ flexDirection: 'row', flexWrap: large ? 'wrap' : 'nowrap', justifyContent: 'space-between', columnGap: 4, rowGap: 14 }}>
          <Quick half={large} icon={Stethoscope} label="See a doctor" tone="sky" onPress={() => router.navigate('/(app)/(tabs)/consult')} />
          <Quick half={large} icon={ClipboardList} label="Self-checks" tone="brand" onPress={() => go('/checks')} />
          <Quick half={large} icon={MessageCircle} label="Free counselling" tone="mauve" onPress={() => go('/samadhana')} />
          <Quick half={large} icon={Leaf} label="Yoga and reiki" tone="success" onPress={() => go('/therapies')} />
        </View>

        {starting ? <Section title="A good start"><Group>{steps.filter((s) => !s.done).slice(0, 2).map((s, i, x) => <LinkRow key={s.title} icon={s.icon} tone="brand" title={s.title} value={s.value} onPress={() => go(s.href)} last={i === x.length - 1} />)}</Group></Section> : null}

        {topics.length ? (
          <View style={{ flexDirection: large ? 'column' : 'row', gap: 12 }}>
            {topics.map((f) => (
              <Card key={f.id} padded={16} tint={f.id === 'postnatal' ? c.brandSoft : c.mauveSoft} borderColor="transparent" onPress={() => go({ pathname: '/focus/[id]', params: { id: f.id } })} label={`${f.title}. ${f.card}`} style={{ flex: large ? undefined : 1, borderRadius: 22 }}>
                <Text variant="body" weight="bold">{f.title}</Text>
              </Card>
            ))}
          </View>
        ) : null}

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
          <Place wide={large} icon={BookOpen} tone="brand" label="Journal" onPress={() => go('/journal')} />
          <Place wide={large} icon={HandHeart} tone="mauve" label="Community" onPress={() => go('/community')} />
          <Place wide={large} icon={FileText} tone="sky" label="Health record" onPress={() => go('/record')} />
          <Place wide={large} icon={LayoutGrid} tone="success" label="More from Amruni" onPress={() => go('/more')} />
        </View>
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
  const qc = useQueryClient();
  // "Nothing" is said only when it is known. Someone who reads "Nothing to take" may skip a dose.
  const missing = (line: string, key: readonly unknown[]) => <><Text variant="bodyLg" style={[big, { marginTop: 6 }]}>{line}</Text><View style={{ marginTop: 16 }}><Button label="Try again" size="lg" variant="tonal" onPress={() => void qc.invalidateQueries({ queryKey: key })} /></View></>;
  return (
    <Screen tabbed>
      <View style={{ gap: 20, paddingTop: 12 }}>
        <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
          <View style={{ flex: 1 }}><Text variant="bodyLg" color="inkMuted" style={big}>{greeting()}</Text><Text variant="display" accessibilityRole="header">{name || 'Welcome'}</Text></View>
          <Press accessibilityRole="button" accessibilityLabel="Profile and settings" onPress={() => router.push('/settings')}><PhotoAvatar size={60} /></Press>
        </View>
        <Card padded={20}>
          <Text variant="title">Next visit</Text>
          {h.next ? <><Text variant="bodyLg" style={[big, { marginTop: 6 }]}>{`${whenLabel(h.next)}\n${doctorName(h.next)}`}</Text><View style={{ marginTop: 16 }}><Button label="Open" size="lg" onPress={() => router.push({ pathname: '/waiting/[id]', params: { id: h.next!.appointmentId } })} /></View></>
            : !h.visits ? (h.loading ? <Skeleton h={56} r={14} /> : missing("Your visits couldn't load.", qk.appointments))
            : <><Text variant="bodyLg" color="inkMuted" style={[big, { marginTop: 6 }]}>Nothing booked</Text><View style={{ marginTop: 16 }}><Button label="See a doctor" size="lg" variant="tonal" onPress={() => router.navigate('/(app)/(tabs)/consult')} /></View></>}
        </Card>
        <Card padded={20}>
          <Text variant="title">Medicines today</Text>
          {h.meds.today.length ? h.meds.today.map((d) => (
            <View key={`${d.id}-${d.slot}`} style={{ marginTop: 14, gap: 10 }}>
              <Text variant="bodyLg" weight="semi" style={big}>{[d.name, d.dose, clock(d.slot)].filter(Boolean).join(', ')}</Text>
              {d.taken ? <Text variant="bodyLg" weight="bold" color="success" style={big}>Taken</Text> : <Button label="I took it" onPress={() => void take(d)} />}
            </View>
          )) : h.meds.isLoading ? <Skeleton h={56} r={14} /> : !h.meds.data ? missing("Your medicines couldn't load. Take them as usual.", qk.meds)
            : <Text variant="bodyLg" color="inkMuted" style={[big, { marginTop: 6 }]}>Nothing to take</Text>}
        </Card>
        <Button label="How are you feeling?" variant="tonal" size="lg" onPress={() => router.push({ pathname: '/mood', params: { scope: 'moment' } })} />
        {caller ? <Button label={`Call ${caller.name.split(' ')[0]}`} icon={Phone} variant="outlined" size="lg" onPress={() => void openExternal(`tel:${caller.phone}`)} /> : null}
      </View>
    </Screen>
  );
}
