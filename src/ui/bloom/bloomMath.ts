import { Skia, type SkPath } from '@shopify/react-native-skia';
import { glide } from './glide';

/**
 * The mood bloom's geometry, colour and light, measured from the reference
 * recording of Apple's State of Mind picker (see Bloom.tsx for its motion).
 *
 * Everything here is a worklet. The costly part, an outline with its pleats and
 * lit edges, depends only on the mood value, so `lookOf` keeps each one it has
 * drawn: at rest a frame only moves transforms.
 *
 *   n      petals          amp    how deep the valleys cut in
 *   k      petal fullness  point  0 rounded lobe, 1 leaf tip
 *   rot    degrees a ring has turned by the time it reaches the rim
 *   pleat  how strongly the petals fold
 */
export type Band = {
  label: string; n: number; amp: number; k: number; point: number; rot: number; pleat: number;
  /** Heart, centre to edge. */ deep: string; core: string; tip: string;
  /** The coloured light around the heart, the dark side of a ring's edge, and the bud. */ glass: string; line: string; bud: string;
};

export const BANDS: Record<string, Band> = {
  '-3': { label: 'Very Unpleasant', n: 8, amp: 0.35, k: 1.0, point: 1, rot: 17, pleat: 1, deep: '#3C2380', core: '#6A42AA', tip: '#A46DD8', glass: '#8570BC', line: '#4B2196', bud: '#9C86D6' },
  '-2': { label: 'Unpleasant', n: 8, amp: 0.17, k: 1.0, point: 0, rot: 14, pleat: 0.95, deep: '#2C5CD8', core: '#5A8DFA', tip: '#9CCEFE', glass: '#5E90FB', line: '#1F4FC0', bud: '#8CC0FC' },
  '-1': { label: 'Slightly Unpleasant', n: 8, amp: 0.075, k: 1.0, point: 0, rot: 4, pleat: 0.7, deep: '#3F84DA', core: '#6EAEF6', tip: '#B2E4FE', glass: '#70B0F8', line: '#2C78C4', bud: '#9ED6FC' },
  '0': { label: 'Neutral', n: 5, amp: 0.05, k: 1.0, point: 0, rot: 0, pleat: 0.16, deep: '#70BE86', core: '#96D79D', tip: '#CBEFB9', glass: '#8AD6A0', line: '#2F8F55', bud: '#CDEFD8' },
  '1': { label: 'Slightly Pleasant', n: 5, amp: 0.13, k: 0.85, point: 0, rot: 0, pleat: 0.4, deep: '#74C222', core: '#A0E242', tip: '#D4FD6C', glass: '#98D850', line: '#4E9A05', bud: '#C8EE8C' },
  '2': { label: 'Pleasant', n: 5, amp: 0.21, k: 0.62, point: 0, rot: 0, pleat: 0.7, deep: '#FFB21A', core: '#FFD038', tip: '#FFEF6E', glass: '#FFCC4C', line: '#C98300', bud: '#FFEB84' },
  '3': { label: 'Very Pleasant', n: 5, amp: 0.29, k: 0.48, point: 0, rot: 0, pleat: 0.95, deep: '#FE842B', core: '#FEB34E', tip: '#FFE377', glass: '#FFC566', line: '#D9761A', bud: '#FEE99A' },
};

/** The field behind the bloom: `base` at the corners (it lightens toward the flower), ink, and a button white text can sit on. */
export const FIELDS: Record<string, { base: string; ink: string; btn: string }> = {
  '-3': { base: '#B7ADD0', ink: '#231A3C', btn: '#231468' },
  '-2': { base: '#C0CCE8', ink: '#1C2746', btn: '#003EAE' },
  '-1': { base: '#C3D0E1', ink: '#1D2A3A', btn: '#005AAC' },
  '0': { base: '#C5D7C3', ink: '#1B2B20', btn: '#287C45' },
  '1': { base: '#C2D8A6', ink: '#24320E', btn: '#217D00' },
  '2': { base: '#F2DDA9', ink: '#3D2C08', btn: '#966100' },
  '3': { base: '#FCD2A0', ink: '#47280B', btn: '#BF5200' },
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

/** The four named moods around a value, as keys, and how far it is from the second to the third. */
function near4(value: number): { k: string[]; t: number } {
  'worklet';
  const v = clampV(value); const lo = Math.min(2, Math.floor(v));
  return { k: [lo - 1, lo, lo + 1, lo + 2].map((x) => String(Math.min(3, Math.max(-3, x)))), t: v - lo };
}
function glideHex(a: string, b: string, c: string, d: string, t: number): string {
  'worklet';
  const [p, q, r, s] = [a, b, c, d].map((x) => parseInt(x.slice(1), 16));
  let out = 1 << 24;
  for (let shift = 16; shift >= 0; shift -= 8) {
    out |= Math.round(glide((p >> shift) & 255, (q >> shift) & 255, (r >> shift) & 255, (s >> shift) & 255, t)) << shift;
  }
  return '#' + out.toString(16).slice(1);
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

export type Tones = { deep: string; core: string; tip: string; glass: string; line: string; bud: string };
/** The colours of a (possibly fractional) mood value. */
export function tonesOf(value: number): Tones {
  'worklet';
  const { k, t } = near4(value);
  const [a, b, c, d] = k.map((x) => BANDS[x]);
  const mix = (part: keyof Tones) => glideHex(a[part], b[part], c[part], d[part], t);
  return { deep: mix('deep'), core: mix('core'), tip: mix('tip'), glass: mix('glass'), line: mix('line'), bud: mix('bud') };
}
export function rotOf(value: number): number {
  'worklet';
  const { k, t } = near4(value);
  return glide(BANDS[k[0]].rot, BANDS[k[1]].rot, BANDS[k[2]].rot, BANDS[k[3]].rot, t);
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

/** The petals' depth, fullness, tip and fold for a mood value. */
function formOf(value: number): { amp: number; k: number; point: number; pleat: number } {
  'worklet';
  const { k, t } = near4(value);
  const [a, b, c, d] = k.map((x) => BANDS[x]);
  return {
    amp: glide(a.amp, b.amp, c.amp, d.amp, t), k: glide(a.k, b.k, c.k, d.k, t),
    point: glide(a.point, b.point, c.point, d.point, t), pleat: glide(a.pleat, b.pleat, c.pleat, d.pleat, t),
  };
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
  const { amp, k, point } = formOf(v);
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

/** Stops around the circle for the folded light. */
const STOPS = 84;
/** How one mood value is drawn: outline, folds across the petals, light along the rim. Colour is kept apart, because it changes everywhere at once while shape does not. */
export type Look = { path: SkPath; folds: string[]; shade: string[]; rim: string[] };

export function lookOf(value: number): Look {
  'worklet';
  // 1/64 of a step is under half a pixel at the rim.
  const key = Math.round(clampV(value) * 64);
  const g = globalThis as unknown as { __amruniLooks?: Record<string, Look> };
  g.__amruniLooks ??= {};
  const hit = g.__amruniLooks[key];
  if (hit) return hit;
  const v = key / 64;
  const radii = radiiOf(v);
  const { amp, point, pleat } = formOf(v);
  const folds: string[] = []; const shade: string[] = []; const rim: string[] = [];
  for (let i = 0; i <= STOPS; i++) {
    // Sweep gradients start at three o'clock; the outline starts at twelve.
    const phi = (i / STOPS) * TWO_PI;
    const at = Math.round((i / STOPS + 0.25) * STEPS) % STEPS;
    const r = radii[at]; const prev = radii[(at + STEPS - 1) % STEPS]; const next = radii[(at + 1) % STEPS];
    const peak = (r - (1 - amp)) / amp;
    const slope = (next - prev) / 2 / (TWO_PI / STEPS);
    // Light falls from the lower left, as in the reference.
    const lit = 0.5 + 0.5 * Math.cos(phi - 2.6);
    const facet = Math.max(-1, Math.min(1, slope * 2.2)) * (0.05 + 0.1 * point);
    const x = pleat * ((peak - 0.42) * (0.24 + 0.62 * lit) + facet) + (lit - 0.5) * 0.3;
    folds.push(`rgba(255,255,255,${Math.max(0, Math.min(0.85, x)).toFixed(3)})`);
    // Shade is a mask here; the drawing tints it with the mood's own dark tone, so yellow never turns olive.
    shade.push(`rgba(0,0,0,${Math.max(0, Math.min(0.4, -x)).toFixed(3)})`);
    // Glass catches light where its edge faces up-right or down-left, and is dark on the other diagonal.
    const normal = phi - Math.atan2(slope, r);
    const glint = 0.5 + 0.5 * Math.cos(2 * (normal + Math.PI / 4));
    rim.push(`rgba(255,255,255,${Math.pow(glint, 1.3).toFixed(3)})`);
  }
  const look = { path: pathOf(radii, 1), folds, shade, rim };
  g.__amruniLooks[key] = look;
  return look;
}

/**
 * Draws one shape that has not been needed yet, nearest first. Called while the thumb rests, so a
 * drag finds its shapes ready instead of working them out in the middle of the movement.
 */
export function warmLook(value: number) {
  'worklet';
  const g = globalThis as unknown as { __amruniLooks?: Record<string, Look>; __amruniWarm?: boolean };
  if (g.__amruniWarm) return;
  const at = Math.round(clampV(value) * 64);
  for (let d = 0; d <= 384; d++) {
    for (const key of [at + d, at - d]) {
      if (key >= -192 && key <= 192 && !g.__amruniLooks?.[key]) { lookOf(key / 64); return; }
    }
  }
  g.__amruniWarm = true;
}

/** Field colours for a mood value, blended between named states so the screen glides. */
export function fieldOf(value: number): { base: string; ink: string; btn: string } {
  'worklet';
  const { k, t } = near4(value);
  const [a, b, c, d] = k.map((x) => FIELDS[x]);
  return { base: glideHex(a.base, b.base, c.base, d.base, t), ink: glideHex(a.ink, b.ink, c.ink, d.ink, t), btn: glideHex(a.btn, b.btn, c.btn, d.btn, t) };
}

/** The page an entry is read on: the mood's field, let down with white until dark ink sits on it easily. */
export function washOf(value: number): { top: string; body: string; ink: string } {
  const f = fieldOf(value);
  return { top: mixHex(f.base, '#FFFFFF', 0.72), body: mixHex(f.base, '#FFFFFF', 0.52), ink: f.ink };
}

const shapes: Record<string, string> = {};
/** The bloom's outline as an SVG path in a 100-unit box, for the small marks in lists. */
export function shapeOf(value: number): string {
  const v = Math.round(clampV(value) * 8) / 8;
  return (shapes[v] ??= `${radiiOf(v).map((r, i) => {
    const a = (i / STEPS) * TWO_PI;
    return `${i ? 'L' : 'M'}${(50 + Math.sin(a) * r * 48).toFixed(1)} ${(50 - Math.cos(a) * r * 48).toFixed(1)}`;
  }).join('')}Z`);
}
