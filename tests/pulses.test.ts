import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BREATH_IN_PULSES, BREATH_OUT_PULSES, CAMELLIA_PULSES, MOOD_PULSES, holdPulses } from '../src/lib/pulses.ts';

const FORCE = ['tick', 'soft', 'light', 'medium', 'heavy'];
const gaps = (p: { at: number }[]) => p.slice(1).map((x, i) => x.at - p[i].at);

test('the SOS hold only ever gets faster and stronger, and stops before the alert', () => {
  const p = holdPulses(3000);
  assert.equal(p[0].at, 0);
  assert.equal(p[0].feel, 'soft');
  assert.equal(p.at(-1)!.feel, 'heavy');
  assert.ok(p.at(-1)!.at < 3000 && p.at(-1)!.at > 2800);
  const g = gaps(p);
  g.slice(1).forEach((x, i) => assert.ok(x <= g[i] + 1, `gap ${i} grew`));
  assert.ok(Math.min(...g) >= 70, 'each beat can still be told apart');
  p.slice(1).forEach((x, i) => assert.ok(FORCE.indexOf(x.feel) >= FORCE.indexOf(p[i].feel)));
});

test('the camellia builds to its heart, then softens and rests before it stops moving', () => {
  const top = CAMELLIA_PULSES.findIndex((x) => x.feel === 'medium');
  const f = CAMELLIA_PULSES.map((x) => FORCE.indexOf(x.feel));
  f.slice(1, top + 1).forEach((x, i) => assert.ok(x >= f[i]));
  f.slice(top + 1).forEach((x, i) => assert.ok(x < f[top + i]));
  assert.ok(gaps(CAMELLIA_PULSES).every((x) => x >= 0.09));
  assert.ok(CAMELLIA_PULSES.at(-1)!.at < 3.4);
});

test('the mood flower slows down as it settles', () => {
  const g = gaps(MOOD_PULSES);
  g.slice(1).forEach((x, i) => assert.ok(x > g[i]));
  assert.ok(MOOD_PULSES.at(-1)!.at < 1100);
});

test('a breath in quickens and ends before the breath out begins', () => {
  const gaps = BREATH_IN_PULSES.slice(1).map((p, i) => p.at - BREATH_IN_PULSES[i].at);
  assert.ok(gaps.every((g, i) => i === 0 || g < gaps[i - 1]));
  assert.ok(BREATH_IN_PULSES.at(-1)!.at < 4000);
  assert.equal(BREATH_OUT_PULSES.length, 1);
});
