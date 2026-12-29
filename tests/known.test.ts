import test from 'node:test';
import assert from 'node:assert/strict';
import { fillIn, knownFor, periodStarts, sourceOf, TICKS, type KnownInput } from '../src/data/known.ts';
import { answered, FORMS, optionLabel, type Ctx, type FieldDef } from '../src/data/caseHistory.ts';
import { CONDITION_GROUPS } from '../src/data/conditions.ts';

const now = '2026-12-29';
const ctx: Ctx = { cycles: true, gender: 'female', age: 32, periods: 'yes' };
const cycle = { lastPeriodStart: '2026-12-12', cycleLength: 28, periodLength: 5, loggedDays: {} };
const base: KnownInput = { cycles: true, pregnant: false, cycle, profile: {}, conditions: [], allergies: [], meds: [] };
const know = (x: Partial<KnownInput> = {}) => knownFor({ ...base, ...x }, now);
const val = (x: Partial<KnownInput>, id: string) => know(x)[id]?.value;
const fields = FORMS.flatMap((f) => f.sections.flatMap((s) => s.fields)) as FieldDef[];

test('a period logged in Track is not asked for again', () => {
  assert.equal(val({}, 'lmp'), '2026-12-12');
  assert.equal(val({ cycles: false }, 'lmp'), undefined);
  assert.equal(val({ cycle: { ...cycle, lastPeriodStart: '2026-08-01' } }, 'lmp'), undefined, 'too old to assume');
});
test('28 and 5 are told to a doctor only when they are her own numbers', () => {
  const logged = { ...cycle, loggedDays: { '2026-12-12': { flow: 'medium' } } };
  assert.equal(val({ cycle: logged }, 'cycleLen'), undefined); assert.equal(val({ cycle: logged }, 'bleedDays'), undefined);
  assert.equal(val({}, 'cycleLen'), '28', 'entered in the set-up sheet'); assert.equal(val({ cycle: logged, told: true }, 'cycleLen'), '28');
  assert.equal(val({ told: true }, 'cycleLen'), '28'); assert.equal(val({ told: true }, 'bleedDays'), '5');
  assert.equal(val({ cycle: { ...cycle, cycleLength: 31 } }, 'cycleLen'), '31');
  assert.equal(val({ learned: 33 }, 'cycleLen'), '33'); assert.equal(val({ cycle: logged, learned: 33 }, 'bleedDays'), undefined);
});
test('period starts come from the log, newest first, and spotting starts nothing', () => {
  const day = (flow: string) => ({ flow });
  const c = { ...cycle, loggedDays: { '2026-10-14': day('light'), '2026-10-15': day('heavy'), '2026-11-13': day('medium'), '2026-11-30': day('spotting'), '2026-12-12': day('medium'), '2026-12-14': day('light') } };
  assert.deepEqual(periodStarts(c), ['2026-12-12', '2026-11-13', '2026-10-14']);
  assert.deepEqual(val({ cycle: c }, 'irregularDates'), ['2026-12-12', '2026-11-13', '2026-10-14']);
});
test('the record becomes ticks, and conditions of the mind and HIV are left to the person', () => {
  assert.deepEqual(val({ conditions: ['hypothyroid', 'diabetes_t2', 'pcos'] }, 'illnesses'), ['Diabetes', 'Thyroid problem']);
  for (const id of ['depression', 'anxiety', 'bipolar', 'ptsd', 'ocd', 'eating_disorder', 'hiv']) assert.deepEqual(Object.keys(know({ conditions: [id] })).filter((k) => !['lmp', 'cycleLen', 'bleedDays'].includes(k)), [], id);
});
test('family history is read phrase by phrase', () => {
  assert.deepEqual(val({ profile: { familyHistory: 'Diabetes, no cancer, thyroid' } }, 'familyIll'), ['Diabetes', 'Thyroid problem']);
  assert.equal(val({ profile: { familyHistory: 'None' } }, 'familyIll'), undefined);
});
test('every tick and condition we map to is really there', () => {
  const ids = new Set(CONDITION_GROUPS.flatMap((g) => g.items.map((i) => i.id)));
  for (const [id, ticks] of Object.entries(TICKS)) {
    const f = fields.find((x) => x.id === id); assert.ok(f, id);
    for (const [t, from] of Object.entries(ticks)) { assert.ok(f.options!.map(optionLabel).includes(t), `${id}: ${t}`); for (const c of from) assert.ok(ids.has(c), c); }
  }
});
test('filling in fits the question, and never replaces an answer', () => {
  const k = know({ told: true, meds: [{ name: 'Thyronorm', dose: '50 mcg' }], profile: { smoking: 'Daily', alcohol: 'Weekly', activity: 'A little', sleepHours: 6.5, diet: 'Eggs' } });
  for (const f of FORMS) {
    const a = fillIn(f.sections, {}, ctx, k);
    for (const x of f.sections.flatMap((s) => s.fields)) if (answered(a[x.id])) {
      const v = a[x.id]; const o = x.options?.map(optionLabel);
      if (o) assert.ok((Array.isArray(v) ? v : [v]).every((y) => o.includes(y as string)), `${f.id} ${x.id}`);
      if (x.kind === 'number') assert.ok(Number(v) >= x.min! && Number(v) <= x.max!, x.id);
    }
  }
  const general = FORMS.find((f) => f.id === 'general')!;
  const a = fillIn(general.sections, { lmp: '2026-12-01' }, ctx, k);
  assert.equal(a.lmp, '2026-12-01'); assert.equal(sourceOf(k, 'lmp', a.lmp), undefined);
  assert.equal(a.medsNow, 'Thyronorm 50 mcg'); assert.equal(sourceOf(k, 'medsNow', a.medsNow), 'From your medicines'); assert.equal(a.smoke, 'Now');
});
test('every number question has a wheel that lands on its resting place', () => {
  for (const f of fields.filter((x) => x.kind === 'number')) { const r = f.rest ?? f.min!; assert.ok(r >= f.min! && r <= f.max!, f.id); assert.equal(((r - f.min!) / (f.step ?? 1)) % 1, 0, f.id); }
});
