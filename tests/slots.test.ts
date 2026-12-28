import test from 'node:test';
import assert from 'node:assert/strict';
import { slotOrder } from '../src/lib/appointments.ts';

const now = new Date(2026, 11, 28, 15, 0);
const at = (s: string | null) => slotOrder(s, now);
test('the soonest visit sorts first, by date before time', () => {
  const list = ['Sun, 03 Jan, 9:00 AM', 'Today, 4:00 PM', 'Wed, 30 Dec, 10:30 AM', 'Tomorrow, 8:00 AM', null];
  assert.deepEqual([...list].sort((a, b) => (at(a) < at(b) ? -1 : 1)), ['Today, 4:00 PM', 'Tomorrow, 8:00 AM', 'Wed, 30 Dec, 10:30 AM', 'Sun, 03 Jan, 9:00 AM', null]);
});
test('a January slot seen in December is next year', () => {
  assert.equal(new Date(at('Sat, 02 Jan, 9:00 AM')).getFullYear(), 2027);
});
