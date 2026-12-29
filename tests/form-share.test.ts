import test from 'node:test';
import assert from 'node:assert/strict';
import { asChosen, changedForms, flip, type SharedForm } from '../src/lib/formShare.ts';

const forms: SharedForm[] = [{ id: 'a', formId: 'gynaecology', shown: true, hidden: [] }, { id: 'b', formId: 'psychiatry', shown: false, hidden: ['mood'] }];

test('What a doctor reads: only what was really changed is sent', () => {
  assert.deepEqual(changedForms(forms, {}), []);
  assert.deepEqual(changedForms(forms, { a: { shown: false, hidden: [] } }), [{ id: 'a', shown: false, hidden: [] }]);
  assert.deepEqual(changedForms(forms, { a: { shown: true, hidden: [] } }), [], 'switched off and on again is no change');
  assert.deepEqual(changedForms(forms, { a: { shown: true, hidden: ['lmp'] } }), [{ id: 'a', shown: true, hidden: ['lmp'] }]);
  assert.deepEqual(asChosen(forms[1], {}), { shown: false, hidden: ['mood'] }, 'a form that is off stays off until it is switched on');
  assert.deepEqual(flip(flip([], 'x'), 'x'), []);
});
