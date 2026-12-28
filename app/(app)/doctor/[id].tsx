import { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { Screen, AppBar } from '@/ui/Screen';
import { Text } from '@/ui/Text';
import { Card, Avatar, SectionLabel } from '@/ui/Surface';
import { Segmented } from '@/ui/Controls';
import { Button } from '@/ui/Button';
import { EmptyState, Loading } from '@/ui/Feedback';
import { Check, AlertTriangle, WifiOff } from '@/ui/icons';
import { useTheme } from '@/theme/ThemeProvider';
import { doctorApi, type Slot } from '@/services/endpoints';
import { fmt, today } from '@/lib/dates';
import { minutesOf } from '@/lib/appointments';
import { tap } from '@/lib/haptics';

const group = (s: Slot) => { const m = minutesOf(s.time) ?? 0; return m < 12 * 60 ? 'Morning' : m < 17 * 60 ? 'Afternoon' : 'Evening'; };

export default function DoctorProfile() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { c } = useTheme();
  const doc = useQuery({ queryKey: ['doctor', id], queryFn: () => doctorApi.get(id) });
  const slotsQ = useQuery({ queryKey: ['slots', id], queryFn: () => doctorApi.slots(id), refetchOnMount: 'always' });
  const [mode, setMode] = useState<'video' | 'chat'>('video');
  const [date, setDate] = useState<string | null>(null);
  const [slotId, setSlotId] = useState<string | null>(null);

  const open = useMemo(() => {
    const now = new Date();
    const nowMin = now.getHours() * 60 + now.getMinutes();
    return (slotsQ.data ?? []).filter((s) => s.status === 'open' && (s.date > today() || (s.date === today() && (minutesOf(s.time) ?? 0) > nowMin)))
      .sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
  }, [slotsQ.data]);
  const dates = useMemo(() => [...new Set(open.map((s) => s.date))], [open]);
  const activeDate = date && dates.includes(date) ? date : dates[0] ?? null;
  const daySlots = open.filter((s) => s.date === activeDate);
  const chosen = open.find((s) => s.id === slotId && s.date === activeDate);

  const d = doc.data;
  if (doc.isLoading) return <Screen><AppBar /><Loading /></Screen>;
  if (!d) return <Screen><AppBar /><EmptyState icon={WifiOff} tone="error" title="Doctor not found" body="This profile couldn't load. Check your connection." action="Back to doctors" onAction={() => router.back()} /></Screen>;

  const licences = d.licences ?? [];
  const fee = mode === 'video' ? chosen?.price ?? d.videoFee : d.chatFee;
  const canContinue = mode === 'chat' || !!chosen;
  const go = () => router.push({ pathname: '/book/[id]', params: { id: String(d.id), mode, slotId: chosen?.id ?? '' } });

  return (
    <Screen footer={<Button label={canContinue ? `Continue · ₹${fee}` : 'Choose a time'} onPress={go} disabled={!canContinue} />}>
      <AppBar />
      <View style={{ gap: 18, paddingTop: 4 }}>
        <View style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
          <Avatar name={d.name} size={64} />
          <View style={{ flex: 1 }}>
            <Text variant="headline" style={{ fontSize: 24, lineHeight: 29 }}>{d.name}</Text>
            <Text variant="body" color="inkMuted">{d.specialty} · {d.exp}</Text>
            {d.reviews ? <Text variant="labelSm" weight="regular" color="inkSubtle" style={{ marginTop: 2 }}>★ {d.rating?.toFixed(1)} · {d.reviews} reviews</Text> : null}
          </View>
        </View>

        {licences.length ? (
          <View style={{ gap: 6 }}>
            {licences.map((l) => (
              <View key={l.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                {l.expired ? <AlertTriangle size={14} color={c.warning} /> : <Check size={14} color={c.success} strokeWidth={2.8} />}
                <Text variant="labelSm" weight="semi" color={l.expired ? 'warning' : 'success'} style={{ flex: 1 }}>
                  {l.authority} · {l.number}{l.expiresOn ? (l.expired ? ` · expired ${fmt(l.expiresOn, { month: 'short', year: 'numeric' })}` : ` · valid to ${fmt(l.expiresOn, { month: 'short', year: 'numeric' })}`) : ''}
                </Text>
              </View>
            ))}
          </View>
        ) : null}

        {d.bio ? <View style={{ gap: 6 }}><SectionLabel>About</SectionLabel><Text variant="body" color="inkMuted">{d.bio}</Text></View> : null}
        <View style={{ gap: 6 }}><SectionLabel>Languages</SectionLabel><Text variant="body">{d.lang.join(', ')}</Text></View>

        <Segmented value={mode} onChange={(m) => { setMode(m); setSlotId(null); }} label="Consultation type" options={[{ id: 'video', label: `Video · ₹${d.videoFee}` }, { id: 'chat', label: `Chat · ₹${d.chatFee}` }]} />

        {mode === 'chat' ? (
          <Card tint={c.skySoft} borderColor="transparent" padded={14}>
            <Text variant="label" weight="bold" color="sky">Instant chat</Text>
            <Text variant="bodySm" color="inkMuted" style={{ marginTop: 4 }}>After you pay, you connect with {d.name} on WhatsApp. No time to choose.</Text>
          </Card>
        ) : slotsQ.isLoading ? <Loading label="Loading times" /> : !dates.length ? (
          <EmptyState title="No open times right now" body="This doctor has not published new times. Check back soon, or try another doctor." />
        ) : (
          <View style={{ gap: 16 }}>
            <View style={{ marginHorizontal: -20 }}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }}>
                {dates.map((dt) => {
                  const on = dt === activeDate;
                  return (
                    <Pressable key={dt} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => { tap(); setDate(dt); setSlotId(null); }}
                      style={{ width: 56, height: 66, borderRadius: 14, borderWidth: 1.5, borderColor: on ? c.ink : c.borderStrong, backgroundColor: on ? c.ink : c.surface, alignItems: 'center', justifyContent: 'center', gap: 2 }}>
                      <Text variant="labelSm" weight="semi" style={{ color: on ? c.bg : c.inkSubtle, fontSize: 11 }}>{fmt(dt, { weekday: 'short' })}</Text>
                      <Text variant="title" style={{ color: on ? c.bg : c.ink, fontSize: 17 }}>{fmt(dt, { day: 'numeric' })}</Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>
            {(['Morning', 'Afternoon', 'Evening'] as const).map((g) => {
              const items = daySlots.filter((s) => group(s) === g);
              if (!items.length) return null;
              return (
                <View key={g} style={{ gap: 8 }}>
                  <SectionLabel>{g}</SectionLabel>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                    {items.map((s) => {
                      const on = s.id === slotId;
                      return (
                        <Pressable key={s.id} accessibilityRole="button" accessibilityLabel={`${s.time} on ${fmt(s.date, { weekday: 'long', day: 'numeric', month: 'long' })}`} accessibilityState={{ selected: on }}
                          onPress={() => { tap(); setSlotId(on ? null : s.id); }}
                          style={{ width: '31.5%', height: 44, borderRadius: 12, borderWidth: 1.5, borderColor: on ? c.brand : c.borderStrong, backgroundColor: on ? c.brandSoft : c.surface, alignItems: 'center', justifyContent: 'center' }}>
                          <Text variant="label" weight="semi" color={on ? 'onBrandSoft' : 'ink'} style={{ fontSize: 14 }}>{s.time.replace(' ', ' ').toLowerCase()}</Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              );
            })}
            <Text variant="bodySm" color="inkSubtle">Times in IST. Your slot is held while you pay. Cancel any time from your appointments.</Text>
          </View>
        )}
      </View>
    </Screen>
  );
}
