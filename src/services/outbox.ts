import { AppState } from 'react-native';
import { readJSON, writeJSON } from '@/lib/storage';
import { isOnline, onOnlineChange } from '@/lib/network';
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
type Entry = { id: string; method: Method; url: string; body?: unknown; at: number; retryNotFound?: boolean };

let queue: Entry[] = [];
let loaded = false;
let flushing = false;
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
  if (isOnline()) {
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
  return (optimistic ?? ({ pending: true } as unknown)) as T;
}

export async function flushOutbox() {
  if (flushing || !isOnline() || !queue.length) return;
  flushing = true;
  try {
    while (queue.length) {
      const [next, ...rest] = queue;
      try {
        await api.request({ method: next.method, url: next.url, data: next.body });
      } catch (err) {
        if (!isClientRejection(err, next.retryNotFound)) break; // still offline (or route not live yet): keep it, try later
      }
      queue = rest;
      persist();
      notify();
    }
  } finally {
    flushing = false;
  }
}

export async function clearOutbox() {
  queue = [];
  persist();
  notify();
}

/** Call once at launch. */
export async function startOutbox() {
  if (!loaded) {
    queue = await readJSON<Entry[]>(KEY, []);
    loaded = true;
    notify();
  }
  onOnlineChange((on) => { if (on) void flushOutbox(); });
  AppState.addEventListener('change', (s) => { if (s === 'active') void flushOutbox(); });
  void flushOutbox();
}
