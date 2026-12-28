import { useState } from 'react';
import { Pressable, RefreshControl, View } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useQueryClient } from '@tanstack/react-query';
import { Screen } from '@/ui/Screen';
import { Text } from '@/ui/Text';
import { Card, SectionLabel, Avatar } from '@/ui/Surface';
import { Button } from '@/ui/Button';
import { OfflineBanner, Skeleton } from '@/ui/Feedback';
import { Baby, BookOpen, Calendar, ChevronRight, ClipboardList, Flower2, HandHeart, HeartPulse, MapPin, MessageCircle, Pill, ShieldCheck, Stethoscope, Users, Phone } from '@/ui/icons';
import { MoodCard } from '@/features/mood/MoodCard';
import { useCamps, useCareEvents, useHistoryRequests, useMeds, useNextAppointment, useSosContacts, useContent } from '@/features/queries';
import { useApp } from '@/store/app';
import { useTheme } from '@/theme/ThemeProvider';
import { cycleView, pregnancyView, PHASES, TRIMESTER } from '@/lib/cycle';
import { fmt, greeting, today } from '@/lib/dates';
import { whenLabel, doctorName } from '@/lib/appointments';
import { medsApi } from '@/services/endpoints';
import { qk } from '@/features/queries';
import { Linking } from 'react-native';
import { confirm } from '@/lib/haptics';

const stagger = (i: number) => FadeInDown.delay(i * 40).duration(420);

function Tile({ icon: Icon, label, tone, onPress, hint }: { icon: typeof Stethoscope; label: string; tone: 'sky' | 'brand' | 'mauve' | 'warning' | 'success'; onPress: () => void; hint?: string }) {
  const { c } = useTheme();
  const t = { sky: [c.skySoft, c.sky], brand: [c.brandSoft, c.brand], mauve: [c.mauveSoft, c.mauve], warning: [c.warningSoft, c.warning], success: [c.successSoft, c.success] }[tone];
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={hint ?? label} onPress={onPress} style={{ flex: 1, alignItems: 'center', gap: 8, paddingVertical: 4 }} android_ripple={{ color: c.brandWash, borderless: true }}>
      <View style={{ width: 56, height: 56, borderRadius: 18, backgroundColor: t[0], alignItems: 'center', justifyContent: 'center' }}><Icon size={24} color={t[1]} strokeWidth={1.8} /></View>
      <Text variant="labelSm" align="center" style={{ lineHeight: 15 }}>{label}</Text>
    </Pressable>
  );
}

export default function Home() {
  const router = useRouter();
  const { c } = useTheme();
  const qc = useQueryClient();
  const { user, cycle, pregnancy, settings, prefs } = useApp();
  const go = (h: Href) => router.push(h);
  const [refreshing, setRefreshing] = useState(false);

  const { next, isLoading: apptLoading } = useNextAppointment();
  const requests = useHistoryRequests();
  const camps = useCamps();
  const meds = useMeds();
  const care = useCareEvents();
  const content = useContent();
  const contacts = useSosContacts();

  const cv = cycleView(cycle);
  const pv = pregnancyView(pregnancy);
  const stage = prefs.stage;
  const pending = requests.data?.filter((r) => !r.status || r.status === 'pending') ?? [];
  const nextCamp = (camps.data ?? []).find((x) => x.status === 'upcoming' || x.status === 'ongoing');
  const dosesLeft = meds.today.filter((d) => !d.taken).length;
  const article = content.data?.[0];

  const refresh = async () => { setRefreshing(true); await qc.invalidateQueries(); setRefreshing(false); };

  if (prefs.largeUi) return <HomeLarge />;

  return (
    <Screen tabbed scrollProps={{ refreshControl: <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={c.brand} colors={[c.brand]} /> }}>
      <OfflineBannerSlot />
      <View style={{ gap: 16, paddingTop: 12 }}>
        <Animated.View entering={stagger(0)} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View>
            <Text variant="body" color="inkSubtle" weight="medium">{greeting()}</Text>
            <Text variant="headline" style={{ marginTop: 2 }}>{user.name || 'Welcome back'}</Text>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Profile and settings" onPress={() => go('/settings')} style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: c.brandSoft, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: c.border }}>
            <Text variant="title" color="brand" style={{ fontSize: 17 }}>{(user.name || 'A')[0].toUpperCase()}</Text>
          </Pressable>
        </Animated.View>

        <Animated.View entering={stagger(1)}><MoodCard /></Animated.View>

        {settings.pregnancyMode ? (
          <Animated.View entering={stagger(2)}>
            <Card onPress={() => go('/(app)/(tabs)/track')} label="Pregnancy journey" tint={c.brandSoft} borderColor="transparent" padded={16}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
                <View style={{ width: 48, height: 48, borderRadius: 14, backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center' }}><Baby size={24} color={c.brand} /></View>
                <View style={{ flex: 1 }}>
                  {pv.known ? (
                    <>
                      <Text variant="overline" color="brand">Week {pv.weeks} · {TRIMESTER[pv.trimester]}</Text>
                      <Text variant="titleSm" color="onBrandSoft" style={{ marginTop: 2 }}>Your pregnancy journey</Text>
                      <Text variant="bodySm" color="onBrandSoft">{pv.daysToGo} days to go. Tap for this week's update.</Text>
                    </>
                  ) : (
                    <>
                      <Text variant="titleSm" color="onBrandSoft">Set your due date</Text>
                      <Text variant="bodySm" color="onBrandSoft">Add your dates to start your week-by-week journey.</Text>
                    </>
                  )}
                </View>
                <ChevronRight size={18} color={c.onBrandSoft} />
              </View>
            </Card>
          </Animated.View>
        ) : cv.phase && stage !== 'ageing' ? (
          <Animated.View entering={stagger(2)}>
            <Card onPress={() => go('/(app)/(tabs)/track')} label={`Cycle phase: ${PHASES[cv.phase].name}`} tint={c.successSoft} borderColor="transparent" padded={16}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
                <View style={{ width: 48, height: 48, borderRadius: 14, backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center' }}><Flower2 size={24} color={c.success} /></View>
                <View style={{ flex: 1 }}>
                  <Text variant="overline" color="successInk">Day {cv.cycleDay} of cycle</Text>
                  <Text variant="titleSm" style={{ marginTop: 2 }}>{PHASES[cv.phase].name}</Text>
                  <Text variant="bodySm" color="successInk">{cv.nextPeriod ? `Next period likely ${fmt(cv.nextPeriod)}` : PHASES[cv.phase].desc}</Text>
                </View>
                <ChevronRight size={18} color={c.successInk} />
              </View>
            </Card>
          </Animated.View>
        ) : null}

        {stage === 'postnatal' ? (
          <Animated.View entering={stagger(2)}>
            <Card tint={c.brandSoft} borderColor="transparent" padded={16}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
                <Baby size={28} color={c.brand} />
                <View style={{ flex: 1 }}><Text variant="titleSm" color="onBrandSoft">Postnatal care</Text><Text variant="bodySm" color="onBrandSoft">How are you feeling today?</Text></View>
                <View style={{ width: 96 }}><Button label="Check in" size="sm" onPress={() => go('/screening/epds')} /></View>
              </View>
            </Card>
          </Animated.View>
        ) : null}

        {pending.length ? (
          <Animated.View entering={stagger(3)}>
            <Card onPress={() => go('/record')} label="Doctor asks to see more of your health history" borderColor={c.warningBorder} tint={c.warningBg} padded={14}>
              <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
                <ShieldCheck size={22} color={c.warning} />
                <View style={{ flex: 1 }}>
                  <Text variant="label" weight="bold" style={{ color: c.warningInk }}>{pending[0].doctorName ?? 'Your doctor'} would like to see more of your health history</Text>
                  <Text variant="bodySm" style={{ color: c.warningInk }}>You choose what to share, or keep it private.</Text>
                </View>
                <ChevronRight size={18} color={c.warning} />
              </View>
            </Card>
          </Animated.View>
        ) : null}

        <Animated.View entering={stagger(4)} style={{ gap: 12 }}>
          <SectionLabel>Quick actions</SectionLabel>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            <Tile icon={Stethoscope} label="Book a consult" tone="sky" onPress={() => go('/(app)/(tabs)/consult')} />
            <Tile icon={ClipboardList} label="PCOS check" tone="brand" onPress={() => go('/pcos')} />
            <Tile icon={MessageCircle} label="I need help" tone="mauve" onPress={() => go('/(app)/(tabs)/help')} />
            <Tile icon={MapPin} label="Health camps" tone="warning" onPress={() => go('/camps')} />
          </View>
        </Animated.View>

        <Animated.View entering={stagger(5)}>
          {apptLoading ? <Skeleton h={84} r={18} /> : next ? (
            <Card onPress={() => go({ pathname: '/waiting/[id]', params: { id: next.appointmentId } })} label="Open your next appointment" padded={14}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
                <View style={{ width: 52, height: 52, borderRadius: 14, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center' }}>
                  <Text variant="overline" color="brand" style={{ fontSize: 11 }}>{fmt(next.date, { month: 'short' })}</Text>
                  <Text variant="title" style={{ lineHeight: 22 }}>{fmt(next.date, { day: 'numeric' })}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text variant="overline" color="inkSubtle" style={{ fontSize: 11 }}>{whenLabel(next)}</Text>
                  <Text variant="titleSm" style={{ marginTop: 3 }}>{doctorName(next)}</Text>
                  <Text variant="bodySm" color="inkSubtle">{next.doctor?.specialty}</Text>
                </View>
                <Text variant="label" weight="bold" color="brand">Open</Text>
              </View>
            </Card>
          ) : (
            <Card onPress={() => go('/(app)/(tabs)/consult')} label="Book your first consultation" padded={16}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
                <View style={{ width: 48, height: 48, borderRadius: 14, backgroundColor: c.skySoft, alignItems: 'center', justifyContent: 'center' }}><Calendar size={24} color={c.sky} /></View>
                <View style={{ flex: 1 }}><Text variant="titleSm">No appointments yet</Text><Text variant="bodySm" color="inkMuted">Talk to a specialist from home, in English or Kannada.</Text></View>
                <ChevronRight size={18} color={c.inkSubtle} />
              </View>
            </Card>
          )}
        </Animated.View>

        {meds.today.length ? (
          <Animated.View entering={stagger(6)}>
            <Card onPress={() => go('/medicines')} label="Open your medicines" padded={14}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
                <View style={{ width: 48, height: 48, borderRadius: 14, backgroundColor: c.mauveSoft, alignItems: 'center', justifyContent: 'center' }}><Pill size={22} color={c.mauve} /></View>
                <View style={{ flex: 1 }}>
                  <Text variant="titleSm">{dosesLeft ? `${dosesLeft} dose${dosesLeft === 1 ? '' : 's'} left today` : 'All taken today'}</Text>
                  <Text variant="bodySm" color="inkSubtle">{meds.today.length - dosesLeft} of {meds.today.length} taken</Text>
                </View>
                <ChevronRight size={18} color={c.inkSubtle} />
              </View>
            </Card>
          </Animated.View>
        ) : null}

        {care.unread ? (
          <Card onPress={() => go('/care')} label="Someone added to your care thread" tint={c.skySoft} borderColor="transparent" padded={14}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Users size={22} color={c.sky} />
              <Text variant="label" weight="bold" style={{ flex: 1 }}>{care.unread} new in your care thread</Text>
              <ChevronRight size={18} color={c.sky} />
            </View>
          </Card>
        ) : null}

        {nextCamp ? (
          <Card onPress={() => go({ pathname: '/camps/[id]', params: { id: String(nextCamp.id) } })} label="Health camp near you" padded={14}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: c.warningSoft, alignItems: 'center', justifyContent: 'center' }}><MapPin size={20} color={c.warning} /></View>
              <View style={{ flex: 1 }}>
                <Text variant="label" weight="bold" numberOfLines={1}>{nextCamp.title}</Text>
                <Text variant="bodySm" color="inkSubtle" numberOfLines={1}>{fmt(nextCamp.startsOn, { weekday: 'short', day: 'numeric', month: 'short' })}{nextCamp.venue ? ` · ${nextCamp.venue}` : ''}</Text>
              </View>
              <ChevronRight size={18} color={c.inkSubtle} />
            </View>
          </Card>
        ) : null}

        <Animated.View entering={stagger(7)} style={{ gap: 12 }}>
          <SectionLabel>Journal and community</SectionLabel>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Card onPress={() => go('/journal')} label="Open your journal" style={{ flex: 1 }} padded={16}>
              <BookOpen size={22} color={c.brand} />
              <Text variant="titleSm" style={{ marginTop: 10 }}>My journal</Text>
              <Text variant="bodySm" color="inkSubtle">Private to you</Text>
            </Card>
            <Card onPress={() => go('/community')} label="Open the community" style={{ flex: 1 }} padded={16}>
              <HandHeart size={22} color={c.mauve} />
              <Text variant="titleSm" style={{ marginTop: 10 }}>Community</Text>
              <Text variant="bodySm" color="inkSubtle">Anonymous by default</Text>
            </Card>
          </View>
          <Card onPress={() => go('/therapies')} label="Traditional care: ayurveda, yoga and reiki" padded={14}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: c.successSoft, alignItems: 'center', justifyContent: 'center' }}><HeartPulse size={20} color={c.success} /></View>
              <View style={{ flex: 1 }}><Text variant="label" weight="bold">Traditional care</Text><Text variant="bodySm" color="inkSubtle">Ayurveda, yoga and reiki</Text></View>
              <ChevronRight size={18} color={c.inkSubtle} />
            </View>
          </Card>
        </Animated.View>

        {article ? (
          <Card onPress={() => go('/learn')} label={`Read: ${article.title}`} padded={14}>
            <SectionLabel>{`For your stage${article.minutes ? ` · ${article.minutes} min read` : ''}`}</SectionLabel>
            <Text variant="titleSm" style={{ marginTop: 6 }}>{article.title}</Text>
            {article.reviewer ? <Text variant="labelSm" weight="regular" color="inkSubtle" style={{ marginTop: 4 }}>Reviewed by {article.reviewer}{article.reviewedOn ? ` · ${fmt(article.reviewedOn, { month: 'short', year: 'numeric' })}` : ''}</Text> : null}
          </Card>
        ) : null}
      </View>
    </Screen>
  );

  function OfflineBannerSlot() { return <View style={{ marginHorizontal: -20, marginTop: -8 }}><OfflineBanner /></View>; }
}

/** Elderly / larger-print Home: next appointment, today's medicines, one tap to call, emergency. */
function HomeLarge() {
  const router = useRouter();
  const { c } = useTheme();
  const qc = useQueryClient();
  const name = useApp((s) => s.user.name);
  const { next } = useNextAppointment();
  const meds = useMeds();
  const contacts = useSosContacts();
  const due = meds.today.find((d) => !d.taken);
  const caller = contacts.data?.[0];

  const take = async () => {
    if (!due) return;
    confirm();
    await medsApi.take(due.id, today(), due.slot);
    await qc.invalidateQueries({ queryKey: qk.meds });
  };

  return (
    <Screen tabbed>
      <View style={{ gap: 18, paddingTop: 12 }}>
        <View>
          <Text variant="bodyLg" color="inkMuted" style={{ fontSize: 18 }}>{greeting()}</Text>
          <Text variant="headline" style={{ fontSize: 34, lineHeight: 40 }}>{name || 'Welcome'}</Text>
        </View>
        <Card padded={20}>
          <SectionLabel>Next appointment</SectionLabel>
          {next ? (
            <>
              <Text variant="title" style={{ fontSize: 24, lineHeight: 30, marginTop: 10 }}>{whenLabel(next).split(' · ').slice(0, 2).join(', ')}</Text>
              <Text variant="bodyLg" color="inkMuted" style={{ marginTop: 4, fontSize: 18 }}>{doctorName(next)}</Text>
              <View style={{ marginTop: 16 }}><Button label="Open" size="lg" onPress={() => router.push({ pathname: '/waiting/[id]', params: { id: next.appointmentId } })} /></View>
            </>
          ) : <Text variant="bodyLg" color="inkMuted" style={{ marginTop: 8, fontSize: 18 }}>Nothing booked.</Text>}
        </Card>
        <Card padded={20}>
          <SectionLabel>Medicines today</SectionLabel>
          {meds.today.length ? meds.today.map((d) => (
            <View key={`${d.id}-${d.slot}`} style={{ flexDirection: 'row', alignItems: 'center', marginTop: 12, gap: 12 }}>
              <Text variant="bodyLg" weight="semi" style={{ flex: 1, fontSize: 19 }}>{d.name}{d.slot ? `, ${d.slot}` : ''}</Text>
              {d.taken ? <Text variant="label" weight="bold" color="success" style={{ fontSize: 16 }}>Taken</Text> : null}
            </View>
          )) : <Text variant="bodyLg" color="inkMuted" style={{ marginTop: 8, fontSize: 18 }}>Nothing to take.</Text>}
          {due ? <View style={{ marginTop: 16 }}><Button label="I've taken it" onPress={take} bg={c.success} /></View> : null}
        </Card>
        {caller ? <Button label={`Call ${caller.name.split(' ')[0]}`} icon={Phone} variant="outlined" onPress={() => Linking.openURL(`tel:${caller.phone}`)} /> : null}
        <Button label="Emergency: SOS" variant="danger" onPress={() => router.push('/sos')} />
      </View>
    </Screen>
  );
}
