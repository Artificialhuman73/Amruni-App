import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { Page, Section } from '@/ui/Page';
import { Text } from '@/ui/Text';
import { Card , Tag } from '@/ui/Surface';
import { Chip } from '@/ui/Controls';
import { EmptyState, OfflineBanner, Skeleton } from '@/ui/Feedback';
import { MapPin, WifiOff } from '@/ui/icons';
import { useCamps, useMyCamps } from '@/features/queries';
import { campDates, campPrice } from '@/features/camps/format';
import type { Camp } from '@/services/endpoints';
import { useApp } from '@/store/app';
import { useTheme } from '@/theme/ThemeProvider';

export default function Camps() {
  const router = useRouter();
  const { c } = useTheme();
  const q = useCamps();
  const mine = useMyCamps().data ?? [];
  const home = useApp((s) => s.profile.city)?.trim().toLowerCase();
  const cities = useMemo(() => [...new Set((q.data ?? []).map((x) => x.city))].sort((a, b) => Number(b.toLowerCase() === home) - Number(a.toLowerCase() === home) || a.localeCompare(b)), [q.data, home]);
  const [city, setCity] = useState<string | null>(null);
  const list = (q.data ?? []).filter((x) => !city || x.city === city);
  const next = list.filter((x) => x.status === 'upcoming' || x.status === 'ongoing').sort((a, b) => (a.startsOn < b.startsOn ? -1 : 1));
  const past = list.filter((x) => x.status === 'held' || x.status === 'cancelled');

  const card = (x: Camp) => (
    <Card key={x.id} padded={16} onPress={() => router.push({ pathname: '/camps/[id]', params: { id: x.id } })} label={x.title}>
      <Text variant="bodySm" weight="semi" color={x.status === 'ongoing' ? 'success' : 'brand'}>{x.status === 'ongoing' ? 'Happening now' : x.status === 'cancelled' ? 'Cancelled' : campDates(x)}</Text>
      <Text variant="titleSm" style={{ marginTop: 4 }}>{x.title}</Text>
      <Text variant="bodySm" color="inkMuted" style={{ marginTop: 2 }}>{`${x.venue}, ${x.city}`}</Text>
      <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}><Tag label={campPrice(x)} bg={c.surface2} fg={c.inkMuted} />{mine.includes(x.id) ? <Tag label="You're going" bg={c.successSoft} fg={c.successInk} /> : null}</View>
    </Card>
  );
  return (
    <Page title="Health camps" intro="Check-ups and screenings near you, run with our partners." onRefresh={() => q.refetch()} gap={24}>
      <OfflineBanner />
      {cities.length > 1 ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}><Chip kind="filter" label="Everywhere" selected={!city} onPress={() => setCity(null)} />{cities.map((x) => <Chip key={x} kind="filter" label={x} selected={city === x} onPress={() => setCity(x)} />)}</View> : null}
      {q.isLoading ? <><Skeleton h={130} r={18} /><Skeleton h={130} r={18} /></> : q.isError && !q.data ? <EmptyState icon={WifiOff} tone="error" title="Camps couldn't load" body="Check your connection and try again." action="Try again" onAction={() => q.refetch()} />
        : next.length ? <View style={{ gap: 12 }}>{next.map(card)}</View> : <EmptyState icon={MapPin} title="No camps coming up" body="New ones appear here as soon as they are announced." />}
      {past.length ? <Section title="Earlier">{past.slice(0, 5).map(card)}</Section> : null}
    </Page>
  );
}
