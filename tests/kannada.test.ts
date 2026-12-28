import test from 'node:test';
import assert from 'node:assert/strict';
import { KN, KN_PATTERNS } from '../src/data/kn.ts';

test('every translation is Kannada and keeps every number', () => {
  for (const [en, kn] of Object.entries(KN)) {
    assert.match(kn, /[\u0C80-\u0CFF]/, en);
    // A wrong helpline digit is the one mistake that must never ship.
    assert.deepEqual((kn.match(/\d+/g) ?? []).sort(), (en.match(/\d+/g) ?? []).sort(), en);
  }
});
test('patterns use every part they capture', () => {
  for (const [re, out] of KN_PATTERNS) { const n = new RegExp(`${re.source}|`).exec('')!.length - 1; for (let i = 1; i <= n; i++) assert.ok(out.includes(`{${i}}`), String(re)); }
});
test('the emergency signs and every concern are translated', async () => {
  const { NOW, TRIAGE } = await import('../src/data/triage.ts');
  for (const s of [...NOW, ...TRIAGE.flatMap((g) => [g.title, ...g.items.map((i) => i.label)])]) assert.ok(KN[s], s);
});
test('every self-check name and result can be read in Kannada', async () => {
  const { TOOLS, optionsOf } = await import('../src/data/tools.ts');
  const has = (s: string) => assert.ok(KN[s] || KN_PATTERNS.some(([re]) => re.test(s)), s);
  for (const t of TOOLS) {
    has(t.label); has(t.for);
    // Every level of the scale, and each question answered at its highest alone, reaches every band.
    const opts = t.items.map((_, i) => optionsOf(t, i).map((o) => o.value).sort((a, b) => a - b));
    const runs: number[][] = [];
    for (let k = 0; k <= t.items.length; k++) for (const at of [0, 1, 2, 3, 4]) runs.push(opts.map((o, i) => (i < k ? o[Math.min(at, o.length - 1)] : o[0])), opts.map((o, i) => (i >= k ? o[Math.min(at, o.length - 1)] : o[0])));
    for (let k = 0; k < t.items.length; k++) runs.push(opts.map((o, i) => (i === k ? o[o.length - 1] : o[0])));
    for (const a of runs) { const r = t.result(a); has(r.headline); has(r.body); for (const l of r.lines ?? []) { has(l.label); has(l.value); if (l.note) has(l.note); } }
  }
});
