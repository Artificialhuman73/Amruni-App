import test from 'node:test';
import assert from 'node:assert/strict';
import { cycleView, learnedCycle, pregnancyView, sincePregnant, startAfterLog, withoutGuesses, type CycleState, type PregnancyState } from '../src/lib/cycle.ts';
import { addDays, fmtRange } from '../src/lib/dates.ts';
import { fertilityModel } from '../src/lib/fertility.ts';
import { bmiCategory, gainCorridorAtWeek, isPlausibleWeight, personalRange, pregnancyWeightView } from '../src/lib/pregnancyWeight.ts';

const base: CycleState = { lastPeriodStart: '2026-03-01', cycleLength: 28, periodLength: 5, loggedDays: {} };
const log = (c: CycleState, date: string, flow: string | null): CycleState => ({ ...c, lastPeriodStart: startAfterLog(c, date, flow), loggedDays: { ...c.loggedDays, [date]: { flow, symptoms: [] } } });
const preg = (x: Partial<PregnancyState>): PregnancyState => ({ lastPeriodStart: null, dueDateOverride: null, prePregnancyWeightKg: null, heightCm: null, trustedContacts: [], weightLogs: [], kickCounts: {}, loggedDays: {}, ...x });

test('a 28 day cycle: next period, ovulation and the six fertile days', () => {
  const v = cycleView(base, '2026-03-10');
  assert.equal(v.nextPeriod, '2026-03-29'); assert.equal(v.ovulationDate, '2026-03-15'); assert.equal(v.cycleDay, 10); assert.equal(v.late, 0);
  assert.deepEqual(v.fertileDays, ['2026-03-10', '2026-03-11', '2026-03-12', '2026-03-13', '2026-03-14', '2026-03-15']);
});
test('longer and shorter cycles move ovulation, not the two weeks after it', () => {
  for (const len of [21, 28, 35, 45]) { const v = cycleView({ ...base, cycleLength: len }, '2026-03-02'); assert.equal(addDays(v.ovulationDate!, 14), v.nextPeriod); }
});
test('late counts on instead of starting a cycle nobody had', () => {
  assert.equal(cycleView(base, '2026-03-29').late, 0);
  const v = cycleView(base, '2026-04-02'); assert.equal(v.late, 4); assert.equal(v.cycleDay, 33);
  const old = cycleView(base, '2026-07-01'); assert.equal(old.stale, true); assert.equal(old.cycleDay, null);
});
test('across a new year and a leap day', () => {
  assert.equal(cycleView({ ...base, lastPeriodStart: '2026-12-20' }, '2026-12-28').nextPeriod, '2027-01-17');
  assert.equal(cycleView({ ...base, lastPeriodStart: '2028-02-10' }, '2028-02-20').nextPeriod, '2028-03-09');
  assert.equal(fmtRange('2026-12-30', '2027-01-01'), '30 Dec to 1 Jan'); assert.equal(fmtRange('2027-01-03', '2027-01-05'), '3 to 5 Jan');
});
test('no guesses once periods have stopped', () => {
  const v = withoutGuesses(cycleView(base, '2026-03-10'));
  assert.deepEqual([v.nextPeriod, v.cycleDay, v.phase, v.late, v.fertileDays.length, v.predictedDays.length], [null, null, null, 0, 0, 0]);
});

test('spotting never starts a period', () => { assert.equal(startAfterLog(base, '2026-03-20', 'spotting'), '2026-03-01'); assert.equal(startAfterLog({ ...base, lastPeriodStart: null }, '2026-03-20', 'spotting'), null); });
test('bleeding between periods is not a new period', () => assert.equal(startAfterLog(base, '2026-03-12', 'light'), '2026-03-01'));
test('the next period starts a new cycle', () => assert.equal(startAfterLog(base, '2026-03-28', 'medium'), '2026-03-28'));
test('days filled in backwards end on the first one', () => {
  let c: CycleState = { ...base, lastPeriodStart: null };
  for (const d of ['2026-04-03', '2026-04-02', '2026-04-01']) c = log(c, d, 'medium');
  assert.equal(c.lastPeriodStart, '2026-04-01');
});
test('an old period added later does not replace the latest', () => assert.equal(startAfterLog(base, '2026-01-30', 'heavy'), '2026-03-01'));
test('taking back a mistaken day', () => {
  let c = log(log(base, '2026-03-01', 'medium'), '2026-03-28', 'medium'); assert.equal(c.lastPeriodStart, '2026-03-28');
  c = log(c, '2026-03-28', null); assert.equal(c.lastPeriodStart, '2026-03-01');
  c = log(log(c, '2026-03-29', 'light'), '2026-03-30', 'light'); assert.equal(c.lastPeriodStart, '2026-03-29');
  assert.equal(startAfterLog(c, '2026-03-29', null), '2026-03-30');
});
test('saving symptoms on the first day does not lose a start typed in by hand', () => assert.equal(startAfterLog(base, '2026-03-01', null), '2026-03-01'));

test('due date is 280 days from the last period', () => {
  const v = pregnancyView(preg({ lastPeriodStart: '2026-01-01' }), '2026-03-12'); assert.ok(v.known);
  assert.equal(v.dueDate, '2026-10-08'); assert.equal(v.weeks, 10); assert.equal(v.trimester, 1);
});
test("a doctor's due date sets the week as well", () => {
  const v = pregnancyView(preg({ lastPeriodStart: '2026-01-01', dueDateOverride: '2026-10-22' }), '2026-03-12'); assert.ok(v.known);
  assert.equal(v.dueDate, '2026-10-22'); assert.equal(v.weeks, 8);
});
test('trimesters change at 14 and 28 weeks', () => {
  const at = (w: number) => { const v = pregnancyView(preg({ lastPeriodStart: '2026-01-01' }), addDays('2026-01-01', w * 7)); return v.known && v.trimester; };
  assert.deepEqual([13, 14, 27, 28].map(at), [1, 2, 2, 3]);
});
test('past the due date nothing goes negative', () => { const v = pregnancyView(preg({ dueDateOverride: '2026-03-01' }), '2026-03-20'); assert.ok(v.known); assert.equal(v.daysToGo, 0); assert.equal(v.weeks, 42); });
test('weights from before the pregnancy are left out', () => assert.deepEqual(sincePregnant([{ date: '2025-12-01' }, { date: '2026-01-01' }, { date: '2026-02-01' }], '2026-10-08').map((x) => x.date), ['2026-01-01', '2026-02-01']));

test('fertile window: six days ending on ovulation, then the next one', () => {
  const m = fertilityModel(base, '2026-03-05'); assert.equal(m.windowStart, '2026-03-10'); assert.equal(m.windowEnd, '2026-03-15'); assert.equal(m.days.length, 6);
  assert.equal(fertilityModel(base, '2026-03-16').windowEnd, '2026-04-12'); assert.equal(fertilityModel(base, '2026-08-01').reason, 'stale');
});
test('weight gain ranges end on the published totals', () => {
  const end = { underweight: [12.5, 18], normal: [11.5, 16], overweight: [7, 11.5], obese: [5, 9] };
  for (const [k, [low, high]] of Object.entries(end)) { const x = gainCorridorAtWeek(k, 40)!; assert.ok(Math.abs(x.low - low) < 1e-9 && Math.abs(x.high - high) < 1e-9, k); }
  assert.deepEqual([[45, 160], [55, 160], [70, 160], [80, 160]].map(([w, h]) => bmiCategory(w, h)), ['underweight', 'normal', 'overweight', 'obese']);
});
test('weights that cannot be real are refused', () => {
  assert.equal(isPlausibleWeight(6.2), false); assert.equal(isPlausibleWeight(620), false); assert.equal(isPlausibleWeight(62), true);
  assert.equal(pregnancyWeightView([], { prePregnancyWeightKg: 60, heightCm: 160, currentWeek: 20 }), null); assert.equal(personalRange([{ date: '2026-01-01', weightKg: 60 }]), null);
});
test('the length learned from her own dates decides what is late', () => {
  const ml = { ready: true, cycleLength: { predicted: 35.2 } };
  assert.equal(cycleView(base, '2026-04-01').late, 3); assert.equal(cycleView(learnedCycle(base, ml), '2026-04-01').late, 0); assert.equal(cycleView(learnedCycle(base, ml), '2026-04-07').late, 2);
  assert.equal(learnedCycle(base, { ready: false }).cycleLength, 28); assert.equal(learnedCycle(base, undefined), base); assert.equal(learnedCycle(base, { ready: true, cycleLength: { predicted: 0 } }).cycleLength, 28);
});
