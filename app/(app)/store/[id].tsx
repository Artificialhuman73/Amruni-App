import { useEffect } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Page, Section } from '@/ui/Page';
import { Text } from '@/ui/Text';
import { Button } from '@/ui/Button';
import { EmptyState, Loading } from '@/ui/Feedback';
import { Note } from '@/ui/Rows';
import { Check, ShoppingBag, WifiOff } from '@/ui/icons';
import { KitArt } from '@/features/shop/look';
import { Qty } from '@/features/shop/Qty';
import { useProducts } from '@/features/queries';
import { useCart } from '@/store/cart';
import { rupees } from '@/lib/specialty';
import { confirm } from '@/lib/haptics';
import { useTheme } from '@/theme/ThemeProvider';

export default function ProductPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { c } = useTheme();
  const q = useProducts();
  const { items, set, load } = useCart();
  useEffect(() => { void load(); }, [load]);
  const p = q.data?.items.find((x) => x.id === id);
  if (q.isLoading) return <Page title=""><Loading /></Page>;
  if (q.isError && !q.data) return <Page title="Store"><EmptyState icon={WifiOff} tone="error" title="The store couldn't load" body="Check your connection." action="Try again" onAction={() => void q.refetch()} /></Page>;
  if (!p) return <Page title="Store"><EmptyState icon={ShoppingBag} title="This is no longer sold" action="See the store" onAction={() => router.replace('/store')} /></Page>;
  const have = items[p.id] ?? 0;
  const bulk = p.category === 'Corporate';
  return (
    <Page title={p.name} intro={p.description} footer={
      bulk ? <Button label="Ask us about a bulk order" onPress={() => router.push('/settings/support')} />
        : have ? (
          <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}><Qty value={have} max={p.stock} name={p.name} onChange={(n) => set(p.id, n)} /><View style={{ flex: 1 }}><Button label="See basket" onPress={() => router.push('/store/checkout')} /></View></View>
        ) : <Button label={p.stock ? 'Add to basket' : 'Out of stock'} disabled={!p.stock} onPress={() => { set(p.id, 1); confirm(); }} />}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 18 }}>
        <KitArt category={p.category} size={128} count={have} />
        <View style={{ flex: 1 }}><Text variant="headline">{rupees(p.price)}</Text><Text variant="body" color="inkMuted">{p.stock ? (p.stock < 6 ? `Only ${p.stock} left` : 'In stock') : 'Out of stock'}</Text></View>
      </View>
      <Section title="In the box"><View style={{ gap: 10 }}>{p.contents.map((x) => <View key={x} style={{ flexDirection: 'row', gap: 10 }}><Check size={16} color={c.success} strokeWidth={2.6} style={{ marginTop: 3 }} /><Text variant="body" style={{ flex: 1 }}>{x}</Text></View>)}</View></Section>
      <Note>{p.category === 'Postpartum' ? 'For comfort and support only. If feeding hurts or you feel low, please talk to someone from Consult.' : 'For comfort and support only. This is not a treatment. If something keeps troubling you, talk to a doctor.'}</Note>
    </Page>
  );
}
