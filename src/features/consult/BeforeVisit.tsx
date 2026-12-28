import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { Section } from '@/ui/Page';
import { Group } from '@/ui/Surface';
import { LinkRow } from '@/ui/Rows';
import { useSnackbar } from '@/ui/Snackbar';
import { Bell, Calendar, ClipboardList, ShieldCheck } from '@/ui/icons';
import { formForSpecialty } from '@/data/caseHistory';
import { intakeApi, type Appointment } from '@/services/endpoints';
import { doctorName, startOf } from '@/lib/appointments';
import { addToCalendar } from '@/lib/calendar';
import { askForReminders, remindersAllowed } from '@/lib/reminders';
import { useWho } from '@/lib/who';

/** The few things worth doing before the call, with what is already done marked done. */
export function BeforeVisit({ a }: { a: Appointment }) {
  const router = useRouter();
  const snack = useSnackbar();
  const { cycles } = useWho();
  const form = formForSpecialty(a.doctor?.specialty, cycles);
  const sent = useQuery({ queryKey: ['intakes'], queryFn: intakeApi.list, retry: 0 });
  const on = useQuery({ queryKey: ['reminders-allowed'], queryFn: remindersAllowed });
  const done = (sent.data ?? []).some((x) => x.appointmentId === a.appointmentId);
  const timed = !!startOf(a);
  const remind = async () => { const ok = await askForReminders(); await on.refetch(); snack.show(ok ? 'We will remind you a day before and 30 minutes before.' : 'Notifications are off for Amruni in your phone settings.'); };
  return (
    <Section title="Before your visit">
      <Group>
        <LinkRow icon={ClipboardList} tone={done ? 'success' : 'brand'} title={done ? 'Health form sent' : 'Fill your health form'} value={done ? 'You can still change it' : `About ${form.minutes} minutes. It saves time on the call.`}
          onPress={() => router.push({ pathname: '/intake/[form]', params: { form: form.id, appointmentId: a.appointmentId } })} />
        {!a.anonymous ? <LinkRow icon={ShieldCheck} tone="sky" title="What the doctor will see" value="Review or change it" onPress={() => router.push({ pathname: '/record/visit', params: { appointmentId: a.appointmentId, doctor: doctorName(a) } })} last={!timed} /> : null}
        {timed && on.data === false ? <LinkRow icon={Bell} tone="warning" title="Remind me" value="It never says what the visit is about" onPress={() => void remind()} /> : null}
        {timed ? <LinkRow icon={Calendar} tone="mauve" title="Add to my calendar" value="Saved as “Amruni appointment”" onPress={() => void addToCalendar(a).then((ok) => { if (!ok) snack.show('Could not open your calendar.'); })} last /> : null}
      </Group>
    </Section>
  );
}
