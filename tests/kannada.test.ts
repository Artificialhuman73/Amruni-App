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
