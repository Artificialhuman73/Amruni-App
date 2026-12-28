import { useEffect, useState } from 'react';
import { AppState, Linking } from 'react-native';
import { Page, Section } from '@/ui/Page';
import { Group } from '@/ui/Surface';
import { Note, SwitchRow } from '@/ui/Rows';
import { Button } from '@/ui/Button';
import { Lock } from '@/ui/icons';
import { askForOnTime, askForReminders, remindersAllowed, remindersOnTime } from '@/lib/reminders';
import { useSnackbar } from '@/ui/Snackbar';
import { useWho } from '@/lib/who';
import { useApp, type Prefs } from '@/store/app';

export default function NotificationSettings() {
  const snack = useSnackbar();
  const { prefs, patchPrefs, patchProfile } = useApp();
  const { predictions } = useWho();
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const [onTime, setOnTime] = useState<boolean | null>(null);
  useEffect(() => {
    const look = () => { void remindersAllowed().then(setAllowed); void remindersOnTime().then(setOnTime); };
    look();
    const s = AppState.addEventListener('change', (x) => { if (x === 'active') look(); });
    return () => s.remove();
  }, []);

  const turn = async (k: keyof Prefs['notify'], v: boolean) => {
    if (v && !allowed) { const ok = await askForReminders(); setAllowed(ok); if (!ok) { snack.show('Notifications are off for Amruni in your phone settings.'); return; } }
    patchPrefs({ notify: { ...prefs.notify, [k]: v } });
  };
  const channel = (k: keyof Prefs['channels'], v: boolean) => { const channels = { ...prefs.channels, [k]: v }; patchPrefs({ channels }); patchProfile({ channels }); };

  const rows: { k: keyof Prefs['notify']; t: string; d: string; show?: boolean }[] = [
    { k: 'appointments', t: 'Appointments', d: onTime === false ? 'The day before and shortly before' : 'The day before and 30 minutes before' },
    { k: 'medicines', t: 'Medicines', d: 'At the times you set' },
    { k: 'cycle', t: 'Cycle', d: 'Two days before a period is likely', show: predictions },
    { k: 'checkins', t: 'A weekly check-in', d: 'Sunday evening, one gentle question' },
    { k: 'camps', t: 'Health camps', d: 'The evening before one you joined' },
  ];
  const shown = rows.filter((r) => r.show !== false);

  return (
    <Page title="Notifications">
      {allowed === false ? <Note tone="warning">Your phone is not letting Amruni send notifications, so reminders cannot reach you yet.</Note> : null}
      {allowed === false ? <Button label="Allow notifications" variant="tonal" size="md" onPress={async () => { const ok = await askForReminders(); setAllowed(ok); if (!ok) await Linking.openSettings(); }} /> : null}
      {allowed && onTime === false ? <Note tone="warning">Your phone may bring reminders up to an hour late. Allow “Alarms and reminders” to get them on time.</Note> : null}
      {allowed && onTime === false ? <Button label="Get reminders on time" variant="tonal" size="md" onPress={async () => setOnTime(await askForOnTime())} /> : null}
      <Section title="Remind me about">
        <Group>{shown.map((r, i) => <SwitchRow key={r.k} title={r.t} desc={r.d} value={prefs.notify[r.k] && allowed !== false} onChange={(v) => turn(r.k, v)} last={i === shown.length - 1} />)}</Group>
      </Section>
      <Note icon={Lock}>Reminders never say what they are about. Your lock screen shows “You have an appointment tomorrow”, not the doctor or the reason.</Note>
      <Section title="How the clinic may reach you" hint="For booking confirmations and changes. We save your choice; messages start when the clinic connects each service.">
        <Group>
          <SwitchRow title="SMS" value={prefs.channels.sms} onChange={(v) => channel('sms', v)} />
          <SwitchRow title="WhatsApp" value={prefs.channels.whatsapp} onChange={(v) => channel('whatsapp', v)} />
          <SwitchRow title="Email" value={prefs.channels.email} onChange={(v) => channel('email', v)} last />
        </Group>
      </Section>
    </Page>
  );
}
