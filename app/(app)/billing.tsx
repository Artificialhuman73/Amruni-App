import { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { Page, Section } from '@/ui/Page';
import { Text } from '@/ui/Text';
import { Card, Group } from '@/ui/Surface';
import { Button } from '@/ui/Button';
import { Sheet } from '@/ui/Sheet';
import { EmptyState, Skeleton } from '@/ui/Feedback';
import { LinkRow, Pair } from '@/ui/Rows';
import { ClipboardList, Package, Receipt, Sparkles, Stethoscope, WifiOff } from '@/ui/icons';
import { useAppointments, usePurchases, useSubscription } from '@/features/queries';
import type { Purchase } from '@/services/endpoints';
import { planName } from '@/data/plans';
import { doctorName } from '@/lib/appointments';
import { sharePdf, table } from '@/lib/pdf';
import { useSnackbar } from '@/ui/Snackbar';
import { useApp } from '@/store/app';
import { useOpenPayments } from '@/lib/unfinished';
import { rupees } from '@/lib/specialty';
import { fmt, dayFrom } from '@/lib/dates';

const long = (iso: string) => fmt(dayFrom(iso), { day: 'numeric', month: 'short', year: 'numeric' });
const STATE: Record<string, string> = { placed: 'Order received', shipped: 'On its way', delivered: 'Delivered' };

export default function Billing() {
  const router = useRouter();
  const snack = useSnackbar();
  const name = useApp((s) => s.user.name);
  const plan = useSubscription(); const bought = usePurchases(); const visits = useAppointments();
  const [open, setOpen] = useState<Purchase | null>(null);
  const [busy, setBusy] = useState(false);
  const unsettled = useOpenPayments();
  const consults = (visits.data ?? []).filter((a) => a.status !== 'pending_payment' && a.amount > 0);
  const loading = bought.isLoading || visits.isLoading;
  const failed = (bought.isError && !bought.data) || (visits.isError && !visits.data);
  const none = !loading && !failed && !bought.data?.length && !consults.length;
  const invoice = async (p: Purchase) => {
    setBusy(true);
    try {
      const rows: [string, string][] = [['Invoice', p.invoiceNo ?? p.id], ['Date', long(p.paidAt ?? p.createdAt)], ['Billed to', p.detail?.address.name ?? name ?? '']];
      const items = p.detail?.items.map((i): [string, string] => [`${i.name} × ${i.qty}`, rupees(i.price * i.qty)]) ?? [[p.title, rupees(p.amount)] as [string, string]];
      await sharePdf(`Amruni ${p.invoiceNo ?? 'invoice'}`, `<h1>Invoice</h1>${table(rows)}<h2>Items</h2>${table([...items, ['Total paid', rupees(p.amount)]])}`);
    } catch { snack.show('The invoice could not be made. Please try again.'); } finally { setBusy(false); }
  };
  return (
    <Page title="Plan and payments" onRefresh={() => Promise.all([plan.refetch(), bought.refetch(), visits.refetch()])}>
      <Card padded={18}>
        <Text variant="bodySm" color="inkMuted">Your plan</Text>
        {plan.data ? <Text variant="title" style={{ marginTop: 2 }}>{planName(plan.data.planId)}</Text> : plan.isError ? <Text variant="body" style={{ marginTop: 2 }}>We couldn't check your plan. If you have paid, it is safe.</Text> : <View style={{ marginTop: 6 }}><Skeleton h={24} r={8} /></View>}
        {plan.data?.endsOn ? <Text variant="body" color="inkMuted" style={{ marginTop: 2 }}>{`Until ${long(plan.data.endsOn)}. It does not renew by itself.`}</Text> : null}
        <View style={{ marginTop: 14 }}>{!plan.data && plan.isError ? <Button label="Try again" variant="tonal" size="md" loading={plan.isFetching} onPress={() => void plan.refetch()} /> : <Button label={plan.data?.planId === 'free' || !plan.data ? 'See plans' : 'Change plan'} variant="tonal" size="md" onPress={() => router.push('/plans')} />}</View>
      </Card>
      {unsettled.list.map((u) => (
        <Card key={u.payment.paymentId} padded={16}>
          <Text variant="titleSm">{u.stuck ? 'A payment needs the clinic' : 'A payment is still being confirmed'}</Text>
          <Text variant="body" color="inkMuted" style={{ marginTop: 4 }}>{u.stuck ? `${rupees(u.payment.amount)} was taken for ${u.what}, but it could not be matched. Give the clinic this number.` : `${rupees(u.payment.amount)} for ${u.what}. We try again whenever there is a signal.`}</Text>
          <Text variant="body" weight="bold" selectable style={{ marginTop: 8 }}>{u.settled.providerPaymentId}</Text>
          {u.stuck ? <View style={{ gap: 6, marginTop: 14 }}><Button label="Write to the clinic" size="md" onPress={() => router.push('/settings/support')} /><Button label="This has been sorted out" variant="text" size="sm" onPress={() => void unsettled.sorted(u.payment.paymentId)} /></View> : null}
        </Card>
      ))}
      {loading ? <Skeleton h={140} r={18} /> : failed ? <EmptyState icon={WifiOff} tone="error" title={bought.data || visits.data ? 'Some payments couldn\'t load' : 'Payments couldn\'t load'} body="Check your connection." action="Try again" onAction={() => { void bought.refetch(); void visits.refetch(); }} /> : null}
      {none ? <EmptyState icon={Receipt} title="Nothing paid yet" body="Consultations, orders and programs show up here with their receipts." /> : null}
      {bought.data?.length ? (
        <Section title="Orders and programs"><Group>{bought.data.map((p, i) => <LinkRow key={p.id} icon={p.kind === 'order' ? Package : p.kind === 'plan' ? Sparkles : ClipboardList} title={p.title} value={`${long(p.paidAt ?? p.createdAt)} · ${rupees(p.amount)}${p.fulfilment ? ` · ${STATE[p.fulfilment] ?? p.fulfilment}` : ''}`} onPress={() => setOpen(p)} last={i === bought.data!.length - 1} />)}</Group></Section>
      ) : null}
      {consults.length ? (
        <Section title="Consultations"><Group>{consults.map((a, i) => <LinkRow key={a.appointmentId} icon={Stethoscope} title={doctorName(a)} value={`${long(a.date || a.createdAt)} · ${rupees(a.amount)}${a.status === 'cancelled' ? ' · Cancelled' : ''}`} onPress={() => router.push({ pathname: '/receipt/[id]', params: { id: a.appointmentId } })} last={i === consults.length - 1} />)}</Group></Section>
      ) : null}
      <Sheet visible={!!open} onClose={() => setOpen(null)} title={open?.title ?? ''} footer={open && open.amount > 0 ? <Button label="Share invoice" loading={busy} onPress={() => invoice(open)} /> : undefined}>
        {open ? (
          <View style={{ gap: 4 }}>
            <Pair label="Paid" value={rupees(open.amount)} strong /><Pair label="On" value={long(open.paidAt ?? open.createdAt)} />{open.invoiceNo ? <Pair label="Invoice" value={open.invoiceNo} /> : null}
            {open.fulfilment ? <Pair label="Order" value={STATE[open.fulfilment] ?? open.fulfilment} /> : null}
            {open.detail?.items.map((x) => <Pair key={x.productId} label={`${x.name} × ${x.qty}`} value={rupees(x.price * x.qty)} />)}
            {open.detail ? <Pair label="Going to" value={[open.detail.address.name, open.detail.address.line, open.detail.address.city, open.detail.address.pin].join(', ')} /> : null}
          </View>
        ) : null}
      </Sheet>
    </Page>
  );
}
