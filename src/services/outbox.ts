import { readJSON, writeJSON } from '@/lib/storage';
import { isOnline } from '@/lib/network';
import { api } from './http';

/**
 * Working without a signal.
 *
 * A mutation is sent immediately when she is online. If the send fails for a
 * network reason it is queued (and persisted) and retried when the connection
 * returns, so a cycle log, a journal entry or an emergency contact is never
 * lost and she is never asked to retype it. A 4xx other than 408/429 is the
 * server saying no, so it is thrown, not queued.
 *
 * Deliberately NOT queued: an SOS alert itself. An alert that silently waits
 * for a signal is worse than one that fails loudly.
 */
const KEY = 'amruni_outbox';

type Method = 'post' | 'put' | 'patch' | 'delete';
export type Entry = { id: string; method: Method; url: string; body?: unknown; at: number; retryNotFound?: boolean };

let queue: Entry[] = [];
export const pendingEntries = () => queue;
let inFlight: Entry | undefined;
let loaded = false;
let flushing: Promise<void> | null = null;
const listeners = new Set<(n: number) => void>();

const notify = () => listeners.forEach((fn) => { try { fn(queue.length); } catch { /* a bad listener can't break sync */ } });
const persist = () => { void writeJSON(KEY, queue); };

export const pendingCount = () => queue.length;
export function onPendingChange(fn: (n: number) => void) {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}

/**
 * The server saying no (4xx other than timeout / rate limit), as opposed to the
 * network failing. `retryNotFound` marks a write that must not be dropped when
 * the route does not exist yet (a consent record sent to a server that has not
 * been updated): a 404 then waits in the outbox instead of being lost.
 */
const isClientRejection = (err: unknown, retryNotFound = false) => {
  const status = (err as { response?: { status?: number } }).response?.status;
  if (retryNotFound && (status === 404 || status === 405)) return false; // FastAPI answers 405 when only another method of the path exists
  return Boolean(status && status >= 400 && status < 500 && status !== 408 && status !== 429);
};

export async function queueMutation<T = unknown>(
  { method, url, body, optimistic, retryNotFound }: { method: Method; url: string; body?: unknown; optimistic?: T; retryNotFound?: boolean },
): Promise<T> {
  // A new decision must not overtake a queued change to the same resource.
  if (isOnline() && !queue.some((e) => e.url === url)) {
    try {
      const { data } = await api.request<T>({ method, url, data: body });
      return data;
    } catch (err) {
      if (isClientRejection(err, retryNotFound)) throw err;
    }
  }
  queue = [...queue, { id: `q_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`, method, url, body, at: Date.now(), retryNotFound }];
  persist();
  notify();
  if (isOnline() && queue.length > 1) void flushOutbox();
  return (optimistic ?? ({ pending: true } as unknown)) as T;
}

/** Sends what is waiting. Called twice at once, both callers wait for the same send. */
export function flushOutbox(): Promise<void> {
  flushing ??= send().finally(() => { flushing = null; });
  return flushing;
}
/** The last part of every waiting address under `prefix`, such as the days of cycle logs that have not been sent. */
export const waitingUnder = (prefix: string) => queue.filter((x) => x.url.startsWith(prefix)).map((x) => x.url.slice(prefix.length));

async function send() {
  if (!isOnline() || !queue.length) return;
  // In the order they were made. One that this server cannot take yet keeps its place without holding up the rest.
  for (const next of [...queue]) {
    if (!queue.includes(next)) continue;
    inFlight = next;
    try {
      await api.request({ method: next.method, url: next.url, data: next.body });
    } catch (err) {
      const status = (err as { response?: { status?: number } }).response?.status;
      if (next.retryNotFound && (status === 404 || status === 405)) continue;
      if (!isClientRejection(err, next.retryNotFound)) break; // still offline: keep it, try later
    } finally { inFlight = undefined; }
    queue = queue.filter((x) => x !== next);
    persist();
    notify();
  }
}

export function cancelQueuedContact(id: string) {
  const entry = queue.find((x) => x.id === id && x.url === '/me/sos/contacts' && x.method === 'post');
  if (!entry || entry === inFlight) return false;
  queue = queue.filter((x) => x !== entry);
  persist();
  notify();
  return true;
}

export async function clearOutbox() {
  queue = [];
  persist();
  notify();
}

/** Call once at launch. Resolves when what was waiting has been sent, or could not be. */
export async function startOutbox(onOldProfile: () => void) {
  if (!loaded) {
    const saved = await readJSON<Entry[]>(KEY, []);
    // The profile used to wait here too. An old copy sent late would undo newer changes, so the phone's own copy is sent instead.
    queue = saved.filter((x) => x.url !== '/me/profile');
    if (queue.length !== saved.length) { onOldProfile(); persist(); }
    loaded = true;
    notify();
  }
  await flushOutbox();
}
