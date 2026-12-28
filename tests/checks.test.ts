import test from 'node:test';
import assert from 'node:assert/strict';
import { nextOf, optionsOf, SKIPPED, toolById, TOOLS } from '../src/data/tools.ts';

const run = (id: string, pick: (values: number[], i: number) => number) => {
  const t = toolById(id)!; const a: number[] = []; let i = 0;
  while (i < t.items.length) { a[i] = pick(optionsOf(t, i).map((o) => o.value), i); const n = nextOf(t, i, a); for (let k = i + 1; k < n; k++) a[k] = SKIPPED; i = n; }
  return { t, a, r: t.result(a) };
};
const low = (v: number[]) => Math.min(...v), high = (v: number[]) => Math.max(...v);

for (const t of TOOLS) test(`${t.id}: reaches a result from either end`, () => {
  for (const p of [low, high]) { const { r } = run(t.id, p); assert.ok(Number.isFinite(r.score)); assert.ok(r.headline && r.body && r.summary); }
  t.items.forEach((x, i) => { assert.ok(x.text); assert.ok(optionsOf(t, i).length >= 2); });
});
test('published totals', () => {
  assert.equal(run('phq9', high).r.score, 27); assert.equal(run('gad7', high).r.score, 21); assert.equal(run('epds', high).r.score, 30);
  assert.equal(run('phq9', (v, i) => (i < 4 ? 1 : 0)).r.headline, 'Minimal range');
  assert.equal(run('phq9', (v, i) => (i < 5 ? 1 : 0)).r.headline, 'Mild range');
});
test('any self-harm answer opens help, whatever the total', () => {
  assert.ok(toolById('phq9')!.risk!(8, 1)); assert.ok(!toolById('phq9')!.risk!(8, 0)); assert.ok(!toolById('phq9')!.risk!(0, 3));
  assert.ok(toolById('epds')!.risk!(9, 1)); assert.ok(toolById('srq20')!.risk!(16, 1));
});
test('lowest and highest results of every check', () => {
  const ends: Record<string, [string, string]> = { phq9: ['self', 'doctor'], gad7: ['self', 'doctor'], epds: ['self', 'doctor'], dass21: ['self', 'doctor'], srq20: ['self', 'counsellor'], cssrs: ['self', 'doctor'], asrm: ['self', 'doctor'], menopause: ['self', 'doctor'], pcl5: ['self', 'doctor'], vanderbilt: ['self', 'doctor'], hamd: ['doctor', 'doctor'], olife: ['doctor', 'doctor'] };
  assert.deepEqual(TOOLS.map((t) => t.id).sort(), Object.keys(ends).sort());
  for (const [id, want] of Object.entries(ends)) assert.deepEqual([run(id, low).r.care, run(id, high).r.care], want, id);
});
test('a risk answer never ends on "minimal" with nothing but Done', () => {
  for (const t of TOOLS.filter((x) => x.risk && x.id !== 'cssrs')) t.items.forEach((_, i) => {
    for (const o of optionsOf(t, i)) if (t.risk!(i, o.value)) {
      const { r } = run(t.id, (v, k) => (k === i ? o.value : low(v)));
      assert.notEqual(r.care, 'self', t.id); assert.doesNotMatch(`${r.headline} ${r.body}`, /minimal|usual range|nothing stands out|keep checking in/i, t.id);
    }
  });
});
test('DASS-21 doubles its totals', () => assert.deepEqual(run('dass21', high).r.lines!.map((l) => l.note), ['42 of 42', '42 of 42', '42 of 42']));
test("a child's signs over the line are never called nothing", () => {
  const { r } = run('vanderbilt', (v, i) => (i < 9 ? 3 : low(v))); assert.equal(r.care, 'doctor'); assert.doesNotMatch(r.headline, /nothing/i);
});
