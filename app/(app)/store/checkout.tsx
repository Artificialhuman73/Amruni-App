import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Page, Section } from '@/ui/Page';
import { Text } from '@/ui/Text';
import { Card, Divider } from '@/ui/Surface';
import { Button } from '@/ui/Button';
import { BloomTick } from '@/ui/BloomTick';
import { Field } from '@/ui/Controls';
import { EmptyState, Loading } from '@/ui/Feedback';
import { Pair } from '@/ui/Rows';
import { ShoppingBag, WifiOff } from '@/ui/icons';
import { Qty } from '@/features/shop/Qty';
import { KitArt } from '@/features/shop/look';
import { STORE_ORDER } from '@/lib/unfinished';
import { useCheckout } from '@/features/shop/useCheckout';
import { useProducts } from '@/features/queries';
import { shopApi, type Address, type Purchase } from '@/services/endpoints';
import { isDialable, prettyPhone } from '@/lib/phone';
import { rupees } from '@/lib/specialty';
import { useCart } from '@/store/cart';
import { useApp } from '@/store/app';
import { warn } from '@/lib/haptics';

export default function Checkout() {
  const router = useRouter();
  const q = useProducts();
  const { items, set, load } = useCart();
  const { user, phone, profile, patchProfile } = useApp();
  const [a, setA] = useState<Address>({ name: user.name ?? '', phone: phone ?? '', line: profile.address ?? '', city: profile.city ?? '', pin: '' });
  const [tried, setTried] = useState(false);
  const [done, setDone] = useState<Purchase | null>(null);
  const { pay, busy, sheet } = useCheckout(STORE_ORDER, setDone, items, true);
  useEffect(() => { void load(); }, [load]);
  const lines = (q.data?.items ?? []).filter((p) => items[p.id]).map((p) => ({ p, qty: items[p.id] }));
  const total = lines.reduce((n, l) => n + l.p.price * l.qty, 0);
  const wrong = {
    name: a.name.trim().length < 2 ? 'Who should we deliver to?' : undefined, phone: !isDialable(a.phone) ? 'Enter a number the courier can call.' : undefined,
    line: a.line.trim().length < 5 ? 'House, street and area.' : undefined, city: a.city.trim().length < 2 ? 'Enter your city.' : undefined, pin: !/^[1-9]\d{5}$/.test(a.pin) ? 'Six digits.' : undefined,
  };
  const e = (k: keyof Address) => (tried ? wrong[k] : undefined);
  const field = (k: keyof Address) => ({ value: a[k], onChangeText: (v: string) => setA({ ...a, [k]: k === 'pin' ? v.replace(/\D/g, '').slice(0, 6) : v }), error: e(k) });
  const go = () => {
    if (Object.values(wrong).some(Boolean)) { setTried(true); warn(); return; }
    const to = { ...a, name: a.name.trim(), line: a.line.trim(), city: a.city.trim() };
    if (!profile.address) patchProfile({ address: to.line, city: to.city });
    void pay(() => shopApi.order(lines.map((l) => ({ productId: l.p.id, qty: l.qty })), to));
  };

  if (done) return (
    <Page title="" footer={<Button label="Done" onPress={() => router.dismissTo('/store')} />}>
      <View style={{ alignItems: 'center' }}>
        <BloomTick label="Order received" />
        <Animated.View entering={FadeInDown.delay(900).duration(500)} style={{ alignItems: 'center', gap: 8, marginTop: 12 }}>
          <Text variant="headline" align="center" accessibilityRole="header">Order received</Text>
          <Text variant="body" align="center">{done.title}</Text>
          <Text variant="body" color="inkMuted" align="center">{`We will call ${prettyPhone(a.phone)} before we deliver.`}</Text>
          <Button label="See the invoice" variant="text" size="md" onPress={() => router.replace('/billing')} />
        </Animated.View>
      </View>
    </Page>
  );
  if (q.isLoading) return <Page title="Your basket"><Loading /></Page>;
  if (q.isError && !q.data) return <Page title="Your basket"><EmptyState icon={WifiOff} tone="error" title="The store couldn't load" body="Your basket is safe. Check your connection." action="Try again" onAction={() => void q.refetch()} /></Page>;
  if (!lines.length && !busy) return <Page title="Your basket"><EmptyState icon={ShoppingBag} title="Nothing here yet" action="See the store" onAction={() => router.dismissTo('/store')} />{sheet}</Page>;
  return (
    <Page title="Your basket" footer={<Button label={`Pay ${rupees(total)}`} loading={busy} onPress={go} />}>
      <Card padded={16}>
        {lines.map(({ p, qty }, i) => (
          <View key={p.id}>
            {i ? <View style={{ marginVertical: 12 }}><Divider /></View> : null}
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <KitArt category={p.category} size={48} />
              <View style={{ flex: 1 }}><Text variant="body" weight="bold">{p.name}</Text><Text variant="bodySm" color="inkMuted">{rupees(p.price * qty)}</Text></View>
              <Qty value={qty} max={p.stock} name={p.name} onChange={(n) => set(p.id, n)} />
            </View>
          </View>
        ))}
        <View style={{ marginTop: 14 }}><Divider /><View style={{ height: 8 }} /><Pair label="Total" value={rupees(total)} strong /></View>
      </Card>
      <Section title="Deliver to">
        <View style={{ gap: 14 }}>
          <Field label="Name" autoComplete="name" {...field('name')} />
          <Field label="Mobile" keyboardType="phone-pad" autoComplete="tel" {...field('phone')} />
          <Field label="Address" autoComplete="street-address" placeholder="House, street, area" {...field('line')} />
          <View style={{ flexDirection: 'row', gap: 12 }}><View style={{ flex: 1.4 }}><Field label="City" {...field('city')} /></View><View style={{ flex: 1 }}><Field label="PIN code" keyboardType="number-pad" autoComplete="postal-code" {...field('pin')} /></View></View>
        </View>
      </Section>
      {sheet}
    </Page>
  );
}
