import { openExternal } from '@/lib/openExternal';
import { cancelQueuedContact } from '@/services/outbox';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Location from 'expo-location';
import Svg, { Circle } from 'react-native-svg';
import Animated, { Easing, ReduceMotion, useAnimatedProps, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { Screen, AppBar } from '@/ui/Screen';
import { Press } from '@/ui/Press';
import { Text } from '@/ui/Text';
import { Button } from '@/ui/Button';
import { Card, SectionLabel } from '@/ui/Surface';
import { Sheet } from '@/ui/Sheet';
import { Loading } from '@/ui/Feedback';
import { IconButton } from '@/ui/IconButton';
import { CircleCheck, Phone, Plus, X } from '@/ui/icons';
import { useTheme } from '@/theme/ThemeProvider';
import { useSnackbar } from '@/ui/Snackbar';
import { useLayout } from '@/ui/layout';
import { apiError } from '@/services/http';
import { useSosAlerts, useSosContacts , qk } from '@/features/queries';
import { ContactSheet } from '@/features/sos/ContactSheet';
import { useWho } from '@/lib/who';
import { useApp } from '@/store/app';
import { pregnancyView } from '@/lib/cycle';
import { currentFix, mapsLink, medicalSummary, openComposer, smsBody, type Medical } from '@/lib/sos';
import { maskPhone } from '@/lib/phone';
import { sosApi } from '@/services/endpoints';
import { addDays, fmt, today, dayFrom } from '@/lib/dates';
import { play, warn } from '@/lib/haptics';
import { holdPulses } from '@/lib/pulses';
import { useQueryClient } from '@tanstack/react-query';
import { useTr } from '@/lib/i18n';

/**
 * SOS. Hold the button for three seconds: the ring fills, the phone ticks once
 * a second, and letting go cancels. Then one location read (asked for only
 * now), the SMS composer opens to every contact with the message prefilled,
 * and the alert is logged. It never waits on a signal or a GPS fix.
 *
 * A long press is not something TalkBack users can do reliably, so with a
 * screen reader on, the hold becomes an ordinary confirm button.
 */
const HOLD_MS = 3000;
const BUILD = holdPulses(HOLD_MS);
const R = 132;
const CIRC = 2 * Math.PI * R;
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export default function Sos() {
  const tr = useTr();
  const router = useRouter();
  const { c } = useTheme();
  const qc = useQueryClient();
  const snack = useSnackbar();
  const contacts = useSosContacts();
  const alerts = useSosAlerts();
  const { user, health, pregnancy, settings } = useApp();
  const who = useWho();
  // A due date stays saved after the birth. Responders are told of a pregnancy only while it is one.
  const pregnant = settings.pregnancyMode && who.cycles;

  const { add } = useLocalSearchParams<{ add?: string }>();
  const [adding, setAdding] = useState(add === '1');
  const [confirmSheet, setConfirmSheet] = useState<null | 'real' | 'test'>(null);
  const [phase, setPhase] = useState<'idle' | 'sending' | 'done'>('idle');
  const [outcome, setOutcome] = useState<{ located: boolean; denied: boolean; result: Awaited<ReturnType<typeof openComposer>>; test: boolean } | null>(null);
  const [reader, setReader] = useState(false);
  const [holding, setHolding] = useState(false);
  const [askFirst, setAskFirst] = useState(false);
  const { short, height, insets } = useLayout();
  // On its side, the button sits next to the words and always fits the height.
  const k = short ? Math.min(1, (height - insets.top - insets.bottom - 76) / 292) : 1;
  const progress = useSharedValue(0);
  const halo = useSharedValue(0);
  const stop = useRef<() => void>(() => undefined);
  const fired = useRef(false);

  useEffect(() => {
    AccessibilityInfo.isScreenReaderEnabled().then(setReader);
    // It can be turned on while this page is open.
    const heard = AccessibilityInfo.addEventListener('screenReaderChanged', (on) => { stop.current(); setReader(on); });
    Location.getForegroundPermissionsAsync().then((p) => setAskFirst(!p.granted && p.canAskAgain)).catch(() => undefined);
    halo.value = withRepeat(withTiming(1, { duration: 2400, easing: Easing.out(Easing.quad) }), -1);
    return () => { stop.current(); heard.remove(); };
  }, [halo]);

  const list = useMemo(() => contacts.data ?? [], [contacts.data]);
  const medical = useMemo<Medical>(() => {
    const pv = pregnancyView(pregnancy);
    return {
      pregnancy: pregnant && pv.known ? pv.dueDate < addDays(today(), -14) ? { recentlyPregnant: true } : { weeks: pv.weeks, trimester: pv.trimester } : null,
      bloodGroup: health.bloodGroup, allergies: health.allergies, conditions: health.conditions,
    };
  }, [pregnant, pregnancy, health]);
  const summary = medicalSummary(medical);
  // Not loaded is not the same as having none: someone may have five, on a phone that cannot reach the server.
  const { data: loaded, errorUpdateCount: failures, refetch } = contacts;
  // Counted, so the page does not change under a finger each time it tries again.
  const unknown = !loaded && failures > 0;
  const nobody = useCallback(() => {
    if (loaded) { setAdding(true); return; }
    warn(); snack.show("Your contacts couldn't load, so nothing was sent. Call 112."); void refetch();
  }, [loaded, refetch, snack]);

  const send = useCallback(async (test: boolean) => {
    if (!list.length) { nobody(); return; }
    setPhase('sending'); warn();
    const { fix, denied } = await currentFix();
    const body = smsBody(user.name, fix ? mapsLink(fix.lat, fix.lng) : null, medical, { test });
    const numbers = list.map((x) => x.phone);
    const sent = await openComposer(numbers, body).catch(() => 'unavailable' as const);
    if (sent === 'sent' || sent === 'unknown') {
      const logged = sosApi.saveAlert({ message: body, sentTo: list.map((x) => x.name), isTest: test }).then(() => true, () => false);
      // Never waited for: with a weak signal the next step has to show at once.
      void logged.then((ok) => { if (ok) void qc.invalidateQueries({ queryKey: qk.sosAlerts }); else snack.show('The alert was written, but we could not add it to your list of alerts.'); });
    }
    setOutcome({ located: Boolean(fix), denied, result: sent, test });
    setPhase('done');
  }, [list, user.name, medical, qc, snack, nobody]);  

  const fire = useCallback(() => { fired.current = true; void send(false); }, [send]);

  const remove = async (x: (typeof list)[number]) => {
    if (x.pending) {
      snack.show(cancelQueuedContact(String(x.id)) ? 'Contact removed.' : 'Contact is syncing. Try again in a moment.');
      return;
    }
    const again = () => sosApi.addContact({ name: x.name, phone: x.phone, relation: x.relation }).then(() => qc.invalidateQueries({ queryKey: qk.sosContacts })).catch((e) => { warn(); snack.show(apiError(e, `${x.name} is not on your list. Please add them again.`)); });
    // One tap takes away somebody an alert would reach, so it can be taken back.
    try { await sosApi.deleteContact(x.id); snack.show(`${x.name} removed.`, { label: 'Undo', onPress: () => void again() }); } catch (e) { warn(); snack.show(apiError(e, `${x.name} is still on your list. Please try again.`)); }
    await qc.invalidateQueries({ queryKey: qk.sosContacts });
  };

  const press = () => {
    if (!list.length) { nobody(); return; }
    fired.current = false; setHolding(true);
    stop.current();
    // The clock sends the alert, never the ring. With "reduce motion" on, an animation ends the
    // moment it starts, and a single touch would have sent an SOS.
    const quiet = play(BUILD);
    const alarm = setTimeout(fire, HOLD_MS);
    stop.current = () => { quiet(); clearTimeout(alarm); };
    // The ring still fills for everyone: it is how they know how much longer to hold.
    progress.value = withTiming(1, { duration: HOLD_MS, easing: Easing.linear, reduceMotion: ReduceMotion.Never });
  };
  const release = () => {
    setHolding(false);
    if (fired.current) return;
    stop.current();
    progress.value = withTiming(0, { duration: 220 });
  };

  const ring = useAnimatedProps(() => ({ strokeDashoffset: CIRC * (1 - progress.value) }));
  const haloStyle = useAnimatedStyle(() => ({ opacity: 0.5 * (1 - halo.value), transform: [{ scale: 0.85 + halo.value * 0.4 }] }));
  const pressed = useAnimatedStyle(() => ({ transform: [{ scale: 1 - progress.value * 0.04 }] }));

  if (phase === 'done' && outcome) {
    const first = list[0];
    return (
      <Screen bg={c.emergencySoft} scroll={false} footer={<Button label="Done" variant="outlined" onPress={() => router.back()} />}>
        <AppBar title="" />
        <View style={{ flex: 1, justifyContent: 'center', gap: 16 }}>
          <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center' }}><CircleCheck size={40} color={c.emergency} strokeWidth={1.8} /></View>
          <Text variant="headline">{outcome.result === 'sent' ? (outcome.test ? 'Test message sent' : 'Message sent') : outcome.result === 'cancelled' ? 'Message cancelled' : outcome.result === 'unknown' ? 'Check your messages' : 'SMS unavailable'}</Text>
          <Text variant="bodyLg" color="inkMuted">
            {
              outcome.result === 'sent' ? 'Your phone reported the message sent. Delivery is not confirmed.'
              : outcome.result === 'cancelled' ? 'No message was sent.'
              : outcome.result === 'unknown' ? 'We cannot confirm whether the message was sent. Check your messages before trying again.'
              : 'This phone cannot send SMS. Please call a contact or 112 now.'}
          </Text>
          {outcome.result !== 'sent' ? <Button label="Try again" onPress={() => setPhase('idle')} /> : null}
          {!outcome.located && outcome.result !== 'cancelled' ? (
            <Card tint={c.warningBg} borderColor={c.warningBorder}><Text variant="bodySm" style={{ color: c.warningInk }}>{outcome.denied ? 'Location is off for Amruni, so your position is not in the message.' : 'We could not read your location in time, so it is not in the message.'} Tell them where you are.</Text></Card>
          ) : null}
          <View style={{ gap: 10 }}>
            <Button label="Call 112 now" variant="danger" icon={Phone} onPress={() => openExternal('tel:112')} />
            {first ? <Button label={`Call ${first.name.split(' ')[0]}`} variant="outlined" icon={Phone} onPress={() => openExternal(`tel:${first.phone}`)} /> : null}
          </View>
        </View>
      </Screen>
    );
  }

  const trigger = (
    <View style={{ alignSelf: short ? 'flex-start' : 'center', marginTop: short ? -28 : 14, width: 280 * k, height: 292 * k }}>
      <View style={{ width: 280, height: 292, alignItems: 'center', transform: [{ scale: k }], transformOrigin: 'top left' }}>
        <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 24, width: 232, height: 232, borderRadius: 116, backgroundColor: c.emergencySoft }, haloStyle]} />
        <Svg width={280} height={280} viewBox="0 0 280 280" style={{ position: 'absolute', top: 6 }} accessible={false}>
          <Circle cx={140} cy={140} r={R} fill="none" stroke={c.emergencySoft} strokeWidth={8} />
          <AnimatedCircle cx={140} cy={140} r={R} fill="none" stroke={c.emergency} strokeWidth={8} strokeLinecap="round" strokeDasharray={CIRC} animatedProps={ring} transform="rotate(-90 140 140)" />
        </Svg>
        <Animated.View style={[{ position: 'absolute', top: 50, width: 192, height: 192 }, pressed]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={tr(reader ? 'Send SOS alert' : 'Hold for three seconds to send an emergency alert')}
            onPressIn={reader ? undefined : press}
            onPressOut={reader ? undefined : release}
            onPress={reader ? () => setConfirmSheet('real') : undefined}
            pressRetentionOffset={120}
            disabled={phase === 'sending'}
            style={{ flex: 1, borderRadius: 96, backgroundColor: c.emergency, alignItems: 'center', justifyContent: 'center', elevation: 8, shadowColor: c.emergency, shadowOpacity: 0.35, shadowRadius: 20, shadowOffset: { width: 0, height: 10 } }}
          >
            {phase === 'sending' ? <Loading label="Sending" /> : (
              <>
                <Text variant="display" style={{ color: '#FFFFFF', letterSpacing: 1, fontSize: 38 }}>SOS</Text>
                <Text variant="label" style={{ color: '#FFFFFF', opacity: 0.9 }}>{reader ? 'Tap' : 'Hold'}</Text>
              </>
            )}
          </Pressable>
        </Animated.View>
      </View>
    </View>
  );

  return (
    // The page stays still under the finger: a scroll would take the touch away and cancel the alert.
    <Screen wide={short} scrollProps={{ scrollEnabled: !holding }}>
      <AppBar title="" right={<View />} />
      {/* Keyed: a flex size that changes on rotation is not laid out again on a view that is already there. */}
      <View key={short ? 'row' : 'column'} style={short ? { flexDirection: 'row-reverse', alignItems: 'flex-start', gap: 28 } : undefined}>
      <View style={short ? { flex: 1 } : undefined}>
      <View style={{ alignItems: 'center', gap: 6, marginTop: -12 }}>
        <Text variant="headline" align="center">Emergency alert</Text>
        <Text variant="body" color="inkMuted" align="center" style={{ maxWidth: 300, minHeight: 44 }}>
          {list.length ? `${tr(reader ? 'Press the button and confirm.' : 'Hold the button.')} ${list.length === 1 ? tr('{who} will get an SMS with your location.', { who: list[0].name.trim().split(' ')[0] }) : tr('{n} contacts will get an SMS with your location.', { n: list.length })}` : unknown ? "We couldn't load your contacts. You can still call 112." : !loaded ? 'Getting your contacts. You can still call 112.' : 'Add someone first. They are who this alert reaches.'}
        </Text>
      </View>

      {short ? null : trigger}

      <View style={{ gap: 14, marginTop: 6 }}>
        <Card padded={16}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <SectionLabel>Emergency contacts</SectionLabel>
            <Press accessibilityRole="button" onPress={() => setAdding(true)} style={{ minHeight: 40, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Plus size={16} color={c.brand} /><Text variant="label" weight="bold" color="brand">Add</Text>
            </Press>
          </View>
          {contacts.isLoading && !unknown ? <Loading /> : list.length ? list.map((x, i) => (
            <View key={x.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48, borderTopWidth: i ? StyleSheet.hairlineWidth * 2 : 0, borderTopColor: c.divider }}>
              <View style={{ flex: 1 }}>
                <Text variant="body" weight="bold">{x.name}{x.relation ? ` · ${x.relation.toLowerCase()}` : ''}</Text>
                <Text variant="bodySm" color="inkSubtle">{maskPhone(x.phone)}{x.pending ? ' · saving when online' : ''}</Text>
              </View>
              <IconButton icon={X} label={tr('Remove {who}', { who: x.name })} size={18} color={c.inkSubtle} onPress={() => void remove(x)} />
            </View>
          )) : unknown ? <View style={{ marginTop: 8, gap: 8 }}><Button label="Call 112 now" variant="danger" icon={Phone} onPress={() => openExternal('tel:112')} /><Button label="Try again" variant="tonal" size="md" loading={contacts.isFetching} onPress={() => void refetch()} /></View> : <Text variant="bodySm" color="inkMuted" style={{ marginTop: 8 }}>No emergency contacts yet. Add a partner, parent or friend.</Text>}
        </Card>

        <Card padded={16}>
          <SectionLabel>What they will see</SectionLabel>
          <Text variant="bodySm" color="inkMuted" style={{ marginTop: 6 }}>Your location link{summary.length ? ' and:' : '. Add your blood group and conditions in your health record so responders know them.'}</Text>
          {summary.map((l) => <Text key={l} variant="bodySm" weight="semi" style={{ marginTop: 4 }}>{l}</Text>)}
          {askFirst ? <View style={{ marginTop: 12 }}><Button label="Allow location now" variant="tonal" size="md" onPress={() => { Location.requestForegroundPermissionsAsync().then((p) => setAskFirst(!p.granted && p.canAskAgain)).catch(() => undefined); }} /><Text variant="bodySm" color="inkMuted" style={{ marginTop: 8 }}>So your phone does not stop to ask in an emergency. SOS reads it only when you send an alert. Your journal can also use your rough area, to add the weather.</Text></View> : null}
        </Card>

        <Button label="Call 112 now" variant="dangerSoft" icon={Phone} onPress={() => openExternal('tel:112')} />
        <Text variant="bodySm" color="inkSubtle" align="center">112 is India's unified emergency number. SOS shares your location only inside an alert you send.</Text>

        {list.length ? <Button label="Send a test alert to my contacts" variant="text" onPress={() => setConfirmSheet('test')} /> : null}

        {alerts.data?.length ? (
          <View style={{ gap: 8, marginTop: 6 }}>
            <SectionLabel>Recent alerts</SectionLabel>
            {alerts.data.slice(0, 4).map((a) => (
              <Card key={a.id} padded={12}>
                <Text variant="label" weight="bold">{a.isTest ? 'Test alert' : 'SOS alert'} · {fmt(dayFrom(a.timestamp ?? a.createdAt ?? '') || '1970-01-01', { day: 'numeric', month: 'short' })}</Text>
                <Text variant="bodySm" color="inkSubtle">Sent to {a.sentTo.join(', ') || 'your contacts'}</Text>
              </Card>
            ))}
          </View>
        ) : null}
      </View>
      </View>
      {short ? trigger : null}
      </View>

      <ContactSheet visible={adding} onClose={() => setAdding(false)} />
      <Sheet visible={confirmSheet !== null} onClose={() => setConfirmSheet(null)} title={confirmSheet === 'test' ? 'Send a test alert?' : 'Send an SOS alert?'}>
        <Text variant="body" color="inkMuted" style={{ marginTop: 6 }}>
          {confirmSheet === 'test' ? 'Your contacts get a message marked TEST so they know it is not an emergency.' : `Your messages app opens with the alert written for ${list.length} contact${list.length === 1 ? '' : 's'}.`}
        </Text>
        <View style={{ gap: 10, marginTop: 16 }}>
          <Button label="Send" variant={confirmSheet === 'test' ? 'filled' : 'danger'} onPress={() => { const t = confirmSheet === 'test'; setConfirmSheet(null); void send(t); }} />
          <Button label="Cancel" variant="outlined" size="md" onPress={() => setConfirmSheet(null)} />
        </View>
      </Sheet>
    </Screen>
  );
}
