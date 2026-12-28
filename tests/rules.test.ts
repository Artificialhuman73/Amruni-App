import test from 'node:test';
import assert from 'node:assert/strict';
import { cycleView } from '../src/lib/cycle.ts';
import { addDays, ageFromDob, clock, daysInMonth, diffDays } from '../src/lib/dates.ts';
import { COUNTRIES, e164, isIndian, isValidNational, national, toServerPhone, waLink } from '../src/lib/phone.ts';
import { things, LEAD, type Facts } from '../src/features/home/now.ts';
import { ALLOPATHY, rupees, systemOf } from '../src/lib/specialty.ts';
import { TRIAGE } from '../src/data/triage.ts';
import { SHELF } from '../src/data/learn.ts';

const IN = COUNTRIES.find((c) => c.code === 'IN')!;
test('dates cross months and leap years', () => {
  assert.equal(addDays('2028-02-28', 1), '2028-02-29'); assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(diffDays('2026-12-28', '2027-01-04'), 7); assert.equal(daysInMonth(2028, 1), 29);
  assert.equal(ageFromDob('2008-12-29', '2026-12-28'), 17); assert.equal(ageFromDob('2008-12-28', '2026-12-28'), 18);
  assert.equal(clock('00:05'), '12:05 am'); assert.equal(clock('12:00'), '12:00 pm');
});
test('phone numbers', () => {
  assert.equal(national('+91 98765 43210', IN), '9876543210'); assert.ok(isValidNational('9876543210', IN)); assert.ok(!isValidNational('1234567890', IN));
  assert.equal(toServerPhone('9876543210', IN), '9876543210'); assert.equal(e164('9876543210'), '+919876543210');
  assert.ok(!isIndian('+447911123456')); assert.equal(waLink('9876543210', 'hi there'), 'https://wa.me/919876543210?text=hi%20there');
});
test('a 28 day cycle', () => {
  const c = { lastPeriodStart: '2026-12-01', cycleLength: 28, periodLength: 5, loggedDays: {} };
  const v = cycleView(c, '2026-12-14');
  assert.equal(v.ovulationDate, '2026-12-15'); assert.equal(v.nextPeriod, '2026-12-29'); assert.equal(v.cycleDay, 14); assert.equal(v.phase, 'ovulation');
  assert.equal(v.fertileDays[0], '2026-12-10'); assert.equal(v.fertileDays.at(-1), '2026-12-15');
  assert.equal(cycleView(c, '2026-12-03').phase, 'menstrual');
});
test('a late period is late, not a new cycle', () => {
  const v = cycleView({ lastPeriodStart: '2026-11-20', cycleLength: 28, periodLength: 5, loggedDays: {} }, '2026-12-28');
  assert.notEqual(v.phase, 'menstrual'); assert.equal(v.cycleDay, 39); assert.equal(v.late, 10);
  const old = cycleView({ lastPeriodStart: '2026-08-01', cycleLength: 28, periodLength: 5, loggedDays: {} }, '2026-12-28');
  assert.equal(old.stale, true); assert.equal(old.cycleDay, null); assert.equal(old.late, 0);
});
const base: Facts = { now: new Date('2026-12-28T10:00:00'), date: '2026-12-28', formSent: false, requests: [], doses: [], postnatal: false, unread: 0 };
test('Home leads with what cannot wait', () => {
  assert.deepEqual(things(base), []);
  const t = things({ ...base, period: { date: '2026-12-29', inDays: 1 }, doses: [{ id: 'm', name: 'Iron', dose: '1 tab', slot: '09:00', taken: false } as never] });
  assert.equal(t[0].kind, 'dose'); assert.ok(t[0].score > LEAD); assert.equal(t[1].kind, 'period');
});
test('content points at things that exist', () => {
  for (const g of TRIAGE) for (const x of g.items) assert.ok(ALLOPATHY.includes(x.spec) || systemOf(x.spec) !== 'allopathy', x.spec);
  assert.equal(new Set(SHELF.map((a) => a.id)).size, SHELF.length); assert.equal(rupees(0), 'Free'); assert.equal(rupees(1200), '₹1,200');
});
