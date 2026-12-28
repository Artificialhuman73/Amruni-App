import { createEventInCalendarAsync } from 'expo-calendar/legacy';
import type { Appointment } from '@/services/endpoints';
import { startOf } from './appointments';

/** Opens the phone's own "new event" page. The words stay generic: calendars are often shared. */
export async function addToCalendar(a: Pick<Appointment, 'date' | 'time'>): Promise<boolean> {
  const s = startOf(a);
  if (!s) return false;
  try {
    await createEventInCalendarAsync({ title: 'Amruni appointment', startDate: s, endDate: new Date(s.getTime() + 30 * 60_000), notes: 'Open Amruni at the time to join.' });
    return true;
  } catch { return false; }
}
