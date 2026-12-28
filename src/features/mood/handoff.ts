import { create } from 'zustand';
import type { MoodLog } from '@/services/endpoints';

/**
 * Lets another screen borrow the mood picker. The journal opens it with the
 * answer to start from, and takes the saved mood back when it closes.
 */
export const useMoodHandoff = create<{ start: MoodLog | null; done: MoodLog | null; set: (p: { start?: MoodLog | null; done?: MoodLog | null }) => void }>((set) => ({
  start: null, done: null, set: (p) => set(p),
}));

/** Newest first, by the moment itself: logs can carry a time zone or not. */
export const newestFirst = (a: MoodLog, b: MoodLog) => new Date(b.loggedAt).getTime() - new Date(a.loggedAt).getTime();
