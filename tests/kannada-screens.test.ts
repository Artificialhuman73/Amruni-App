import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { KN } from '../src/data/kn.ts';
import { orderedFactorGroups, orderedWords } from '../src/features/mood/vocabulary.ts';
import { missingIn, screens } from './english.mjs';
import { FLOWS, SYMPTOMS } from '../src/features/cycle/data.ts';
import { HOOKS } from '../src/features/checks/hooks.ts';
import { optionsOf, TOOLS } from '../src/data/tools.ts';
import { spoken } from '../src/lib/words.ts';
import { greeting } from '../src/lib/dates.ts';

/** Names, codes, and lines made of parts that are each translated on their own. */
const FINE = new Set(['(tabs)', '(onboarding)', '(app)', 'SOS', 'SMS', 'WhatsApp', 'English', 'English · ಕನ್ನಡ', 'DD', 'MM', 'YYYY', 'Am', 'NIMHANS', 'Vandrevala Foundation', 'VioletHarbor192',
  'What is {} for?', '{} with {}', 'Starts {}', 'You pay for {} at a time and nothing renews by itself.{}', '{} of 4 shared · {}', 'Shows {}{}.', 'Find {} doctor', '{}. {} like{}', '{} {}. Open the post', 'Your location link{}', '{} Tell them where you are.',
  '{} connect with {} on WhatsApp straight away. No time to choose.', '{} for Indian adults. It is one number, not a verdict: {} change it.', '{} {} From Amruni Wellness. General information, not medical advice.']);

// Every screen of the app, not a list someone has to remember to extend.
for (const file of screens()) {
  test(`Kannada: ${file}`, async () => {
    const left = (await missingIn(file)).filter(([, s]: [number, string]) => !FINE.has(s));
    assert.deepEqual(left, [], 'add these to src/data/knScreens.ts');
  });
}

// These live in data, so reading the screens does not find them.
test('Kannada: mood names, words and reasons', () => {
  // Read as text: the file itself needs the phone's drawing library.
  const names = [...readFileSync(new URL('../src/ui/bloom/bloomMath.ts', import.meta.url), 'utf8').matchAll(/label: '([^']+)'/g)].map((m) => m[1]);
  assert.equal(names.length, 7);
  const all = new Set<string>(names);
  for (const pregnancy of [true, false]) {
    for (let v = -3; v <= 3; v++) orderedWords(v, { pregnancy }).forEach((w) => all.add(w));
    for (const g of orderedFactorGroups({ pregnancy, cycles: true })) { all.add(g.label); g.items.forEach((x) => all.add(x)); }
  }
  assert.ok(all.size > 60);
  assert.deepEqual([...all].filter((w) => !KN[w]), []);
});

test('Kannada: the period log, the greeting and what the calendar says aloud', () => {
  const all = [...FLOWS, ...SYMPTOMS].map((x) => x.label as string).concat([1, 9, 14, 20].map(greeting), ['period', 'ovulation', 'fertile window', 'predicted period', 'symptoms logged', 'today']);
  assert.deepEqual(all.filter((w) => !KN[w]), []);
  assert.notEqual(KN.Light, '\u0CAC\u0CC6\u0CB3\u0C95\u0CC1', 'a light flow, not light from the sun');
});

test('Kannada: SOS says what to do in Kannada', () => {
  for (const s of ['Send SOS alert', 'Hold for three seconds to send an emergency alert']) assert.ok(KN[s], s);
});

test('Kannada: the questions a blank journal page offers', () => {
  const file = readFileSync(new URL('../src/features/journal/prompts.ts', import.meta.url), 'utf8');
  const all = [...file.matchAll(/'([^'\n]*[a-z]\?)'/g)].map((m) => m[1]);
  assert.ok(all.length > 25, String(all.length));
  assert.deepEqual(all.filter((w) => !KN[w]), []);
});

test('Kannada: every kind of weather', () => {
  const file = readFileSync(new URL('../src/features/journal/sky.ts', import.meta.url), 'utf8');
  const all = [...file.matchAll(/k\('\w+', '\w+', '([^']+)'/g)].map((m) => m[1]);
  assert.ok(all.length > 25, String(all.length));
  assert.deepEqual(all.filter((w) => !KN[w]), []);
});

test('Kannada: every past result, for many ways of answering', () => {
  const left = new Set<string>();
  for (const t of TOOLS) for (let k = 0; k < 60; k++) {
    // Each run leans a little further towards the hard answers, so every band comes up.
    const a = t.items.map((_: unknown, i: number) => { const o = optionsOf(t, i); return o[Math.min(o.length - 1, Math.floor((k / 60) * o.length + ((i * 7 + k * 3) % 5) / 4))].value; });
    const said = spoken('kn', t.result(a).summary);
    if (/[A-Za-z]{2,}/.test(said)) left.add(`${t.id}: ${said}`);
  }
  assert.deepEqual([...left], []);
});

test('Self-checks: every check has its picture, its line and its Kannada', () => {
  const art = readFileSync(new URL('../src/features/checks/art.ts', import.meta.url), 'utf8');
  for (const t of TOOLS) {
    assert.ok(art.includes(`checks/${t.id}.webp`) && art.includes(`checks/${t.id}-s.webp`), t.id);
    assert.equal(!!HOOKS[t.id], t.id !== 'cssrs', `${t.id}: a joke never goes over the questions on ending your life`);
    for (const s of [t.label, t.for, HOOKS[t.id]]) if (s) assert.ok(KN[s], s);
  }
});

test('Case history: every form has its two pictures, its Kannada name and its line', () => {
  const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');
  const forms = ['caseHistory', 'intake', 'counselling'].flatMap((f) => [...read(`../src/data/${f}.ts`).matchAll(/^\s+id: '(\w+)',(?: label|\n\s+label)/gm)].map((m) => m[1]));
  const ids = [...read('../src/features/forms/art.ts').matchAll(/^  (\w+): \{ big/gm)].map((m) => m[1]);
  assert.equal(ids.length, 14);
  assert.deepEqual(forms.filter((f) => !ids.includes(f)), []);
  for (const id of ids) for (const end of ['', '-s']) assert.ok(readFileSync(new URL(`../assets/forms/${id}${end}.webp`, import.meta.url)).length > 1000, id);
  assert.doesNotMatch(spoken('kn', 'The questions fit this visit, and your answers are read before you meet. About 6 minutes.'), /[A-Za-z]{2,}/);
});
