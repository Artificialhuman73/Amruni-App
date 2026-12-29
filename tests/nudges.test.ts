import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addDays, diffDays } from '../src/lib/dates.ts';
import { TOOLS } from '../src/data/tools.ts';
import { GENTLE, GOODBYE, PLAYFUL, heavyCheck, planNudges, WEEKLY, type Nudge } from '../src/lib/nudges.ts';
import { KN } from '../src/data/kn.ts';

const today = '2026-12-29'; // a Tuesday
const nudge = (pace: Nudge['pace'], since = today): Nudge => ({ pace, at: '20:30', since });
const plan = (n: Nudge | undefined, written: string[] = [], more = {}) => planNudges({ nudge: n, today, written, low: false, sundayTaken: false, ...more });

test('nudges: nothing before she says yes, or after she says off', () => {
  assert.deepEqual(plan(undefined), []); assert.deepEqual(plan(nudge('off')), []);
});
test('nudges: never on a day with an entry', () => {
  assert.equal(plan(nudge('daily'))[0].date, today);
  assert.equal(plan(nudge('daily'), [today])[0].date, '2026-12-30');
});
test('nudges: three evenings a week, and Sunday is left to the weekly check-in', () => {
  assert.deepEqual(plan(nudge('few')).slice(0, 4).map((x) => x.date), ['2026-12-29', '2026-12-31', '2027-01-02', '2027-01-05']);
  assert.ok(plan(nudge('daily')).some((x) => x.date === '2027-01-03'));
  assert.ok(!plan(nudge('daily'), [], { sundayTaken: true }).some((x) => x.date === '2027-01-03'));
});
test('nudges: ignored, they thin out, say goodbye and stop', () => {
  for (const p of ['few', 'daily'] as const) {
    const all = plan(nudge(p)); const late = all.filter((x) => diffDays(today, x.date) > 7);
    assert.deepEqual(late.map((x) => x.body), [WEEKLY, WEEKLY, GOODBYE]);
    assert.ok(all.length <= 11);
  }
  assert.deepEqual(plan(nudge('daily', addDays(today, -29))), []);
  assert.ok(plan(nudge('daily', addDays(today, -40)), [addDays(today, -1)]).length > 5, 'writing starts it over');
});
test('nudges: no line twice running, and none are jokes after a hard day', () => {
  const all = plan(nudge('daily'));
  all.slice(1).forEach((x, i) => { if (x.body !== WEEKLY) assert.notEqual(x.body, all[i].body); });
  assert.ok(plan(nudge('daily'), [], { low: true }).every((x) => GENTLE.includes(x.body)));
});
test('nudges: the hardest answers to a self-check count as a hard time, the lightest do not', () => {
  for (const id of ['phq9', 'gad7', 'epds', 'dass21', 'pcl5', 'srq20', 'cssrs']) {
    const t = TOOLS.find((x) => x.id === id)!;
    const run = (pick: (v: number[]) => number) => { const r = t.result(t.items.map((q: any) => pick((q.options ?? t.options).map((o: any) => o.value)))); return heavyCheck({ tool: id, score: r.score, summary: r.summary }); };
    assert.ok(run((v) => Math.max(...v)), id); assert.ok(!run((v) => Math.min(...v)), id);
  }
});
test('nudges: a lock screen gives nothing away, and every line has its Kannada', () => {
  for (const s of [...PLAYFUL, ...GENTLE, WEEKLY, GOODBYE]) {
    assert.doesNotMatch(s, /journal|diary|write|mood|feeling|health|doctor|period|pregnan|streak|miss(ed)?\b|last/i, s);
    assert.ok(KN[s], s); assert.ok(s.length <= 60, s);
  }
});
