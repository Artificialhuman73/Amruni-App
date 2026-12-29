import test from 'node:test';
import assert from 'node:assert/strict';
import { movedOn } from '../src/data/known.ts';
import { answered, askAgain, carryOver, fieldsFor, formForSpecialty, FORMS, optionLabel, redFlagged, sectionsFor, selfHarmFlag, type Answers, type Ctx } from '../src/data/caseHistory.ts';

const woman: Ctx = { cycles: true, gender: 'female', age: 32, periods: 'yes' };
const man: Ctx = { cycles: false, gender: 'male', age: 40 };
const all = (a: Answers, c: Ctx, f: (typeof FORMS)[number]) => sectionsFor(f, a, c).flatMap((s) => fieldsFor(s, a, c));

/** Opens every branch it can by answering yes, or the last option, to everything shown. */
const walk = (f: (typeof FORMS)[number], c: Ctx) => {
  let a: Answers = {};
  for (let i = 0; i < 6; i++) for (const x of all(a, c, f)) if (!answered(a[x.id])) a = { ...a, [x.id]: x.kind === 'bool' ? true : x.kind === 'multi' ? (x.options ?? []).map(optionLabel).filter((o) => o !== x.exclusive) : x.kind === 'choice' ? optionLabel(x.options!.at(-1)!) : x.kind === 'number' ? x.min ?? 1 : 'x' };
  return a;
};

for (const f of FORMS) {
  test(`${f.id}: every form is usable`, () => {
    for (const c of [woman, man]) {
      if (c === man && ['gynaecology', 'pregnancy', 'fertility', 'menopause'].includes(f.id)) continue;
      const a = walk(f, c); const shown = all(a, c, f);
      assert.ok(shown.length > 5, 'has questions');
      const ids = shown.map((x) => x.id);
      assert.equal(new Set(ids).size, ids.length, `an answer is asked for twice: ${ids.filter((x, i) => ids.indexOf(x) !== i)}`);
      for (const x of shown) {
        if (x.kind === 'choice' || x.kind === 'multi') assert.ok((x.options ?? []).length >= 2, `${x.id} has options`);
        if (x.exclusive) assert.ok(x.options!.map(optionLabel).includes(x.exclusive), `${x.id} offers its "none"`);
        if (x.kind === 'number') assert.ok((x.min ?? 0) < (x.max ?? 1e9), `${x.id} range`);
      }
    }
  });
  test(`${f.id}: a man is never asked about periods or pregnancy`, () => {
    if (['gynaecology', 'pregnancy', 'fertility', 'menopause'].includes(f.id)) return;
    const hits = all(walk(f, man), man, f).filter((x) => /\b(periods?|menstrua\w*|pregnan\w*|menopaus\w*|breastfeed\w*)\b/i.test(`${x.label} ${(x.options ?? []).map(optionLabel).join(' ')}`));
    assert.deepEqual(hits.map((x) => `${x.id}: ${x.label}`), []);
  });
}
test('emergency answers are caught', () => {
  assert.equal(redFlagged({ redFlags: ['None of these'] }), false);
  assert.equal(redFlagged({ redFlags: ['Severe chest pain'] }), true);
  assert.equal(selfHarmFlag({ redFlags: ['Thoughts of ending my life'] }), true);
  assert.equal(selfHarmFlag({ srq17: true }), true);
});
test('specialties find their form', () => {
  assert.equal(formForSpecialty('Homeopathy').id, 'homeopathy');
  assert.equal(formForSpecialty('Something new').id, FORMS[0].id);
});

test('Last answers on a new visit: what goes out of date is dropped and asked again, the rest stays', () => {
  for (const f of FORMS) for (const c of [woman, man]) {
    const old = { ...walk(f, c), _version: 1 }; const a = carryOver(old); const parts = askAgain(f, a, c);
    for (const x of all(a, c, f)) if (/^(redFlags|lmp|pregNow|pregState|harmPast|srq\d+)$/.test(x.id)) {
      assert.ok(!(x.id in a), `${f.id}: ${x.id} is not carried over`);
      assert.ok(sectionsFor(f, a, c).some((s) => parts.includes(s.id) && s.fields.some((y) => y.id === x.id)), `${f.id}: ${x.id} is asked again`);
    }
    if (f.sections.some((s) => s.id === 'safety')) assert.equal(parts[0], 'safety', `${f.id}: emergencies come first`);
    assert.ok(Object.keys(a).length > 3, `${f.id}: the history itself stays`);
  }
});

test('Last answers never carry an old medicine list past a newer one', () => {
  const known = { medsNow: { value: 'Metformin 500 mg', from: 'x' }, periodState: { value: 'Pregnant now', from: 'x' } };
  assert.deepEqual(movedOn({ medsNow: 'Iron tablets', periodState: 'Regular' }, known), ['medsNow', 'periodState']);
  assert.deepEqual(movedOn({ medsNow: 'Metformin 500 mg', medAllergy: 'Penicillin' }, known), []);
  assert.deepEqual(movedOn({}, known), [], 'nothing said last time is simply filled in');
});
