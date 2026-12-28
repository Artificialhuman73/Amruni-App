import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { KN } from '../src/data/kn.ts';
import { orderedFactorGroups, orderedWords } from '../src/features/mood/vocabulary.ts';
import { missingIn, screens } from './english.mjs';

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
