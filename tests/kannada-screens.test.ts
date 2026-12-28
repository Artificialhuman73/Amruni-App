import assert from 'node:assert/strict';
import { test } from 'node:test';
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
