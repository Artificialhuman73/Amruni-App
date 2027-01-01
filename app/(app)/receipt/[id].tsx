import { statusOf } from '@/services/http';
import { useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { Page, Section } from '@/ui/Page';
import { Text } from '@/ui/Text';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Surface';
import { EmptyState, Loading } from '@/ui/Feedback';
import { Note, Pair } from '@/ui/Rows';
import { CircleAlert, FileText, WifiOff } from '@/ui/icons';
import { useSnackbar } from '@/ui/Snackbar';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { motion } from '@/theme/tokens';
import { insuranceApi } from '@/services/endpoints';
import { para, sharePdf, table } from '@/lib/pdf';
import { fmt, dayFrom } from '@/lib/dates';
import { rupees, specLabel } from '@/lib/specialty';

const POLICY: [string, string][] = [['insurer', 'Insurer'], ['planName', 'Plan'], ['policyNumber', 'Policy number'], ['memberId', 'Member ID'], ['groupNumber', 'Group'], ['policyHolder', 'Policy holder'], ['relationship', 'Relationship'], ['validTill', 'Valid till'], ['tpa', 'TPA']];
const long = (d?: string | null) => (d ? fmt(dayFrom(d), { day: 'numeric', month: 'long', year: 'numeric' }) : null);
const STATUS: Record<string, string> = { paid: 'Paid', refund_due: 'Refund being arranged', /* Until the clinic's server is updated it also says this when nothing has been sent back yet. */ refunded: 'Refund being arranged', cancelled: 'Cancelled', free: 'No charge' };

/** Proof of a consultation. Amruni does not bill insurers; the person sends this to theirs. */
export default function ReceiptScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const snack = useSnackbar();
  const [busy, setBusy] = useState(false);
  const q = useQuery({ queryKey: ['receipt', id], queryFn: () => insuranceApi.receipt(id), retry: 0 });
  const r = q.data;
  if (!r && q.isError && statusOf(q.error) !== 404) return <Page title="Receipt"><EmptyState icon={WifiOff} tone="error" title="This receipt couldn't load" body="Check your connection." action="Try again" onAction={() => void q.refetch()} /></Page>;
  if (!r) return <Page title="Receipt">{q.isLoading ? <Loading /> : <EmptyState icon={CircleAlert} title="No receipt for this visit" body="A receipt is made once a consultation is booked and paid." action="Back" onAction={() => router.back()} />}</Page>;
  const { consultation: v, practitioner: w, payment: p } = r;
  const test = !!p.reference?.startsWith('order_mock');
  const pay: [string, string | null | undefined][] = [['Amount', rupees(p.amount)], ['Status', test ? 'Test payment, no money taken' : p.status ? STATUS[p.status] ?? p.status : null], ['Paid on', long(p.paidAt)], ['Reference', test ? null : p.reference], ['Receipt', r.receiptNo]];
  const visit: [string, string | null | undefined][] = [['For', r.patient.name ?? r.patient.note], ['With', w.name], ['Specialty', specLabel(w.specialty)], ['Date', long(v.date)], ['Time', v.time?.toLowerCase()], ['By', v.mode === 'chat' ? 'Chat' : 'Video'], ['Reason', v.reason], ['Diagnosis', v.diagnosis], ['Follow-up', long(v.followUp) ?? v.followUp]];
  const policy = r.policy && r.policy.payerType !== 'self' ? POLICY.filter(([k]) => k !== 'policyHolder' || r.policy?.relationship !== 'Myself').map(([k, l]) => [l, (r.policy as Record<string, string | undefined>)[k]] as [string, string | undefined]).filter(([, x]) => x) : [];
  const share = async () => {
    setBusy(true);
    try { await sharePdf(`Amruni receipt ${r.receiptNo}`, `<h1>Receipt</h1>${table(pay)}<h2>Consultation</h2>${table(visit)}${policy.length ? `<h2>Insurance</h2>${table(policy)}` : ''}${r.disclaimer ? para(r.disclaimer) : ''}`); }
    catch { snack.show('The PDF could not be made. Please try again.'); }
    finally { setBusy(false); }
  };
  return (
    <Page title="Receipt" footer={<Button label="Share as PDF" icon={FileText} loading={busy} onPress={share} />}>
      <Animated.View entering={FadeInDown.duration(motion.slow)}><Card padded={18}><Text variant="display">{rupees(p.amount)}</Text><View style={{ marginTop: 8 }}>{pay.slice(1).map(([l, x]) => <Pair key={l} label={l} value={x} />)}</View></Card></Animated.View>
      <Section title="Consultation"><Card padded={16}>{visit.map(([l, x]) => <Pair key={l} label={l} value={x} />)}</Card></Section>
      {policy.length ? <Section title="Insurance"><Card padded={16}>{policy.map(([l, x]) => <Pair key={l} label={l} value={x} />)}</Card><Note tone="warning">Your full policy number is here because a claim needs it. Take care where you share it.</Note></Section>
        : <Section title="Claiming on insurance?"><Text variant="body" color="inkMuted">Add your policy and it will be printed on this receipt.</Text><Button label="Add insurance" variant="tonal" size="md" onPress={() => router.push('/insurance')} /></Section>}
      {r.disclaimer ? <Note>{r.disclaimer}</Note> : null}
    </Page>
  );
}
