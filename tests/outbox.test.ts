import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

// The queue's three neighbours, faked: a phone with a signal that can be cut and a server that lacks one route.
type Fake = { online: boolean; sent: string[]; missing: string[]; saved: unknown };
const fake: Fake = { online: false, sent: [], missing: ['/me/consents'], saved: null };
(globalThis as unknown as { fake: Fake }).fake = fake;
const mod = (code: string) => `data:text/javascript,${encodeURIComponent(code)}`;
const stubs: Record<string, string> = {
  '@/lib/storage': mod('export const readJSON = async (k, d) => globalThis.fake.saved ?? d; export const writeJSON = async (k, v) => { globalThis.fake.saved = v; };'),
  '@/lib/network': mod('export const isOnline = () => globalThis.fake.online;'),
  './http': mod('export const api = { request: async ({ url }) => { const f = globalThis.fake; if (!f.online) throw { code: "ERR_NETWORK" }; if (f.missing.includes(url)) throw { response: { status: 404 } }; f.sent.push(url); return { data: {} }; } };'),
};
registerHooks({ resolve: (spec, ctx, next) => (stubs[spec] ? { url: stubs[spec], shortCircuit: true } : next(spec, ctx)) });
const { queueMutation, flushOutbox, pendingCount, waitingUnder } = await import('../src/services/outbox.ts');

test('a change the server cannot take yet never holds up the ones behind it', async () => {
  await queueMutation({ method: 'post', url: '/me/consents', retryNotFound: true });
  await queueMutation({ method: 'put', url: '/me/cycle/logs/2026-12-28' });
  await queueMutation({ method: 'post', url: '/me/medications/1/doses' });
  assert.equal(pendingCount(), 3);
  fake.online = true;
  await flushOutbox();
  assert.deepEqual(fake.sent, ['/me/cycle/logs/2026-12-28', '/me/medications/1/doses']);
  assert.equal(pendingCount(), 1); // the consent is still waiting, not lost
  fake.missing = [];
  await flushOutbox();
  assert.equal(pendingCount(), 0);
});

test('two callers wait for the same send, and unsent cycle days can be named', async () => {
  fake.online = false; fake.sent = [];
  await queueMutation({ method: 'put', url: '/me/cycle/logs/2026-12-27' });
  await queueMutation({ method: 'delete', url: '/me/cycle/logs/2026-12-26' });
  assert.deepEqual(waitingUnder('/me/cycle/logs/'), ['2026-12-27', '2026-12-26']);
  fake.online = true;
  void flushOutbox();
  await flushOutbox(); // the second caller must not go on before the days have arrived
  assert.deepEqual(fake.sent, ['/me/cycle/logs/2026-12-27', '/me/cycle/logs/2026-12-26']);
  assert.deepEqual(waitingUnder('/me/cycle/logs/'), []);
});
