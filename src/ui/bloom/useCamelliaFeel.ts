import { useCallback, useRef } from 'react';
import { useAnimatedReaction, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { feel } from '@/lib/haptics';
import { CAMELLIA_PULSES } from '@/lib/pulses';

const TIMES = CAMELLIA_PULSES.map((p) => p.at);
/** Closer than this, separate petals blur into a buzz. */
const GAP = 55;

/**
 * Lets the hand feel the camellia open. It follows the flower's own clock, so it stays with
 * the petals at any speed and when the intro is skipped. A flower drawn already open is silent.
 */
export function useCamelliaFeel(t: SharedValue<number>) {
  const last = useRef(0);
  const beat = useCallback((i: number) => {
    const now = Date.now();
    if (now - last.current < GAP) return;
    last.current = now;
    feel(CAMELLIA_PULSES[i].feel);
  }, []);
  useAnimatedReaction(
    () => { let n = 0; while (n < TIMES.length && TIMES[n] <= t.value) n++; return n; },
    (n, before) => { if (before !== null && n > before) scheduleOnRN(beat, n - 1); },
  );
}
