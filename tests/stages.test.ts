import test from 'node:test';
import assert from 'node:assert/strict';
import { fittingStage, goalsFor, stageFromServer, stageLabel, stagesFor, suggestStage } from '../src/lib/lifeStage.ts';
import { concernsFor } from '../src/data/triage.ts';
import { postFits, tagsFor } from '../src/features/community/tags.ts';
import { formForSpecialty, dangerIn, sectionsFor, FORMS } from '../src/data/caseHistory.ts';
import { itemText, toolById, toolFits, TOOLS } from '../src/data/tools.ts';

const FEMALE = /period|menstru|pregnan|menopaus|gynae|cycle/i;
const born = (age: number) => { const d = new Date(); return `${d.getFullYear() - age}-01-01`; };

test('a man is never placed in or shown a stage about periods, pregnancy or menopause', () => {
  for (const age of [12, 19, 25, 39, 45, 58, 70, null]) {
    for (const s of stagesFor('male', age, false)) assert.doesNotMatch(`${s.label} ${s.desc}`, FEMALE);
    for (const from of ['adolescent', 'reproductive', 'postpartum', 'menopause', 'elderly', null]) assert.doesNotMatch(stageLabel(fittingStage(stageFromServer(from), { gender: 'male', age, cycles: false })), /menopause|reproductive|adolescence|baby/i);
  }
});
test('stages by age', () => {
  assert.equal(suggestStage(born(15)), 'adolescence'); assert.equal(suggestStage(born(30)), 'reproductive'); assert.equal(suggestStage(born(48)), 'perimenopause');
  assert.equal(suggestStage(born(48), true, 'stopped'), 'menopause'); assert.equal(suggestStage(born(70)), 'ageing'); assert.equal(suggestStage(born(30), false), 'adult');
  for (let age = 10; age < 100; age++) for (const cycles of [true, false]) { const g = cycles ? 'female' : 'male'; const s = suggestStage(born(age), cycles); assert.ok(stagesFor(g, age, cycles).some((x) => x.id === s), `${age} ${s}`); }
});
test('a stage that fits is kept', () => assert.equal(fittingStage('pregnancy', { gender: 'female', age: 30, cycles: true }), 'pregnancy'));
test('goals for men', () => { for (const g of goalsFor(false, 30, 'adult')) assert.doesNotMatch(`${g.label} ${g.desc}`, FEMALE); });
test('what is troubling you, for men', () => {
  for (const g of concernsFor(false)) { assert.doesNotMatch(g.title, FEMALE); for (const i of g.items) assert.doesNotMatch([i.label, i.spec, i.second, i.firstMen ?? i.first].join(' '), /period|menstru|pregnan|menopaus|gynae|women/i); }
});
test('a man booking a fertility visit gets the general form', () => { assert.equal(formForSpecialty('Fertility', false).id, 'general'); assert.notEqual(formForSpecialty('Fertility').id, 'general'); });
test('self-checks fit the person, however they are opened', () => {
  const man = { cycles: false, minor: false }; const girl = { cycles: true, minor: true };
  assert.equal(toolFits(toolById('epds')!, man), false); assert.equal(toolFits(toolById('menopause')!, girl), false); assert.equal(toolFits(toolById('pcl5')!, girl), false); assert.equal(toolFits(toolById('phq9')!, girl), true);
  for (const t of TOOLS.filter((x) => toolFits(x, man))) for (const i of t.items) assert.doesNotMatch(itemText(i, false), /\byour periods?\b|pregnan|menopaus/i);
});
test('danger is caught in the part where it is said', () => {
  const ctx = { cycles: true, gender: 'female', age: 30, periods: 'yes' };
  const danger = (id: string, field: string, value: unknown) => { const f = FORMS.find((x) => x.id === id)!; const a = { [field]: value }; const s = sectionsFor(f, a, ctx).find((x) => x.fields.some((y) => y.id === field)); assert.ok(s, `${id} has ${field}`); return dangerIn(s, a); };
  assert.equal(danger('counselling', 'srq17', true), 'harm'); assert.equal(danger('counselling', 'srq17', false), null);
  const psych = FORMS.find((f) => f.sections.some((s) => s.fields.some((x) => x.id === 'harmPast')))!.id;
  assert.equal(danger(psych, 'harmPast', 'Recently'), 'harm'); assert.equal(danger(psych, 'harmPast', 'No'), null);
  const hurt = FORMS.find((f) => f.sections.some((s) => s.fields.some((x) => (x.options ?? []).includes('Someone is hurting me, or I feel unsafe'))))!.id;
  assert.equal(danger(hurt, 'redFlags', ['Someone is hurting me, or I feel unsafe']), 'unsafe');
  assert.equal(danger('general', 'redFlags', ['Severe chest pain']), 'medical'); assert.equal(danger('general', 'redFlags', ['None of these']), null);
});
test('community spaces and posts for men', () => {
  const tags = ['menstruation', 'mental-health', 'pregnancy-postpartum', 'pcos-hormones', 'random'].map((id) => ({ id }));
  assert.deepEqual(tagsFor(tags, false).map((t) => t.id), ['mental-health', 'random']); assert.equal(tagsFor(tags, true).length, 5);
  assert.equal(postFits({ tags: ['menstruation'] }, false), false); assert.equal(postFits({ tags: ['menstruation'] }, true), true); assert.equal(postFits({ tags: ['menstruation'], isMine: true }, false), true);
});
test('help with studies is offered to students and to anyone under 18', () => {
  const has = (age: number | null, student: boolean) => goalsFor(true, age, 'adult', student).some((g) => g.id === 'student');
  assert.equal(has(24, false), false);
  assert.equal(has(24, true), true);
  assert.equal(has(16, false), true);
  assert.equal(has(50, true), false);
  assert.equal(has(null, false), false);
});
