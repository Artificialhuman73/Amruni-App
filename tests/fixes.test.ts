import test from 'node:test';
import assert from 'node:assert/strict';
import { localContacts, pendingConsents } from '../src/services/pending.ts';
import { cleanPolicy } from '../src/lib/policy.ts';
import { chatNumber } from '../src/lib/phone.ts';
import { carryOver, fieldsFor, formById, redFlagged } from '../src/data/caseHistory.ts';

test('offline edits change SOS recipients without mutating the last server response', () => {
  const contacts = [{ id: 1, name: 'First', phone: '100' }];
  const projected = localContacts(contacts, [
    { id: 'a', method: 'delete', url: '/me/sos/contacts/1', at: 1 },
    { id: 'b', method: 'post', url: '/me/sos/contacts', at: 2, body: { name: 'Next', phone: '101' } },
  ]);
  assert.deepEqual(projected, [{ name: 'Next', phone: '101', id: 'b', pending: true }]);
  assert.equal(contacts[0].name, 'First');
});

test('most recent pending consent change wins', () => {
  const entries = [true, false].map((granted, at) => ({ id: String(at), method: 'post' as const, url: '/me/consents', body: { purpose: 'research', granted }, at }));
  assert.equal(pendingConsents(entries).research.granted, false);
});

test('self-pay and changed policy ownership remove hidden fields', () => {
  const record = { country: 'IN', policyNumber: '123', policyHolder: 'Parent', relationship: 'Myself' };
  assert.deepEqual(cleanPolicy({ ...record, payerType: 'self' }), { country: 'IN', payerType: 'self' });
  assert.equal(cleanPolicy({ ...record, payerType: 'private' }).policyHolder, undefined);
});

test('seed doctor numbers are never used for WhatsApp', () => {
  for (let i = 10; i <= 27; i++) assert.equal(chatNumber({ phone: '98765432' + i }), null);
  assert.equal(chatNumber({ phone: '9000000738' }), '+919000000738');
});

test('Other problem is only shown on the alternate choice and is not carried to later visits', () => {
  const safety = formById('general')!.sections[0];
  const ctx = { age: 30, gender: 'male' as const, cycles: false };
  const answers = { redFlags: ['None of these'], otherProblem: 'Test' };
  assert.ok(fieldsFor(safety, answers, ctx).some(f => f.id === 'otherProblem'));
  assert.equal(carryOver(answers).otherProblem, undefined);
  const flags = { redFlags: ['Severe chest pain'] };
  assert.equal(redFlagged(flags), true);
  assert.ok(!fieldsFor(safety, flags, ctx).some(f => f.id === 'otherProblem'));
});
