import { Skia, type SkPath } from '@shopify/react-native-skia';

/**
 * The mood bloom's geometry and colour, read off the reference recording.
 *
 * Everything here is a worklet: it runs on the UI thread, every frame, while
 * she drags the slider, so it allocates little and never touches React state.
 *
 * A bloom is one polar curve per sheet:  r(θ) = 1 − amp + amp · peak(θ)
 *   n      petal count (a blend between neighbouring states is fractional)
 *   amp    how deep the valleys cut in
 *   k      petal fullness (low = round and open, high = pinched)
 *   point  0 → rounded lobe, 1 → sharp leaf tip on a broad base (Very Unpleasant)
 * `radiiOf` builds the petals slot by slot rather than as one waveform, so the
 * petal count can change between two states without anything jumping.
 */
export type Band = {
  label: string; n: number; amp: number; k: number; point: number; rot: number;
  core: string; deep: string; line: string; shadow: string;
};

export const BANDS: Record<string, Band> = {
  '-3': { label: 'Very Unpleasant', n: 7, amp: 0.6, k: 1.0, point: 1, rot: 1, core: '#B48CF2', deep: '#6B38C9', line: '#4B2196', shadow: '#3B1F7A' },
  '-2': { label: 'Unpleasant', n: 8, amp: 0.16, k: 1.0, point: 0, rot: 0.5, core: '#7F9BF4', deep: '#2C4FD8', line: '#2443C8', shadow: '#1E3290' },
  '-1': { label: 'Slightly Unpleasant', n: 8, amp: 0.07, k: 1.0, point: 0, rot: 0.35, core: '#8CCDF2', deep: '#2F86CF', line: '#2C7CC4', shadow: '#1F5C8F' },
  '0': { label: 'Neutral', n: 5, amp: 0.045, k: 1.0, point: 0, rot: 0.15, core: '#A6E6DA', deep: '#34A895', line: '#3AA592', shadow: '#246E62' },
  '1': { label: 'Slightly Pleasant', n: 5, amp: 0.12, k: 0.8, point: 0, rot: 0.05, core: '#C3EDA6', deep: '#4DB067', line: '#45A85C', shadow: '#2E6E3C' },
  '2': { label: 'Pleasant', n: 5, amp: 0.3, k: 0.6, point: 0, rot: 0, core: '#F8E27A', deep: '#D9AE10', line: '#C9A40C', shadow: '#8A6E08' },
  '3': { label: 'Very Pleasant', n: 5, amp: 0.42, k: 0.45, point: 0, rot: 0, core: '#FFCB73', deep: '#F27A1A', line: '#E86A10', shadow: '#9A4608' },
};

/** The field behind the bloom, per state: background, ink, button, as in the reference. */
export const FIELDS: Record<string, { base: string; ink: string; btn: string }> = {
  '-3': { base: '#B3A6D6', ink: '#211638', btn: '#22175F' },
  '-2': { base: '#C3C9EB', ink: '#1E2547', btn: '#0B33A8' },
  '-1': { base: '#CAD7E5', ink: '#1F2D3A', btn: '#1A6FA6' },
  '0': { base: '#C6DCD4', ink: '#1D2D29', btn: '#2C8A7E' },
  '1': { base: '#C9DDC4', ink: '#1E2E1F', btn: '#2E8B57' },
  '2': { base: '#EBDC9F', ink: '#3A300A', btn: '#A8840A' },
  '3': { base: '#F9CA9B', ink: '#4A2608', btn: '#F07010' },
};

export const STEPS = 168;
const TWO_PI = Math.PI * 2;

export function clampV(v: number): number {
  'worklet';
  return Number.isFinite(v) ? Math.min(3, Math.max(-3, v)) : 0;
}

export function labelOf(v: number): string {
  'worklet';
  return BANDS[String(Math.round(clampV(v)))].label;
}

export function mixHex(a: string, b: string, t: number): string {
  'worklet';
  if (t <= 0) return a;
  if (t >= 1) return b;
  const ai = parseInt(a.slice(1), 16);
  const bi = parseInt(b.slice(1), 16);
  const l = (x: number, y: number) => Math.round(x + (y - x) * t);
  const r = l((ai >> 16) & 255, (bi >> 16) & 255);
  const g = l((ai >> 8) & 255, (bi >> 8) & 255);
  const bl = l(ai & 255, bi & 255);
  return '#' + ((1 << 24) | (r << 16) | (g << 8) | bl).toString(16).slice(1);
}

export function withAlpha(hex: string, a: number): string {
  'worklet';
  const i = parseInt(hex.slice(1), 16);
  return `rgba(${(i >> 16) & 255},${(i >> 8) & 255},${i & 255},${a})`;
}

export type Params = {
  n: number; amp: number; k: number; point: number; rot: number; step: number;
  core: string; deep: string; line: string; shadow: string;
};

/** Everything about a (possibly fractional) mood value: shape numbers and blended colours. */
export function paramsOf(value: number): Params {
  'worklet';
  const v = clampV(value);
  const lo = Math.floor(v);
  const hi = Math.min(3, lo + 1);
  const t = v - lo;
  const a = BANDS[String(lo)];
  const b = BANDS[String(hi)];
  const L = (x: number, y: number) => x + (y - x) * t;
  const n = L(a.n, b.n);
  return {
    n, amp: L(a.amp, b.amp), k: L(a.k, b.k), point: L(a.point, b.point), rot: L(a.rot, b.rot), step: 180 / n,
    core: mixHex(a.core, b.core, t), deep: mixHex(a.deep, b.deep, t), line: mixHex(a.line, b.line, t), shadow: mixHex(a.shadow, b.shadow, t),
  };
}

function reach(m: number): number {
  'worklet';
  return Math.floor((m - 1) / 2) + (m % 2 === 0 ? 1 : 0);
}

function slotsFor(m: number, J: number, angles: number[], weights: number[]) {
  'worklet';
  const arms = Math.floor((m - 1) / 2);
  const even = m % 2 === 0;
  for (let j = -J; j <= J; j++) {
    const i = j + J;
    if (Math.abs(j) <= arms) { angles[i] = (TWO_PI * j) / m; weights[i] = 1; }
    else { angles[i] = Math.sign(j) * Math.PI; weights[i] = even && Math.abs(j) === arms + 1 ? 1 : 0; }
  }
}

/** Radius (0..1) at each of STEPS+1 angles for a mood value. */
export function radiiOf(value: number): number[] {
  'worklet';
  const v = clampV(value);
  const lo = Math.floor(v);
  const hi = Math.min(3, lo + 1);
  const t = v - lo;
  const a = BANDS[String(lo)];
  const b = BANDS[String(hi)];
  const L = (x: number, y: number) => x + (y - x) * t;
  const amp = L(a.amp, b.amp);
  const k = L(a.k, b.k);
  const point = L(a.point, b.point);
  const J = Math.max(reach(a.n), reach(b.n));
  const count = 2 * J + 1;
  const angA: number[] = []; const wA: number[] = []; const angB: number[] = []; const wB: number[] = [];
  slotsFor(a.n, J, angA, wA);
  slotsFor(b.n, J, angB, wB);
  const half = Math.PI / L(a.n, b.n);
  const out: number[] = [];
  for (let i = 0; i <= STEPS; i++) {
    const th = (i / STEPS) * TWO_PI;
    let peak = 0;
    for (let s = 0; s < count; s++) {
      const w = L(wA[s], wB[s]);
      if (w <= 0) continue;
      let d = (th - L(angA[s], angB[s])) % TWO_PI;
      if (d > Math.PI) d -= TWO_PI; else if (d < -Math.PI) d += TWO_PI;
      const u = Math.abs(d) / half;
      if (u >= 1) continue;
      const round = Math.pow(Math.cos((u * Math.PI) / 2), 2 * k);
      const sharp = Math.pow(1 - u, 0.72);
      const h = w * (round + (sharp - round) * point);
      if (h > peak) peak = h;
    }
    out.push(1 - amp + amp * peak);
  }
  return out;
}

/** Closed outline in bloom units (outer radius 100 at scale 1), top petal first. */
export function pathOf(radii: number[], scale: number): SkPath {
  'worklet';
  const p = Skia.PathBuilder.Make();
  const size = 100 * scale;
  for (let i = 0; i <= STEPS; i++) {
    const th = (i / STEPS) * TWO_PI - Math.PI / 2;
    const r = radii[i] * size;
    const x = r * Math.cos(th);
    const y = r * Math.sin(th);
    if (i === 0) p.moveTo(x, y); else p.lineTo(x, y);
  }
  p.close();
  return p.detach();
}

/** The four glass sheets, outer (0) to heart (3). */
export const SHEET_SCALE = (i: number, point: number): number => {
  'worklet';
  return i === 0 ? 1 : i === 1 ? 0.84 : i === 2 ? 0.66 : 0.38 + 0.1 * point;
};
export const SHEET_FILL = [0.62, 0.72, 0.84, 1];
export const SHEET_RIM = [0.9, 0.9, 0.85, 0.6];
export const SHEET_RIM_W = [1.4, 1.3, 1.2, 1];
export const SHEET_LINE = [0.55, 0.55, 0.5, 0];

/** Light-to-deep gradient colours for sheet i; the heart is saturated and darker. */
export function sheetColors(p: Params, i: number): [string, string] {
  'worklet';
  const depth = i / 3;
  const heart = i === 3 ? 0.6 + 0.4 * p.point : 0;
  const hi = mixHex(mixHex('#FFFFFF', p.core, 0.25 + 0.45 * depth), p.core, heart);
  const lo = mixHex(mixHex(mixHex('#FFFFFF', p.core, 0.7), p.deep, 0.25 + 0.75 * depth), p.deep, heart);
  return [hi, lo];
}

/** Field colours for a mood value, blended between named states so the screen glides. */
export function fieldOf(value: number): { base: string; ink: string; btn: string } {
  'worklet';
  const v = clampV(value);
  const lo = Math.floor(v);
  const hi = Math.min(3, lo + 1);
  const t = v - lo;
  const a = FIELDS[String(lo)];
  const b = FIELDS[String(hi)];
  return { base: mixHex(a.base, b.base, t), ink: mixHex(a.ink, b.ink, t), btn: mixHex(a.btn, b.btn, t) };
}
