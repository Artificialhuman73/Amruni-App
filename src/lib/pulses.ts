/** What the hand feels, as plain lists of times. Nothing here touches the phone, so the feel can be tested. */
export type Feel = 'tick' | 'soft' | 'light' | 'medium' | 'heavy';
export type Pulse = { at: number; feel: Feel };

/** The SOS hold, in milliseconds. It starts slow and soft, then comes faster and harder until the alert goes. */
export function holdPulses(ms: number): Pulse[] {
  const out: Pulse[] = [];
  let at = 0;
  while (at < ms - 60) {
    const p = at / ms;
    out.push({ at: Math.round(at), feel: p < 0.25 ? 'soft' : p < 0.5 ? 'light' : p < 0.78 ? 'medium' : 'heavy' });
    at += 300 - 215 * p;
  }
  return out;
}

/** The camellia, in seconds of its own clock: outer petals barely there, inner ones closer, the gold heart opening, then rest. */
export const CAMELLIA_PULSES: Pulse[] = [
  ...[0.17, 0.27, 0.37, 0.48, 0.6, 0.73].map((at): Pulse => ({ at, feel: 'tick' })),
  ...[0.87, 1.0, 1.13, 1.27].map((at): Pulse => ({ at, feel: 'soft' })),
  ...[1.52, 1.64, 1.77].map((at): Pulse => ({ at, feel: 'light' })),
  { at: 2.0, feel: 'medium' },
  { at: 2.28, feel: 'light' },
  { at: 2.7, feel: 'soft' },
];

/** The mood flower opens fast and slows as it settles, so its pulses drift apart and fade. In milliseconds. */
export const MOOD_PULSES: Pulse[] = [
  { at: 0, feel: 'soft' }, { at: 80, feel: 'light' }, { at: 180, feel: 'light' },
  { at: 310, feel: 'soft' }, { at: 490, feel: 'tick' }, { at: 740, feel: 'tick' },
];

/** A breath in, felt as petals lifting: soft ticks that come closer together, for four seconds. In milliseconds. */
export const BREATH_IN_PULSES: Pulse[] = [0, 900, 1700, 2400, 3000, 3500].map((at, i): Pulse => ({ at, feel: i < 3 ? 'tick' : 'soft' }));
/** A breath out is one soft touch at its start, then nothing. */
export const BREATH_OUT_PULSES: Pulse[] = [{ at: 0, feel: 'light' }];
