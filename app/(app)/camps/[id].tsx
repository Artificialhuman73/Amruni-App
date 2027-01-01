import { openExternal } from '@/lib/openExternal';
import { useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Page, Section } from '@/ui/Page';
import { Text } from '@/ui/Text';
import { Card } from '@/ui/Surface';
import { ChoiceRow } from '@/ui/Choice';
import { Button } from '@/ui/Button';
import { BloomTick } from '@/ui/BloomTick';
import { Sheet } from '@/ui/Sheet';
import { Note, Pair } from '@/ui/Rows';
import { EmptyState, Loading } from '@/ui/Feedback';
import { MapPin, Navigation } from '@/ui/icons';
import { useSnackbar } from '@/ui/Snackbar';
import { campApi } from '@/services/endpoints';
import { apiError, statusOf } from '@/services/http';
import { campDates, campPrice, campTimes } from '@/features/camps/format';
import { useMyCamps } from '@/features/queries';
import { askForReminders } from '@/lib/reminders';
import { useApp } from '@/store/app';
import { prettyPhone } from '@/lib/phone';
import { tap } from '@/lib/haptics';

const CONSENT = 'camp-v1';
export default function CampDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const qc = useQueryClient();
  const snack = useSnackbar();
  const q = useQuery({ queryKey: ['camp', id], queryFn: () => campApi.get(id) });
  const going = (useMyCamps().data ?? []).includes(id);
  const { user, phone, prefs, patchPrefs } = useApp();
  const [open, setOpen] = useState(false);
  const [ok, setOk] = useState(false);
  const [busy, setBusy] = useState(false);
  const [openedAt, setOpenedAt] = useState(0);
  const [remind, setRemind] = useState(false);
  const [just, setJust] = useState(false);
  const x = q.data;
  if (q.isLoading) return <Page title="Health camp"><Loading /></Page>;
  if (!x) return <Page title="Health camp"><EmptyState icon={MapPin} title="This camp couldn't load" action="Try again" onAction={() => q.refetch()} /></Page>;
  const joinable = x.status === 'upcoming' || x.status === 'ongoing';
  const thermal = /niramai|breast|thermal/i.test(`${x.title} ${x.description ?? ''} ${x.campType}`);

  const reminderAt = new Date(x.startsOn + 'T18:00:00');
  reminderAt.setDate(reminderAt.getDate() - 1);
  const canRemind = x.status === 'upcoming' && reminderAt.getTime() > openedAt + 5000;
  const join = async () => {
    if (!ok || busy) return;
    setBusy(true);
    try {
      await campApi.register(id, CONSENT); await qc.invalidateQueries({ queryKey: ['my-camps'] }); setOpen(false); setJust(true); setOk(false);
      const can = canRemind && reminderAt.getTime() > Date.now() + 5000 && remind && await askForReminders().catch(() => false);
      if (can && !prefs.notify.camps) patchPrefs({ notify: { ...prefs.notify, camps: true } });
      snack.show(can ? "You're on the list. We will remind you the evening before." : "You're on the list.");
    } catch (e) { snack.show([404, 405].includes(statusOf(e) ?? 0) ? 'Sign-up is not switched on at the clinic yet. You can still walk in.' : apiError(e)); } finally { setBusy(false); }
  };
  const leave = async () => { setBusy(true); try { await campApi.leave(id); setJust(false); setOk(false); tap(); await qc.invalidateQueries({ queryKey: ['my-camps'] }); snack.show('You are off the list.'); } catch (e) { snack.show(apiError(e)); } finally { setBusy(false); } };

  return (
    <Page title={x.title} intro={x.description ?? undefined} footer={joinable ? (going ? <Button label="I can't make it" variant="outlined" onPress={leave} loading={busy} /> : <Button label="Save my place" onPress={() => { setOk(false); setOpenedAt(Date.now()); setRemind(!!prefs.notify.camps); setOpen(true); }} />) : undefined}>
      {just && going ? <View style={{ alignItems: 'center', marginVertical: -8 }}><BloomTick label="Your place is saved" /></View> : null}
      {x.status === 'cancelled' ? <Note tone="warning">This camp was cancelled.</Note> : going ? <Note tone="brand">Your place is saved. Bring a photo ID and any recent reports.</Note> : null}
      <Card padded={16}>
        <Pair label="When" value={campDates(x)} strong /><Pair label="Time" value={campTimes(x)} /><Pair label="Where" value={[x.venue, x.address, x.city].filter(Boolean).join(', ')} /><Pair label="Cost" value={campPrice(x)} />
        <View style={{ marginTop: 12 }}><Button label="Directions" icon={Navigation} variant="tonal" size="sm" onPress={() => void openExternal(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([x.venue, x.address, x.city].filter(Boolean).join(', '))}`)} /></View>
      </Card>
      {x.doctors.length ? <Section title="Who will be there"><Text variant="body">{x.doctors.map((d) => (d.specialty ? `${d.name} (${d.specialty})` : d.name)).join(', ')}</Text></Section> : null}
      {thermal ? <Note>Thermal breast screening looks for heat patterns. It does not diagnose cancer and does not replace a mammogram or a doctor's examination.</Note> : <Note>Camp checks are a first look. If something needs attention, you will be told which doctor to see.</Note>}
      <Sheet visible={open} onClose={() => setOpen(false)} title="Save your place" footer={<Button label="Save my place" onPress={join} loading={busy} disabled={!ok} />}>
        <View style={{ gap: 14 }}>
          <Card padded={16}><Pair label="Name" value={user.name} /><Pair label="Mobile" value={phone ? prettyPhone(phone) : null} /></Card>
          {canRemind && !prefs.notify.camps ? <ChoiceRow kind="multi" label="Turn on reminders for health camps" selected={remind} onPress={() => setRemind(!remind)} /> : null}
          <ChoiceRow kind="multi" label="Share these with the camp team" desc="Only for this camp, so they know who to expect. Nothing from your health record is shared." selected={ok} onPress={() => setOk(!ok)} />
        </View>
      </Sheet>
    </Page>
  );
}
