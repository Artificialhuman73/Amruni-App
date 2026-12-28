import { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Page } from '@/ui/Page';
import { Text } from '@/ui/Text';
import { Card } from '@/ui/Surface';
import { Button } from '@/ui/Button';
import { Chip } from '@/ui/Controls';
import { EmptyState, Skeleton } from '@/ui/Feedback';
import { Note } from '@/ui/Rows';
import { ShoppingBag, WifiOff } from '@/ui/icons';
import { KitArt } from '@/features/shop/look';
import { useProducts } from '@/features/queries';
import { useCart, useCartCount } from '@/store/cart';
import { rupees } from '@/lib/specialty';
import { GUTTER } from '@/theme/tokens';
import { useWho } from '@/lib/who';

const CYCLE = new Set(['Period care', 'Menopause', 'Postpartum']);
export default function Store() {
  const router = useRouter();
  const who = useWho();
  const q = useProducts();
  const load = useCart((s) => s.load);
  const count = useCartCount();
  const [cat, setCat] = useState('All');
  useEffect(() => { void load(); }, [load]);
  // Period, menopause and new mother kits are only for people they apply to.
  const all = (q.data?.items ?? []).filter((p) => who.cycles || !CYCLE.has(p.category));
  const cats = ['All', ...new Set(all.map((p) => p.category))];
  const shown = cat === 'All' ? all : all.filter((p) => p.category === cat);
  return (
    <Page title="Wellness store" intro="Kits that make hard days a little easier. They support you, and do not treat or cure anything."
      onRefresh={() => q.refetch()} footer={count ? <Button label={`See basket (${count})`} icon={ShoppingBag} onPress={() => router.push('/store/checkout')} /> : undefined}>
      {q.isLoading ? [0, 1, 2].map((i) => <Skeleton key={i} h={108} r={18} />) : q.isError && !q.data ? <EmptyState icon={WifiOff} tone="error" title="The store couldn't load" body="Check your connection." action="Try again" onAction={() => q.refetch()} />
        : !q.data?.live || !all.length ? <EmptyState icon={ShoppingBag} title="The store opens soon" body={who.cycles ? 'Period, menopause, new mother and calm kits are being put together.' : 'Kits for calm and rest are being put together.'} /> : (
          <>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -GUTTER, marginVertical: -4 }} contentContainerStyle={{ paddingHorizontal: GUTTER, paddingVertical: 4, gap: 8 }}>
              {cats.map((x) => <Chip key={x} kind="filter" label={x} selected={cat === x} onPress={() => setCat(x)} />)}
            </ScrollView>
            <View style={{ gap: 12 }}>
              {shown.map((p, i) => (
                <Animated.View key={p.id} entering={FadeInDown.delay(Math.min(i, 5) * 40).duration(320)}>
                  <Card padded={14} onPress={() => router.push({ pathname: '/store/[id]', params: { id: p.id } })} label={`${p.name}, ${rupees(p.price)}${p.stock ? '' : ', out of stock'}`}>
                    <View style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
                      <KitArt category={p.category} />
                      <View style={{ flex: 1, gap: 2 }}>
                        <Text variant="titleSm">{p.name}</Text><Text variant="bodySm" color="inkMuted">{p.description}</Text>
                        <Text variant="body" weight="bold" color={p.stock ? 'ink' : 'inkMuted'} style={{ marginTop: 4 }}>{p.stock ? rupees(p.price) : 'Out of stock'}</Text>
                      </View>
                    </View>
                  </Card>
                </Animated.View>
              ))}
            </View>
            {who.cycles ? <Note>Leaking urine that does not settle is worth a gynaecologist, a urologist or a pelvic-floor physiotherapist. It is common and it can be treated.</Note> : null}
          </>
        )}
    </Page>
  );
}
