/**
 * Glides through four neighbouring values, `t` of the way from b to c. Straight lines between the
 * named moods change pace at every name, which the eye reads as steps. This never does, and never overshoots.
 */
export function glide(a: number, b: number, c: number, d: number, t: number): number {
  'worklet';
  const ab = b - a; const bc = c - b; const cd = d - c;
  const m1 = ab * bc <= 0 ? 0 : (2 * ab * bc) / (ab + bc);
  const m2 = bc * cd <= 0 ? 0 : (2 * bc * cd) / (bc + cd);
  const t2 = t * t; const t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * b + (t3 - 2 * t2 + t) * m1 + (3 * t2 - 2 * t3) * c + (t3 - t2) * m2;
}
