import test from 'node:test';
import assert from 'node:assert/strict';
import { indiaToday, isUpcoming, minutesUntil, startOf } from '../src/lib/appointments.ts';
import type { Appointment } from '../src/services/endpoints.ts';

// Run with any TZ: the answers must not depend on where the phone is.
test('a visit starts at the same moment wherever the phone is', () => {
  assert.equal(startOf({ date: '2026-12-29', time: '10:00 AM' })?.toISOString(), '2026-12-29T04:30:00.000Z');
  assert.equal(startOf({ date: '2027-01-01', time: '12:15 AM' })?.toISOString(), '2026-12-31T18:45:00.000Z');
  assert.equal(minutesUntil({ date: '2026-12-29', time: '10:00 AM' }, Date.parse('2026-12-29T04:00:00Z')), 30);
});
test('the day changes at midnight in India', () => {
  assert.equal(indiaToday(Date.parse('2026-12-28T18:29:59Z')), '2026-12-28');
  assert.equal(indiaToday(Date.parse('2026-12-28T18:30:00Z')), '2026-12-29');
});
test('a visit stays upcoming for two hours after it starts', () => {
  const a = { status: 'confirmed', date: '2026-12-29', time: '10:00 AM', createdAt: '' } as unknown as Appointment;
  assert.equal(isUpcoming(a, Date.parse('2026-12-29T06:29:00Z')), true);
  assert.equal(isUpcoming(a, Date.parse('2026-12-29T06:31:00Z')), false);
});
