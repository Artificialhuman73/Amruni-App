import assert from 'node:assert/strict';
import { test } from 'node:test';

process.env.TZ = 'Asia/Kolkata';
const { dayFrom } = await import('../src/lib/dates.ts');

test('a moment after midnight in India belongs to the new day', () => {
  assert.equal(dayFrom('2026-12-27T19:30:00Z'), '2026-12-28');
  assert.equal(dayFrom('2026-12-27T19:30:00.123456+00:00'), '2026-12-28');
  assert.equal(dayFrom('2026-12-27 19:30:00'), '2026-12-28');
  assert.equal(dayFrom('2026-12-27T10:00:00Z'), '2026-12-27');
});
test('a plain date and an unreadable one are left alone', () => {
  assert.equal(dayFrom('2026-12-27'), '2026-12-27');
  assert.equal(dayFrom(''), '');
  assert.equal(dayFrom('2026-12-27Tsoon'), '2026-12-27');
});
