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
