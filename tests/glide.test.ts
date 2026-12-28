import assert from 'node:assert/strict';
import { test } from 'node:test';
import { glide } from '../src/ui/bloom/glide.ts';

// Petal depth across the seven named moods.
const V = [0.35, 0.17, 0.075, 0.05, 0.13, 0.21, 0.29];
const at = (x: number) => { const i = Math.min(5, Math.floor(x)); const p = (n: number) => V[Math.min(6, Math.max(0, n))]; return glide(p(i - 1), p(i), p(i + 1), p(i + 2), x - i); };

test('a glide meets every named mood exactly and never goes past its neighbours', () => {
  V.forEach((v, i) => assert.ok(Math.abs(at(i) - v) < 1e-9));
  for (let x = 0; x <= 6; x += 0.01) {
    const i = Math.min(5, Math.floor(x));
    assert.ok(at(x) >= Math.min(V[i], V[i + 1]) - 1e-9 && at(x) <= Math.max(V[i], V[i + 1]) + 1e-9);
  }
});

test('a glide does not change pace suddenly at a named mood', () => {
  const e = 1e-4;
  for (let i = 1; i < 6; i++) {
    const before = (at(i) - at(i - e)) / e; const after = (at(i + e) - at(i)) / e;
    assert.ok(Math.abs(before - after) < 0.002, `mood ${i}`);
  }
});
