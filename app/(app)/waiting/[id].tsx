import { useEffect, useState } from 'react';
import { Linking, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Screen, AppBar } from '@/ui/Screen';
import { Text } from '@/ui/Text';
import { Button } from '@/ui/Button';
import { Card, Avatar } from '@/ui/Surface';
import { Sheet } from '@/ui/Sheet';
import { EmptyState, Loading } from '@/ui/Feedback';
import { CircleAlert, ShieldCheck, Video, MessageCircle } from '@/ui/icons';
import { useTheme } from '@/theme/ThemeProvider';
import { useSnackbar } from '@/ui/Snackbar';
import { bookingApi, historyApi } from '@/services/endpoints';
import { apiError } from '@/services/http';
import { doctorName, minutesUntil, whenLabel } from '@/lib/appointments';
import { SHARE_MODES, type ShareMode } from '@/data/history';
import { qk } from '@/features/queries';
import { useKeepAwake } from 'expo-keep-awake';

/**
 * Waiting room. Honest about what Amruni controls: the call itself runs in the
 * meeting app (Google Meet or Jitsi, whichever the server generated), which
 * owns the camera, microphone and picture-in-picture. So this screen does not
 * fake a camera preview. It says when the doctor joins, states that nothing is
 * recorded, shows exactly what the doctor can see, and opens the link.
 */
export default function Waiting() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { c } = useTheme();
  const qc = useQueryClient();
  const snack = useSnackbar();
  useKeepAwake();
  const [now, setNow] = useState(Date.now());
  const [cancelling, setCancelling] = useState(false);
  const [busy, setBusy] = useState(false);

  const appt = useQuery({ queryKey: ['appointment', id], queryFn: () => bookingApi.get(id), refetchInterval: 20_000 });
  const share = useQuery({ queryKey: ['share', id], queryFn: () => historyApi.getShare(id) as Promise<{ mode?: ShareMode } | null>, retry: 0 });
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 15_000); return () => clearInterval(t); }, []);

  const a = appt.data;
  if (appt.isLoading) return <Screen><AppBar /><Loading /></Screen>;
  if (!a) return <Screen><AppBar /><EmptyState icon={CircleAlert} title="No appointment found" body="It may have been cancelled." action="Back to Consult" onAction={() => router.replace('/(app)/(tabs)/consult')} /></Screen>;

  const mins = minutesUntil(a, now);
  const chat = a.consultMode === 'chat';
  const ready = chat || mins == null || mins <= 10;
  const when = mins == null ? 'Now' : mins > 90 ? whenLabel(a).split(' · ').slice(0, 2).join(' · ') : mins > 0 ? `in ${mins} min` : 'now';

  const join = async () => {
    try {
      if (chat) {
        const phone = (a.doctor?.phone ?? '').replace(/\D/g, '');
        if (!phone) { snack.show('This doctor has no chat number on file yet.'); return; }
        await Linking.openURL(`https://wa.me/91${phone}?text=${encodeURIComponent('Hello Doctor, I have booked a chat consultation on Amruni.')}`);
      } else if (a.meetLink) await Linking.openURL(a.meetLink);
      else snack.show('Your video link is still being made. Try again in a moment.');
    } catch { snack.show('Could not open the link. Copy it from your appointment details.'); }
  };

  const cancel = async () => {
    setBusy(true);
    try { await bookingApi.cancel(a.appointmentId); await qc.invalidateQueries({ queryKey: qk.appointments }); setCancelling(false); snack.show('Appointment cancelled.'); router.replace('/(app)/(tabs)/consult'); }
    catch (e) { snack.show(apiError(e)); setBusy(false); }
  };

  const mode = share.data?.mode ?? 'all';

  return (
    <Screen
      bg={c.bg}
      footer={(
        <View style={{ gap: 10 }}>
          <Button label={chat ? 'Open chat on WhatsApp' : 'Join consultation'} icon={chat ? MessageCircle : Video} onPress={join} disabled={!ready} />
          {!ready ? <Text variant="bodySm" color="inkSubtle" align="center">The join button opens 10 minutes before the start.</Text> : null}
        </View>
      )}
    >
      <AppBar title="Waiting room" />
      <View style={{ gap: 18, paddingTop: 8 }}>
        <View style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
          <Avatar name={doctorName(a)} size={56} />
          <View style={{ flex: 1 }}>
            <Text variant="bodySm" color="inkSubtle">{whenLabel(a)}</Text>
            <Text variant="headline" style={{ fontSize: 24, lineHeight: 29 }}>{doctorName(a)}</Text>
            <Text variant="bodySm" color="inkMuted">{chat ? 'Instant chat' : `Starts ${when}`}</Text>
          </View>
        </View>

        <Card padded={14}>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <ShieldCheck size={20} color={c.brand} />
            <Text variant="body" color="inkMuted" style={{ flex: 1 }}><Text variant="body" weight="bold">{chat ? 'Chats are not recorded.' : 'This call is not recorded.'}</Text> Only your doctor's written notes are saved to your record.</Text>
          </View>
        </Card>

        <Card padded={14}>
          <Text variant="label" weight="bold">Shared with {doctorName(a)} for this visit</Text>
          <Text variant="bodySm" color="inkSubtle" style={{ marginTop: 4 }}>{SHARE_MODES[mode]?.short ?? 'Your choice'}. {a.anonymous ? 'You booked anonymously: nothing identifying is shared.' : ''}</Text>
          {!a.anonymous ? <Text variant="label" weight="bold" color="brand" onPress={() => router.push({ pathname: '/record/share', params: { appointmentId: a.appointmentId, doctor: doctorName(a) } })} style={{ marginTop: 6, paddingVertical: 8 }} accessibilityRole="link">Review or change</Text> : null}
        </Card>

        {!chat ? <Text variant="bodySm" color="inkSubtle">The call opens in your meeting app, which asks for the camera and microphone and keeps the call going if you switch apps.</Text> : null}
        <Button label="Cancel this appointment" variant="text" onPress={() => setCancelling(true)} />
      </View>

      <Sheet visible={cancelling} onClose={() => setCancelling(false)} title="Cancel this appointment?">
        <Text variant="body" color="inkMuted" style={{ marginTop: 6 }}>Your slot is released for someone else. Refunds follow the cancellation policy: [cancellation window and refund policy to be confirmed by the product owner].</Text>
        <View style={{ gap: 10, marginTop: 16 }}>
          <Button label="Cancel appointment" variant="danger" onPress={cancel} loading={busy} />
          <Button label="Keep it" variant="outlined" size="md" onPress={() => setCancelling(false)} />
        </View>
      </Sheet>
    </Screen>
  );
}
