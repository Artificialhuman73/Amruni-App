import { Easing } from 'react-native-reanimated';

/** 4 dp grid. */
export const sp = {
  1: 4, 2: 8, 3: 12, 4: 16, 5: 20, 6: 24, 8: 32, 10: 40, 12: 48, 16: 64,
} as const;

/** Screen gutter used by every list and form in the design. */
export const GUTTER = 20;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  card: 18,
  xl: 20,
  sheet: 28,
  full: 999,
} as const;

/** Touch target floor (Material). Elderly mode raises it. */
export const TAP = 48;

/**
 * Motion. Exponential ease-out from an already-visible default; navigation and
 * feedback are fast, delight is reserved for moments (a booking, a bloom).
 */
export const motion = {
  fast: 150,
  base: 220,
  slow: 320,
  sheet: 420,
  expo: Easing.bezier(0.16, 1, 0.3, 1),
  standard: Easing.bezier(0.2, 0, 0, 1),
  inOut: Easing.bezier(0.65, 0, 0.35, 1),
} as const;

/**
 * Springs, in Apple's two designer-facing terms: damping ratio and response.
 * Critically damped unless a finger threw the thing.
 */
export const spring = {
  press: { dampingRatio: 1, duration: 180 },
  settle: { dampingRatio: 1, duration: 380 },
  flick: { dampingRatio: 0.82, duration: 380 },
} as const;

/** Tonal elevation: a soft, offset shadow and the matching Android elevation. */
export const shadow = {
  card: { shadowColor: '#3C0A1E', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 3, elevation: 1 },
  raised: { shadowColor: '#3C0A1E', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.14, shadowRadius: 12, elevation: 4 },
  sheet: { shadowColor: '#000', shadowOffset: { width: 0, height: -8 }, shadowOpacity: 0.2, shadowRadius: 28, elevation: 16 },
  brand: { shadowColor: '#A42A5E', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.26, shadowRadius: 18, elevation: 5 },
} as const;
