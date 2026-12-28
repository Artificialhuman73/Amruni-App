import type { Camp } from '@/services/endpoints';
import { clock, fmt } from '@/lib/dates';
export const campDates = (x: Camp) => `${fmt(x.startsOn, { weekday: 'short', day: 'numeric', month: 'short' })}${x.endsOn && x.endsOn !== x.startsOn ? ` to ${fmt(x.endsOn, { day: 'numeric', month: 'short' })}` : ''}`;
export const campTimes = (x: Camp) => (x.startTime ? `${clock(x.startTime)}${x.endTime ? ` to ${clock(x.endTime)}` : ''}` : null);
export const campPrice = (x: Camp) => (x.fee ? `₹${x.fee}` : 'Free');
