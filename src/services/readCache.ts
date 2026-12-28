import { readJSON, writeJSON, removeKey } from '@/lib/storage';

/**
 * Reads are cached as they succeed and served from here when the network is
 * gone, so Track or the journal opened in a lift shows what she saw last time
 * (stale, but hers) instead of an error. Writes are never served from cache;
 * they go through the outbox.
 *
 * Keyed by the full URI, query string included. (The web client keyed by path
 * alone, so a filtered community feed and the unfiltered one shared an entry.)
 */
const KEY = 'amruni_read_cache';
const MAX = 120;

type Entry = { data: unknown; at: number };
let cache: Record<string, Entry> = {};
let loaded = false;
let timer: ReturnType<typeof setTimeout> | null = null;

export async function loadReadCache() {
  if (loaded) return;
  cache = await readJSON<Record<string, Entry>>(KEY, {});
  loaded = true;
}

export function cacheRead(uri: string, data: unknown) {
  cache[uri] = { data, at: Date.now() };
  const keys = Object.keys(cache);
  if (keys.length > MAX) {
    keys.sort((a, b) => cache[a].at - cache[b].at).slice(0, keys.length - MAX).forEach((k) => delete cache[k]);
  }
  // One write per burst of reads, not one per response.
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => { void writeJSON(KEY, cache); }, 800);
}

export function cachedRead(uri: string): Entry | null {
  return cache[uri] ?? null;
}

export async function clearReadCache() {
  cache = {};
  await removeKey(KEY);
}
