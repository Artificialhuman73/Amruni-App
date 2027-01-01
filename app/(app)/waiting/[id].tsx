import { useEffect, useRef, useState } from 'react';
import { Linking, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useKeepAwake } from 'expo-keep-awake';
import { Screen, AppBar } from '@/ui/Screen';
import { Text } from '@/ui/Text';
import { Button } from '@/ui/Button';
import { Avatar, Card } from '@/ui/Surface';
import { Sheet } from '@/ui/Sheet';
import { EmptyState, Loading } from '@/ui/Feedback';
import { Note, Pair } from '@/ui/Rows';
import { CircleAlert, MessageCircle, ShieldCheck, Video, WifiOff } from '@/ui/icons';
import { useTheme } from '@/theme/ThemeProvider';
import { useSnackbar } from '@/ui/Snackbar';
import { bookingApi, type Appointment, type Slot } from '@/services/endpoints';
import { apiError } from '@/services/http';
import { doctorName, minutesUntil, whenLabel } from '@/lib/appointments';
import { rupees, specLabel } from '@/lib/specialty';
import { chatNumber, waLink } from '@/lib/phone';
import { qk } from '@/features/queries';
import { SlotPicker, useOpenSlots } from '@/features/consult/SlotPicker';
import { BeforeVisit } from '@/features/consult/BeforeVisit';
import { useTr } from '@/lib/i18n';
import { confirm } from '@/lib/haptics';

const LATE = 120;
const inWords = (m: number) => (m < 60 ? `in ${m} minute${m === 1 ? '' : 's'}` : m < 1440 ? `in ${Math.round(m / 60)} hour${Math.round(m / 60) === 1 ? '' : 's'}` : `in ${Math.round(m / 1440)} day${Math.round(m / 1440) === 1 ? '' : 's'}`);

function Move({ a, onClose, onMoved }: { a: Appointment; onClose: () => void; onMoved: () => void }) {
  const snack = useSnackbar();
  const slots = useOpenSlots(a.doctorId);
  const [to, setTo] = useState<Slot | null>(null);
  const [busy, setBusy] = useState(false);
  const move = async () => {
    if (!to) return;
    setBusy(true);
    try { await bookingApi.reschedule(a.appointmentId, to.id); onMoved(); }
    catch (e) { snack.show(apiError(e, 'That time could not be booked. Your first one is still yours.')); setTo(null); void slots.refetch(); setBusy(false); }
  };
  return (
    <Sheet visible onClose={onClose} title="Pick a new time" footer={<Button label={to ? `Move to ${to.time.toLowerCase()}` : 'Choose a time'} disabled={!to} loading={busy} onPress={move} />}>
      <View style={{ gap: 14 }}><Text variant="body" color="inkMuted">Your present time stays yours until the new one is confirmed. There is nothing more to pay.</Text><SlotPicker slots={slots} value={to?.id ?? null} onChange={setTo} /></View>
    </Sheet>
  );
}

/**
 * Waiting room. The call itself runs in the meeting app the server chose, which
 * owns the camera and microphone. So this page does not fake a preview: it says
 * when to join, helps get ready, and opens the link.
 */
export default function Waiting() {
  const tr = useTr();
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { c } = useTheme();
  const qc = useQueryClient();
  const snack = useSnackbar();
  useKeepAwake();
  const [now, setNow] = useState(() => Date.now());
  const [sheet, setSheet] = useState<'cancel' | 'move' | null>(null);
  const [busy, setBusy] = useState(false);
  const appt = useQuery({ queryKey: ['appointment', id], queryFn: () => bookingApi.get(id), refetchInterval: 20_000 });
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 15_000); return () => clearInterval(t); }, []);

  const a = appt.data;
  // One gentle signal when the door opens, for someone who is waiting with the page in front of them.
  const until = a && a.status !== 'cancelled' && a.consultMode !== 'chat' ? minutesUntil(a, now) : null;
  const door = until == null || until < -LATE ? null : until <= 10;
  const was = useRef<boolean | null>(null);
  useEffect(() => { if (door && was.current === false) confirm(); was.current = door; }, [door]);
  const list = () => router.replace('/(app)/(tabs)/consult');
  if (appt.isLoading) return <Screen><AppBar /><Loading /></Screen>;
  if (!a) return <Screen><AppBar />{appt.isError ? <EmptyState icon={WifiOff} tone="error" title="This didn't load" body="Check your connection and try again." action="Try again" onAction={() => void appt.refetch()} /> : <EmptyState icon={CircleAlert} title="No appointment found" body="It may have been cancelled." action="Back to Consult" onAction={list} />}</Screen>;

  const mins = minutesUntil(a, now);
  const chat = a.consultMode === 'chat';
  const off = a.status === 'cancelled';
  const over = !chat && mins != null && mins < -120;
  const ready = chat || mins == null || mins <= 10;
  const paid = a.amount > 0;
  const late = mins != null && mins < LATE;

  const join = async () => {
    try {
      if (chat) {
        const number = chatNumber(a.doctor);
        if (!number) { router.push('/settings/support'); return; }
        await Linking.openURL(waLink(number, `Hello, I have booked a chat consultation on Amruni. Reference ${a.appointmentId.slice(-10).toUpperCase()}.`));
      } else if (a.meetLink) await Linking.openURL(a.meetLink);
      else snack.show('Your video link is still being made. Try again in a moment.');
    } catch { snack.show(chat ? 'WhatsApp could not be opened on this phone.' : 'No app on this phone could open the video link.'); }
  };
  const settle = async () => { await Promise.all([qc.invalidateQueries({ queryKey: qk.appointments }), qc.invalidateQueries({ queryKey: ['appointment', id] }), qc.invalidateQueries({ queryKey: ['slots'] }), qc.invalidateQueries({ queryKey: ['doctors'] }), qc.invalidateQueries({ queryKey: ['receipt', id] })]); };
  const cancel = async () => {
    setBusy(true);
    try { await bookingApi.cancel(a.appointmentId); await settle(); setSheet(null); confirm(); }
    catch (e) { snack.show(apiError(e)); }
    finally { setBusy(false); }
  };

  if (off || over) return (
    <Screen footer={<Button label={over ? 'See the summary' : 'Book another time'} onPress={() => router.replace(over ? { pathname: '/summary/[id]', params: { id } } : { pathname: '/doctor/[id]', params: { id: a.doctorId } })} />}>
      <AppBar />
      <View style={{ gap: 18, paddingTop: 8 }}>
        <Text variant="headline">{over ? 'This visit has ended' : 'Appointment cancelled'}</Text>
        <Card padded={16}><Pair label="With" value={doctorName(a)} /><Pair label="Was" value={whenLabel(a)} />{off && paid ? <Pair label="Refund" value={`${rupees(a.amount)}, being arranged`} strong /> : null}</Card>
        {off && paid ? <Note>The clinic sends refunds back to the way you paid. If it has not arrived in 7 working days, write to us from Help and support.</Note> : null}
      </View>
    </Screen>
  );

  return (
    <Screen footer={(
      <View style={{ gap: 8 }}>
        <Button label={chat ? (chatNumber(a.doctor) ? 'Open chat on WhatsApp' : 'Contact support') : 'Join consultation'} icon={chat ? MessageCircle : Video} onPress={join} disabled={!ready} />
        {!ready ? <Text variant="bodySm" color="inkMuted" align="center">Opens 10 minutes before the start</Text> : null}
      </View>
    )}>
      <AppBar />
      <View style={{ gap: 22, paddingTop: 4 }}>
        <View style={{ flexDirection: 'row', gap: 16, alignItems: 'center' }}>
          <Avatar name={doctorName(a)} size={64} />
          <View style={{ flex: 1 }}>
            <Text variant="headline" accessibilityRole="header" style={{ fontSize: 24, lineHeight: 30 }}>{doctorName(a)}</Text>
            <Text variant="body" color="inkMuted">{specLabel(a.doctor?.specialty)}</Text>
          </View>
        </View>
        <Card padded={18} tint={ready ? c.successSoft : c.brandSoft} borderColor="transparent">
          <Text variant="title" style={{ color: ready ? c.successInk : c.onBrandSoft }}>{chat ? 'Your chat is open' : mins != null && mins > 0 ? `Starts ${inWords(mins)}` : 'You can join now'}</Text>
          <Text variant="body" style={{ color: ready ? c.successInk : c.onBrandSoft }}>{whenLabel(a)}</Text>
        </Card>
        <BeforeVisit a={a} />
        <Note icon={ShieldCheck}>{[chat ? tr('The chat happens in WhatsApp. Amruni does not record it.') : tr('The call opens in your meeting app and is not recorded.'), tr('Only the doctor’s written notes are saved.'), a.anonymous ? tr('You booked anonymously, so the counsellor sees a nickname.') : ''].filter(Boolean).join(' ')}</Note>
        <View>
          {!chat && mins != null && mins > 0 ? <Button label="Change the time" variant="outlined" size="md" onPress={() => setSheet('move')} /> : null}
          <Button label="Cancel appointment" variant="text" onPress={() => setSheet('cancel')} />
        </View>
      </View>
      {sheet === 'move' ? <Move a={a} onClose={() => setSheet(null)} onMoved={() => { setSheet(null); void settle(); confirm(); snack.show('Your appointment has been moved.'); }} /> : null}
      <Sheet visible={sheet === 'cancel'} onClose={() => setSheet(null)} title="Cancel this appointment?" footer={<View style={{ gap: 8 }}>{!chat && mins != null && mins > 0 ? <Button label="Change the time instead" variant="outlined" size="md" onPress={() => setSheet('move')} /> : null}<Button label="Cancel appointment" variant="danger" size="md" onPress={cancel} loading={busy} /></View>}>
        <View style={{ gap: 12 }}>
          {late && !chat ? <Note tone="warning">It starts in less than 2 hours, so nobody else may be able to use this time.</Note> : null}
          <Text variant="body" color="inkMuted">{`Your time goes to someone else.${paid ? ` We will ask the clinic to refund ${rupees(a.amount)} to the way you paid.` : ''}`}</Text>
        </View>
      </Sheet>
    </Screen>
  );
}
