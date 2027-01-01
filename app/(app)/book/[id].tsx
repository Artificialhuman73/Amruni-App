import { useRef, useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Screen, AppBar } from '@/ui/Screen';
import { Text } from '@/ui/Text';
import { Card, Avatar, SectionLabel } from '@/ui/Surface';
import { Field, Switch } from '@/ui/Controls';
import { Button } from '@/ui/Button';
import { EmptyState, Loading } from '@/ui/Feedback';
import { WifiOff } from '@/ui/icons';
import { useSnackbar } from '@/ui/Snackbar';
import { useTheme } from '@/theme/ThemeProvider';
import { ShareChooser } from '@/features/consult/ShareChooser';
import { PaymentSheet } from '@/features/consult/PaymentSheet';
import { choicesOf, retry } from '@/features/consult/hold';
import { useConsentGate } from '@/features/consent/ConsentGate';
import { useHistory, useInsurance, qk } from '@/features/queries';
import { bookingApi, doctorApi, type Appointment, type Payment, type ShareChoice } from '@/services/endpoints';
import { apiError, statusOf } from '@/services/http';
import { chatNumber, prettyPhone } from '@/lib/phone';
import { finishPaid, PaidError, type Settled } from '@/lib/unfinished';
import { useApp } from '@/store/app';
import { useWho } from '@/lib/who';
import { fmt } from '@/lib/dates';
import { rupees, specLabel } from '@/lib/specialty';
import { warn } from '@/lib/haptics';

/**
 * Book and pay. The order matters:
 *   consent (first time only) → hold the slot → pay → confirm → meeting link.
 * A booking is created once and reused if payment is cancelled and retried with nothing changed, so
 * a second tap, a slow network or a dismissed payment sheet can never create a
 * duplicate appointment (SRS NFR-009). The server holds the slot for ~10 minutes.
 */
export default function Book() {
  const who = useWho();
  const { id, mode: modeParam, slotId } = useLocalSearchParams<{ id: string; mode?: string; slotId?: string }>();
  const mode = modeParam === 'chat' ? 'chat' : 'video';
  const router = useRouter();
  const { c } = useTheme();
  const qc = useQueryClient();
  const snack = useSnackbar();
  const { user, phone } = useApp();
  const gate = useConsentGate('teleconsultation');
  const history = useHistory();
  const insurance = useInsurance();

  const doc = useQuery({ queryKey: ['doctor', id], queryFn: () => doctorApi.get(id) });
  const slots = useQuery({ queryKey: ['slots', id], queryFn: () => doctorApi.slots(id) });
  const slot = slots.data?.find((s) => s.id === slotId);

  const [reason, setReason] = useState('');
  const [share, setShare] = useState<ShareChoice>({ mode: 'all', categories: [], documentIds: [] });
  const [anonymous, setAnonymous] = useState(useApp.getState().settings.anonymousMode);
  const [busy, setBusy] = useState(false);
  const [paying, setPaying] = useState<Payment | null>(null);
  const pending = useRef<{ appointmentId: string; payment: Payment; settled?: Settled; choices: string; at: number } | null>(null);

  const d = doc.data;
  if (!d && doc.isError) return <Screen><AppBar /><EmptyState icon={WifiOff} tone="error" title="This page couldn't load" body="Nothing was booked. Check your connection." action="Try again" onAction={() => void doc.refetch()} /></Screen>;
  if (!d) return <Screen><AppBar /><Loading /></Screen>;

  const amount = mode === 'video' ? slot?.price ?? d.videoFee : d.chatFee;
  const mental = d.specialty === 'Mental Health';
  const hidden = mental && anonymous;
  const effectiveShare: ShareChoice = hidden ? { mode: 'none' } : share;
  const ready = reason.trim().length >= 3 && (mode === 'chat' ? !!chatNumber(d) : !!slot);

  const finish = async (appointmentId: string) => {
    const testing = pending.current?.payment.provider === 'mock' && amount > 0;
    const { payment, settled } = pending.current!;
    let appt: Appointment;
    if (settled) {
      try { appt = await finishPaid<Appointment>({ kind: 'visit', what: `your appointment with ${d.name}`, payment, settled }); }
      catch (e) { if (e instanceof PaidError && e.stuck) { pending.current = null; router.replace('/billing'); } throw e; }
    } else appt = await bookingApi.confirmPayment(payment.paymentId);
    await qc.invalidateQueries({ queryKey: qk.appointments });
    pending.current = null;
    if (testing) snack.show('Test payment. No money was taken.');
    router.replace({ pathname: '/booked/[id]', params: { id: appt.appointmentId ?? appointmentId } });
  };

  const pay = async () => {
    if (busy) return;
    if (!(await gate.ensure())) return;
    setBusy(true);
    try {
      const choices = choicesOf({ reason, anonymous: hidden, share: effectiveShare });
      const old = pending.current;
      if (old && !old.settled) {
        // She may have turned on anonymous, or decided to share less, before trying again.
        const next = retry(old, choices, Date.now());
        if (next === 'swap') await bookingApi.cancel(old.appointmentId);
        if (next !== 'keep') pending.current = null;
      }
      if (!pending.current) {
        const res = await bookingApi.create({
          mode, slotId: mode === 'video' ? slot!.id : undefined, doctorId: mode === 'chat' ? d.id : undefined,
          reason: reason.trim(), anonymous: hidden, historyShare: effectiveShare,
        });
        pending.current = { appointmentId: res.appointmentId, payment: res.payment, choices, at: Date.now() };
      }
      const { appointmentId, payment, settled } = pending.current;
      if (settled) { await finish(appointmentId); return; }
      if (payment.provider === 'razorpay') { setPaying(payment); setBusy(false); return; }
      await finish(appointmentId);
    } catch (e) {
      warn();
      if (e instanceof PaidError) snack.show(e.message);
      else if (statusOf(e) === 409) { pending.current = null; snack.show(apiError(e, 'That slot was just taken. Please pick another.')); router.back(); }
      else snack.show(apiError(e, 'We could not complete the booking. You have not been charged.'));
      setBusy(false);
    }
  };

  return (
    <Screen footer={<Button label={amount > 0 ? `Pay ${rupees(amount)} and book` : 'Book free session'} onPress={pay} loading={busy} disabled={!ready} />}>
      <AppBar title="Book appointment" />
      {mode === 'chat' && !chatNumber(d) ? <Text variant="body" color="alert">Chat is unavailable. Choose a video appointment.</Text> : null}
      <View style={{ gap: 20, paddingTop: 8 }}>
        <Card padded={16}>
          <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
            <Avatar name={d.name} size={48} />
            <View style={{ flex: 1 }}>
              <Text variant="titleSm">{d.name}</Text>
              <Text variant="bodySm" color="inkMuted">{specLabel(d.specialty)} · {mode === 'chat' ? 'Instant chat' : 'Video'}</Text>
            </View>
            <Text variant="title">{rupees(amount)}</Text>
          </View>
          {slot ? <Text variant="label" weight="semi" style={{ marginTop: 12 }}>{fmt(slot.date, { weekday: 'long', day: 'numeric', month: 'long' })} · {slot.time.toLowerCase()}</Text> : null}
        </Card>

        <Field label="Reason for visit" value={reason} onChangeText={setReason} multiline placeholder={mental ? 'e.g. trouble sleeping, worry, low mood…' : who.cycles ? 'e.g. general check-up, menstrual cramps, bloating…' : 'e.g. general check-up, poor sleep, stomach trouble…'} hint="A sentence is enough. Only your doctor sees this." />

        {mental ? (
          <Card padded={14}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ flex: 1 }}>
                <Text variant="body" weight="bold">Book anonymously</Text>
                <Text variant="bodySm" color="inkSubtle">The counsellor sees a nickname, not your name or number. Nothing from your record is shared.</Text>
              </View>
              <Switch label="Book anonymously" value={anonymous} onChange={setAnonymous} />
            </View>
          </Card>
        ) : null}

        {!hidden ? (
          <View style={{ gap: 10 }}>
            <SectionLabel>What {d.name} will see</SectionLabel>
            <ShareChooser value={share} onChange={setShare} history={history.data} doctorName={d.name} />
          </View>
        ) : null}

        {mode === 'video' && !slot && !slots.isLoading ? (
          <Card tint={c.warningBg} borderColor={c.warningBorder} padded={14}>
            <Text variant="body" style={{ color: c.warningInk }}>{slots.isError ? "We couldn't check this time. Check your connection." : 'That time is no longer free. Please pick another.'}</Text>
            <View style={{ marginTop: 10 }}>{slots.isError ? <Button label="Try again" variant="tonal" size="sm" onPress={() => void slots.refetch()} /> : <Button label="Pick another time" variant="tonal" size="sm" onPress={() => router.back()} />}</View>
          </Card>
        ) : null}

        {!insurance.data && !insurance.isLoading ? (
          <Card tint={c.warningBg} borderColor={c.warningBorder} padded={14} onPress={() => router.push('/insurance')} label="Add insurance">
            <Text variant="bodySm" style={{ color: c.warningInk }}>Add your insurance once and every consultation receipt comes claim-ready. Not needed to book. <Text variant="bodySm" weight="bold" style={{ color: c.warningInk }}>Add it</Text></Text>
          </Card>
        ) : null}

        <Text variant="bodySm" color="inkSubtle">
          {mode === 'chat' ? 'You connect on WhatsApp straight after booking.' : 'We hold your time for 10 minutes. Your video link is made as soon as the booking is complete.'}
          {hidden ? ' The counsellor sees a nickname.' : ` Booked as ${user.name || 'you'}${phone ? `, ${prettyPhone(phone)}` : ''}.`}
        </Text>
      </View>

      <PaymentSheet
        visible={!!paying}
        payment={paying}
        name={user.name ?? ''}
        phone={phone ?? ''}
        onPaid={async (r) => { const p = paying!; setPaying(null); setBusy(true); if (pending.current) pending.current.settled = r; try { await finish(p.appointmentId); } catch (e) { warn(); snack.show(e instanceof PaidError ? e.message : apiError(e)); setBusy(false); } }}
        onClose={(why) => { setPaying(null); if (why) snack.show(why); }}
      />
      {gate.sheet}
    </Screen>
  );
}
