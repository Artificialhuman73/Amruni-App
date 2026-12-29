import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { isUnkind } from '../src/lib/kind.ts';

/** The server reads the same file. */
const { no, ok } = JSON.parse(readFileSync(new URL('./kind.json', import.meta.url), 'utf8')) as { no: string[]; ok: string[] };
test('kind: words thrown at a person are stopped', () => { assert.deepEqual(no.filter((s) => !isUnkind(s)), []); });
test('kind: swearing about your day, telling what happened and caring are not', () => { assert.deepEqual(ok.filter((s) => isUnkind(s)), []); });
test('kind: every option of a poll is read, and nothing at all is fine', () => { assert.ok(isUnkind('Who?', 'me', 'you bitch')); assert.ok(!isUnkind(null, undefined, '')); });
