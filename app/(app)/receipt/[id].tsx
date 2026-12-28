import { Share, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { Screen, AppBar } from '@/ui/Screen';
import { Text } from '@/ui/Text';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Surface';
import { EmptyState, Loading } from '@/ui/Feedback';
import { CircleAlert, Receipt } from '@/ui/icons';
import { useTheme } from '@/theme/ThemeProvider';
import { insuranceApi } from '@/services/endpoints';

/**
 * A claim-ready receipt: practitioner, qualification, diagnosis, date, amount
 * and, when she has added one, her policy. Amruni does not bill the insurer;
 * she sends this to hers. The full policy number appears only here, because a
 * claim needs it.
 */
const FIELDS: [string, string][] = [
  ['receiptNo', 'Receipt'], ['practitioner', 'Practitioner'], ['qualification', 'Qualification'], ['discipline', 'Discipline'],
  ['registeredIn', 'Registered in'], ['date', 'Date'], ['time', 'Time'], ['mode', 'Mode'], ['reason', 'Reason given'],
  ['diagnosis', 'Diagnosis'], ['followUp', 'Follow-up'], ['amount', 'Amount'], ['status', 'Status'], ['paidOn', 'Paid on'],
  ['reference', 'Reference'], ['country', 'Country of residence'],
];

export default function ReceiptScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { c } = useTheme();
  const q = useQuery({ queryKey: ['receipt', id], queryFn: () => insuranceApi.receipt(id), retry: 0 });
  const r = q.data as Record<string, unknown> | undefined;

  if (q.isLoading) return <Screen><AppBar title="Claim receipt" /><Loading /></Screen>;
  if (!r) return <Screen><AppBar title="Claim receipt" /><EmptyState icon={CircleAlert} title="No receipt for this consultation" body="A receipt is made once a consultation is paid for." action="Back" onAction={() => router.back()} /></Screen>;

  const rows = FIELDS.map(([k, label]) => [label, r[k]] as const).filter(([, v]) => v !== undefined && v !== null && v !== '');
  const policy = (r.policy ?? null) as Record<string, string> | null;
  const text = [
    `Amruni receipt ${String(r.receiptNo ?? '')}`,
    ...rows.map(([l, v]) => `${l}: ${String(v)}`),
    policy ? `Policy: ${Object.values(policy).filter(Boolean).join(' · ')}` : '',
  ].filter(Boolean).join('\n');

  return (
    <Screen footer={<Button label="Send to my insurer" onPress={() => Share.share({ title: 'Amruni receipt', message: text })} icon={Receipt} />}>
      <AppBar title="Claim receipt" />
      <View style={{ gap: 12, paddingTop: 4 }}>
        <Card padded={16}>
          {rows.map(([label, value], i) => (
            <View key={label} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 16, paddingVertical: 7, borderTopWidth: i ? 1 : 0, borderTopColor: c.divider }}>
              <Text variant="bodySm" color="inkSubtle">{label}</Text>
              <Text variant="bodySm" weight="semi" align="right" style={{ flex: 1 }}>{label === 'Amount' ? `₹${String(value)}` : String(value)}</Text>
            </View>
          ))}
        </Card>
        {policy ? (
          <Card padded={16} tint={c.warningBg} borderColor={c.warningBorder}>
            <Text variant="label" weight="bold" style={{ color: c.warningInk }}>Policy</Text>
            {Object.entries(policy).filter(([, v]) => v).map(([k, v]) => <Text key={k} variant="bodySm" style={{ color: c.warningInk, marginTop: 3 }}>{k}: {String(v)}</Text>)}
            <Text variant="labelSm" weight="regular" style={{ color: c.warningInk, marginTop: 8 }}>Your full policy number is on this page because a claim needs it. Take care where you share it.</Text>
          </Card>
        ) : (
          <Card padded={16} onPress={() => router.push('/insurance')} label="Add insurance">
            <Text variant="body" weight="bold">No policy on file</Text>
            <Text variant="bodySm" color="inkMuted" style={{ marginTop: 4 }}>This receipt is complete as proof of payment. Add your insurance and future receipts will also carry your policy details, which is what most insurers ask for.</Text>
            <Text variant="label" weight="bold" color="brand" style={{ marginTop: 8 }}>Add insurance</Text>
          </Card>
        )}
      </View>
    </Screen>
  );
}
