import assert from 'node:assert/strict';
import { test } from 'node:test';
import { choicesOf, retry } from '../src/features/consult/hold.ts';

const base = { reason: 'Poor sleep', anonymous: false, share: { mode: 'all' } };
const held = { choices: choicesOf(base), at: 0 };
const min = 60_000;

test('the same booking is used when nothing changed', () => {
  assert.equal(retry(held, choicesOf({ ...base, reason: ' Poor sleep ' }), 2 * min), 'keep');
});
test('turning on anonymous or sharing less after a cancelled payment makes a new booking', () => {
  assert.equal(retry(held, choicesOf({ ...base, anonymous: true, share: { mode: 'none' } }), 2 * min), 'swap');
  assert.equal(retry(held, choicesOf({ ...base, share: { mode: 'none' } }), 2 * min), 'swap');
  assert.equal(retry(held, choicesOf({ ...base, share: { mode: 'selected', categories: ['a'] } }), 2 * min), 'swap');
});
test('an old hold is never paid for', () => {
  assert.equal(retry(held, held.choices, 6 * min), 'swap');
  assert.equal(retry(held, held.choices, 10 * min), 'fresh');
  assert.equal(retry(held, held.choices, -min), 'fresh');
});
test('the order things were ticked in does not matter', () => {
  const s = (c: string[]) => choicesOf({ ...base, share: { mode: 'selected', categories: c, documentIds: [2, '1'] } });
  assert.equal(s(['a', 'b']), s(['b', 'a']));
});
