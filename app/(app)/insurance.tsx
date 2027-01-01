import { useState } from 'react';
import { View } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { Page, Section } from '@/ui/Page';
import { Text } from '@/ui/Text';
import { Card } from '@/ui/Surface';
import { Chip, Field } from '@/ui/Controls';
import { ChoiceRow } from '@/ui/Choice';
import { Button } from '@/ui/Button';
import { EmptyState, Loading } from '@/ui/Feedback';
import { WifiOff } from '@/ui/icons';
import { Note, Pair } from '@/ui/Rows';
import { DatePick } from '@/ui/Picks';
import { useSnackbar } from '@/ui/Snackbar';
import { insuranceApi, type PayerType, type Policy } from '@/services/endpoints';
import { apiError } from '@/services/http';
import { qk, useInsurance } from '@/features/queries';
import { addDays, fmt, today } from '@/lib/dates';
import { confirm } from '@/lib/haptics';

const COUNTRIES: [string, string][] = [['IN', 'India'], ['AE', 'UAE'], ['US', 'United States'], ['GB', 'United Kingdom'], ['CA', 'Canada'], ['AU', 'Australia'], ['SG', 'Singapore'], ['OTHER', 'Somewhere else']];
const PAYERS: { id: PayerType; label: string; desc: string }[] = [
  { id: 'private', label: 'Private insurance', desc: 'A policy you or your family bought' },
  { id: 'employer', label: 'Through work', desc: 'Employer or group cover' },
  { id: 'government', label: 'Government scheme', desc: 'Ayushman Bharat, CGHS, ESIC and similar' },
  { id: 'self', label: 'I pay myself', desc: 'Receipts only, no claim' },
];
const countryName = (c?: string) => COUNTRIES.find((x) => x[0] === c)?.[1] ?? c ?? '';

/** Reimbursement, not cashless, and the page says so: Amruni never bills an insurer. */
export default function Insurance() {
  const q = useInsurance();
  const [editing, setEditing] = useState(false);
  if (q.isLoading) return <Page title="Insurance"><Loading /></Page>;
  if (q.isError && !q.data) return <Page title="Insurance"><EmptyState icon={WifiOff} tone="error" title="Your insurance couldn't load" body="Nothing has changed. Check your connection." action="Try again" onAction={() => void q.refetch()} /></Page>;
  if (q.data && !editing) return <Saved policy={q.data} onEdit={() => setEditing(true)} />;
  return <Editor key={q.data?.policyNumber ?? 'new'} policy={q.data ?? null} onDone={() => setEditing(false)} />;
}

function Saved({ policy: p, onEdit }: { policy: Policy; onEdit: () => void }) {
  const qc = useQueryClient();
  const snack = useSnackbar();
  const lapsed = !!p.validTill && p.validTill < today();
  const back = async () => { try { await insuranceApi.save(p); await Promise.all([qc.invalidateQueries({ queryKey: qk.insurance }), qc.invalidateQueries({ queryKey: ['receipt'] })]); } catch (e) { snack.show(apiError(e)); } };
  const remove = async () => { try { await insuranceApi.remove(); await Promise.all([qc.invalidateQueries({ queryKey: qk.insurance }), qc.invalidateQueries({ queryKey: ['receipt'] })]); snack.show('Insurance removed.', { label: 'Undo', onPress: () => void back() }); } catch (e) { snack.show(apiError(e)); } };
  return (
    <Page title="Insurance">
      {lapsed ? <Note tone="warning">{`This policy ended on ${fmt(p.validTill!, { day: 'numeric', month: 'long', year: 'numeric' })}. Add the new one so your receipts stay right.`}</Note> : null}
      <Card padded={16}>
        <Text variant="titleSm" style={{ marginBottom: 6 }}>{p.insurer || PAYERS.find((x) => x.id === p.payerType)?.label}</Text>
        <Pair label="Plan" value={p.planName} /><Pair label="Policy number" value={p.policyNumber} /><Pair label="Member ID" value={p.memberId} /><Pair label="Group number" value={p.groupNumber} />
        <Pair label="TPA" value={p.tpa} /><Pair label="Policy holder" value={p.policyHolder} /><Pair label="Country" value={countryName(p.country)} /><Pair label="Valid until" value={p.validTill ? fmt(p.validTill, { day: 'numeric', month: 'short', year: 'numeric' }) : null} />
      </Card>
      <Note>You pay for the consultation, then send your receipt to the insurer. Each receipt already carries these details.</Note>
      <Button label="Edit" variant="tonal" size="md" onPress={onEdit} />
      <Button label="Remove" variant="text" size="sm" onPress={remove} />
    </Page>
  );
}

function Editor({ policy, onDone }: { policy: Policy | null; onDone: () => void }) {
  const qc = useQueryClient();
  const snack = useSnackbar();
  const [p, setP] = useState<Partial<Policy>>(policy ?? { country: 'IN', relationship: 'Myself' });
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const set = (x: Partial<Policy>) => setP((v) => x.payerType === 'self' ? { country: v.country, payerType: 'self' } : { ...v, ...x, ...(x.relationship === 'Myself' ? { policyHolder: undefined } : {}) });
  const t = p.payerType;
  const need = t === 'government' ? ['insurer', 'memberId'] as const : t === 'self' || !t ? [] as const : ['insurer', 'policyNumber'] as const;
  const miss = (k: 'insurer' | 'memberId' | 'policyNumber') => (tried && (need as readonly string[]).includes(k) && !p[k]?.trim() ? 'Needed for a claim.' : null);
  const save = async () => {
    setTried(true);
    if (!t || need.some((k) => !p[k]?.trim())) return;
    setBusy(true);
    try { await insuranceApi.save(p as Policy); await Promise.all([qc.invalidateQueries({ queryKey: qk.insurance }), qc.invalidateQueries({ queryKey: ['receipt'] })]); confirm(); snack.show('Insurance saved.'); onDone(); }
    catch (e) { snack.show(apiError(e)); } finally { setBusy(false); }
  };
  return (
    <Page title="Insurance" intro="Add it once and every receipt comes ready for a claim. Amruni does not bill insurers: you pay, then claim it back." footer={<Button label="Save" onPress={save} loading={busy} disabled={!t} />}>
      <Section title="Where do you live?"><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{COUNTRIES.map(([id, label]) => <Chip key={id} label={label} selected={p.country === id} onPress={() => set({ country: id })} />)}</View></Section>
      <Section title="Who covers your care?"><View style={{ gap: 8 }}>{PAYERS.map((x) => <ChoiceRow key={x.id} label={x.label} desc={x.desc} selected={t === x.id} onPress={() => set({ payerType: x.id })} />)}</View></Section>
      {t && t !== 'self' ? (
        <Section title="Policy details">
          <Field label={t === 'government' ? 'Scheme' : 'Insurer'} value={p.insurer ?? ''} onChangeText={(insurer) => set({ insurer })} error={miss('insurer')} />
          {t !== 'government' ? <Field label="Policy number" value={p.policyNumber ?? ''} onChangeText={(policyNumber) => set({ policyNumber })} error={miss('policyNumber')} autoCapitalize="characters" hint="As printed on your card" /> : null}
          <Field label={t === 'government' ? 'Member ID' : 'Member ID (optional)'} value={p.memberId ?? ''} onChangeText={(memberId) => set({ memberId })} error={miss('memberId')} autoCapitalize="characters" />
          <Field label="Plan name (optional)" value={p.planName ?? ''} onChangeText={(planName) => set({ planName })} />
          {t === 'employer' ? <Field label="Group number (optional)" value={p.groupNumber ?? ''} onChangeText={(groupNumber) => set({ groupNumber })} /> : null}
          {p.country === 'IN' && t !== 'government' ? <Field label="TPA (optional)" value={p.tpa ?? ''} onChangeText={(tpa) => set({ tpa })} hint="The company that handles claims, if your card names one" /> : null}
          <View style={{ gap: 8 }}><Text variant="label" weight="bold">Whose policy is it?</Text><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{['Myself', 'Spouse', 'Parent', 'Child'].map((r) => <Chip key={r} label={r} selected={p.relationship === r} onPress={() => set({ relationship: r })} />)}</View></View>
          {p.relationship && p.relationship !== 'Myself' ? <Field label="Policy holder's full name" value={p.policyHolder ?? ''} onChangeText={(policyHolder) => set({ policyHolder })} autoCapitalize="words" /> : null}
          <View style={{ gap: 8 }}><Text variant="label" weight="bold">Valid until (optional)</Text><DatePick name="Valid until" value={p.validTill ?? ''} onChange={(validTill) => set({ validTill: validTill || undefined })} from={addDays(today(), -365)} to={addDays(today(), 3650)} rest={addDays(today(), 365)} /></View>
        </Section>
      ) : null}
    </Page>
  );
}
