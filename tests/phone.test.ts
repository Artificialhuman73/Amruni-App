import test from 'node:test';
import assert from 'node:assert/strict';
import { COUNTRIES, isValidNational, national, prettyPhone, toServerPhone } from '../src/lib/phone.ts';

const by = (code: string) => COUNTRIES.find((c) => c.code === code)!;
test('numbers are shown the way each country writes them', () => {
  assert.equal(prettyPhone('9000000001'), '+91 90000 00001');
  assert.equal(prettyPhone('+12015550123'), '+1 201 555 0123');
  assert.equal(prettyPhone('+447911123456'), '+44 7911 123456');
  assert.equal(prettyPhone('+971501234567'), '+971 50 123 4567');
  assert.equal(prettyPhone('+6581234567'), '+65 8123 4567');
});
test('a pasted country code or leading zero is dropped', () => {
  assert.equal(national('+91 98765 43210', by('IN')), '9876543210');
  assert.equal(national('07911 123456', by('GB')), '7911123456');
  assert.equal(toServerPhone('2015550123', by('US')), '+12015550123');
  assert.equal(isValidNational('1234567890', by('IN')), false);
});
