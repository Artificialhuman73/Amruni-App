import assert from 'node:assert/strict';
import { test } from 'node:test';
import { kindOf, lightAt, moonAt, picturesFor, skyOf } from '../src/features/journal/sky.ts';

const CODES = [0, 1, 2, 3, 45, 48, 51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 71, 73, 75, 77, 80, 81, 82, 85, 86, 95, 96, 99];
test('sky: every code of the weather service has its own sky, and an unknown one has none', () => {
  for (const c of CODES) assert.ok(kindOf(c), String(c));
  assert.equal(kindOf(42), undefined);
  assert.equal(kindOf(2)?.sky, 'partly'); assert.equal(kindOf(45)?.sky, 'fog'); assert.equal(kindOf(3)?.sky, 'overcast');
  assert.ok(kindOf(51)!.fall < kindOf(63)!.fall && kindOf(63)!.fall < kindOf(65)!.fall);
});
test('sky: an old entry still gets a sky from its mood', () => {
  assert.equal(skyOf({ code: -1, id: 'x', label: 'x', mood: 'storm', isDay: true, tempC: null }).sky, 'storm');
  assert.equal(skyOf({ code: 0, id: 'wet', label: 'Rain', mood: 'wet', isDay: true, tempC: 22 }).sky, 'rain');
});
test('sky: dawn and dusk follow the sun of that place', () => {
  const at = (t: string, day: boolean) => lightAt(`2026-12-29T${t}`, '2026-12-29T06:41', '2026-12-29T18:03', day);
  assert.equal(at('06:20', false), 'dawn'); assert.equal(at('07:10', true), 'dawn'); assert.equal(at('07:30', true), 'day');
  assert.equal(at('17:40', true), 'dusk'); assert.equal(at('18:30', false), 'dusk'); assert.equal(at('19:00', false), 'night'); assert.equal(at('02:00', false), 'night');
  assert.equal(lightAt(undefined, undefined, undefined, true), 'day');
});
test('sky: the moon keeps its month', () => {
  // Known full moon 24 Dec 2026, 01:28 UTC, and new moon 9 Dec 2026, 00:52 UTC.
  assert.ok(moonAt(new Date('2026-12-24T01:28:00Z')).lit > 0.98);
  assert.ok(moonAt(new Date('2026-12-09T00:52:00Z')).lit < 0.02);
  assert.equal(moonAt(new Date('2026-12-09T00:52:00Z')).up, false);
});
test('sky: a night never borrows a day', () => {
  for (const c of CODES) for (const p of picturesFor(kindOf(c)!.sky, 'night')) assert.match(p, /-night$/);
});
