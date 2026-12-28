import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

const store = 'data:text/javascript,' + encodeURIComponent('const m = {}; export const readJSON = async (k, d) => m[k] ?? d; export const writeJSON = async (k, v) => { m[k] = v; }; export const removeKey = async (k) => { delete m[k]; };');
registerHooks({ resolve: (spec, ctx, next) => (spec === '@/lib/storage' ? { url: store, shortCircuit: true } : next(spec, ctx)) });
const { clearMarks, loadMarks, markDose, settleDoses } = await import('../src/lib/doses.ts');

const T = '2026-12-29', Y = '2026-12-28';
const list = [{ id: 'a', slot: '09:00', taken: true }, { id: 'b', slot: '21:00', taken: false }];
const none = { date: '', ticks: {} };
const base = { today: T, listDate: T, fresh: true, marks: none, waiting: new Set<string>() };
const taken = (o: Partial<Parameters<typeof settleDoses>[1]>) => settleDoses(list, { ...base, ...o }).map((d) => d.taken);

test("yesterday's ticks are never today's", () => {
  assert.deepEqual(taken({ listDate: Y }), [false, false]);
  assert.deepEqual(taken({ listDate: Y, fresh: false }), [false, false]);
  assert.deepEqual(taken({ listDate: Y, marks: { date: Y, ticks: { 'a 09:00': true } } }), [false, false]);
});

test('a dose ticked on this phone today stays ticked', () => {
  const marks = { date: T, ticks: { 'b 21:00': true, 'a 09:00': false } };
  assert.deepEqual(taken({ listDate: Y, marks }), [false, true]);
  assert.deepEqual(taken({ fresh: false, marks }), [false, true]);
  assert.deepEqual(taken({ marks, waiting: new Set(['b']) }), [true, true]);
});

test('a new list for today wins once everything is sent', () => {
  assert.deepEqual(taken({ marks: { date: T, ticks: { 'a 09:00': false } } }), [true, false]);
});

test('a course that ended is not due from an old copy', () => {
  assert.deepEqual(settleDoses(list, { ...base, listDate: Y, ended: (id) => id === 'a' }).map((d) => d.id), ['b']);
});

test('only the newest day is kept, and nothing after signing out', async () => {
  await markDose('a', '09:00', Y, true); await markDose('b', '21:00', T, true);
  assert.deepEqual(await loadMarks(), { date: T, ticks: { 'b 21:00': true } });
  await clearMarks();
  assert.deepEqual(await loadMarks(), { date: '', ticks: {} });
});
