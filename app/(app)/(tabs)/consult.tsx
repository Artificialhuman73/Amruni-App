import { useMemo, useState } from 'react';
import { RefreshControl, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Screen } from '@/ui/Screen';
import { Text } from '@/ui/Text';
import { Card, Avatar } from '@/ui/Surface';
import { Chip, Field, Segmented } from '@/ui/Controls';
import { EmptyState, OfflineBanner, Skeleton } from '@/ui/Feedback';
import { Check, Search, Stethoscope, Video, WifiOff } from '@/ui/icons';
import { useTheme } from '@/theme/ThemeProvider';
import { useAppointments, useDoctors } from '@/features/queries';
import { doctorName, isPast, isUpcoming, startOf, whenLabel } from '@/lib/appointments';
import type { Doctor } from '@/services/endpoints';

/**
 * Doctors the web app lists, shown as the design draws them. "Registration
 * verified" appears only when the server holds a current licence for her; a
 * doctor with none on file is simply shown without the badge. Amruni never
 * claims a verification it cannot point to (SRS FR-030, FR-091).
 */
const hasCurrentLicence = (d: Doctor) => (d.licences ?? []).some((l) => !l.expired);
const TRADITIONAL = ['Homeopathy', 'Ayurveda', 'Yoga', 'Reiki'];

function DoctorCard({ d, onPress }: { d: Doctor; onPress: () => void }) {
  const { c } = useTheme();
  const verified = hasCurrentLicence(d);
  return (
    <Card onPress={onPress} label={`${d.name}, ${d.specialty}`} padded={14}>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Avatar name={d.name} />
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
            <Text variant="titleSm" style={{ flex: 1 }} numberOfLines={1}>{d.name}</Text>
            <Text variant="label" weight="bold">₹{d.videoFee}</Text>
          </View>
          <Text variant="bodySm" color="inkMuted" style={{ marginTop: 2 }}>{d.specialty} · {d.exp}</Text>
          <Text variant="labelSm" weight="regular" color="inkSubtle" style={{ marginTop: 2 }}>{d.lang.join(', ')}</Text>
          {verified ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 8 }}>
              <Check size={13} color={c.success} strokeWidth={2.8} />
              <Text variant="labelSm" weight="bold" color="success" style={{ fontSize: 11.5 }}>Registration verified</Text>
            </View>
          ) : null}
        </View>
      </View>
    </Card>
  );
}

export default function Consult() {
  const router = useRouter();
  const { c } = useTheme();
  const qc = useQueryClient();
  const doctors = useDoctors();
  const appts = useAppointments();
  const [q, setQ] = useState('');
  const [spec, setSpec] = useState('All');
  const [tab, setTab] = useState<'upcoming' | 'past'>('upcoming');
  const [refreshing, setRefreshing] = useState(false);

  const specialties = useMemo(() => {
    const present = new Set((doctors.data ?? []).map((d) => d.specialty));
    const main = ['Gynaecology', 'Fertility', 'Mental Health', 'Pregnancy', 'Menopause'].filter((s) => present.has(s));
    const trad = TRADITIONAL.filter((s) => present.has(s));
    const other = [...present].filter((s) => !main.includes(s) && !trad.includes(s));
    return ['All', ...main, ...other, ...trad];
  }, [doctors.data]);

  const shown = useMemo(() => (doctors.data ?? []).filter((d) => {
    if (spec !== 'All' && d.specialty !== spec) return false;
    const t = q.trim().toLowerCase();
    return !t || `${d.name} ${d.specialty} ${d.lang.join(' ')} ${d.bio ?? ''}`.toLowerCase().includes(t);
  }), [doctors.data, spec, q]);

  const mine = appts.data ?? [];
  const upcoming = mine.filter((a) => isUpcoming(a)).sort((a, b) => (startOf(a)?.getTime() ?? 0) - (startOf(b)?.getTime() ?? 0));
  const past = mine.filter(isPast).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  const list = tab === 'upcoming' ? upcoming : past;

  const refresh = async () => { setRefreshing(true); await qc.invalidateQueries(); setRefreshing(false); };

  return (
    <Screen tabbed scrollProps={{ refreshControl: <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={c.brand} colors={[c.brand]} /> }}>
      <View style={{ marginHorizontal: -20, marginTop: -8 }}><OfflineBanner /></View>
      <View style={{ gap: 14, paddingTop: 12 }}>
        <Text variant="headline">Consult a specialist</Text>

        {mine.length ? (
          <View style={{ gap: 10 }}>
            <Segmented value={tab} onChange={setTab} label="Your appointments" options={[{ id: 'upcoming', label: `Upcoming${upcoming.length ? ` (${upcoming.length})` : ''}` }, { id: 'past', label: 'Past' }]} />
            {list.length ? list.map((a) => (
              <Card key={a.appointmentId} padded={14} label={`${doctorName(a)}, ${whenLabel(a)}`}
                onPress={() => router.push(tab === 'upcoming' ? { pathname: '/waiting/[id]', params: { id: a.appointmentId } } : { pathname: '/summary/[id]', params: { id: a.appointmentId } })}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <Avatar name={doctorName(a)} size={44} tone="sky" />
                  <View style={{ flex: 1 }}>
                    <Text variant="body" weight="bold">{doctorName(a)}</Text>
                    <Text variant="bodySm" color="inkSubtle">{tab === 'upcoming' ? whenLabel(a) : `${a.date} · ${a.doctor?.specialty ?? ''}`}</Text>
                  </View>
                  {tab === 'upcoming' ? <Video size={20} color={c.brand} /> : <Text variant="label" weight="bold" color="brand">Summary</Text>}
                </View>
              </Card>
            )) : <Text variant="bodySm" color="inkSubtle" style={{ paddingVertical: 4 }}>{tab === 'upcoming' ? 'Nothing coming up.' : 'No past consultations yet.'}</Text>}
          </View>
        ) : null}

        <Field value={q} onChangeText={setQ} placeholder="Search by name or concern" accessibilityLabel="Search doctors" prefix={<Search size={18} color={c.inkSubtle} />} returnKeyType="search" height={48} />
        <View style={{ marginHorizontal: -20 }}>
          <Animated.ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }}>
            {specialties.map((s) => <Chip key={s} kind="filter" label={s} selected={spec === s} onPress={() => setSpec(s)} />)}
          </Animated.ScrollView>
        </View>

        {doctors.isLoading ? (
          <View style={{ gap: 10 }}>{[0, 1, 2].map((i) => <Skeleton key={i} h={108} r={18} />)}</View>
        ) : doctors.isError && !doctors.data ? (
          <EmptyState icon={WifiOff} tone="error" title="Doctors couldn't load" body="Check your connection and try again." action="Try again" onAction={() => doctors.refetch()} />
        ) : shown.length ? (
          <View style={{ gap: 10 }}>
            {shown.map((d, i) => (
              <Animated.View key={d.id} entering={FadeInDown.delay(Math.min(i, 8) * 40).duration(380)}>
                <DoctorCard d={d} onPress={() => router.push({ pathname: '/doctor/[id]', params: { id: String(d.id) } })} />
              </Animated.View>
            ))}
          </View>
        ) : (
          <EmptyState icon={Stethoscope} title="No one matches" body="Try another specialty or a different word." action="Clear filters" onAction={() => { setQ(''); setSpec('All'); }} />
        )}

        <Text variant="bodySm" color="inkSubtle" align="center" style={{ paddingTop: 6 }}>Doctors give advice and support. In an emergency call 112.</Text>
      </View>
    </Screen>
  );
}

