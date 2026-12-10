/**
 * Shared liquid-front maths. The WebGL shader, the CSS fallback, the glass
 * reveal masks and the foreground ribbon all evaluate the same function so
 * every layer of the Liquid Morph moves as one body of liquid.
 *
 * "flow" coordinate s runs 0 -> 1 from the side the new drink enters from;
 * "perp" coordinate p runs 0 -> 1 across the front. Points with s < front
 * already show the incoming drink.
 */

export type MorphMode = 0 | 1; // 0 = sideways liquid wipe, 1 = signature pour takeover
export type MorphDir = 1 | -1; // 1 = next (enters from the right), -1 = previous

export const easeInOut = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(Math.max(-2 * t + 2, 0), 3) / 2;

/** Rises and falls over the morph; exactly 0 at both ends. Mirrors bellf() in the shader. */
export const bell = (t: number) => {
  if (t <= 0 || t >= 1) return 0;
  const x = Math.max(Math.sin(Math.PI * t), 0);
  return x * (1.6 - 0.6 * x);
};

export function front(mode: MorphMode, t: number, p: number, time: number): number {
  const e = easeInOut(t);
  const b = bell(t);
  if (mode === 1) {
    const wave =
      0.1 * Math.sin(p * 3.4 + time * 2.2 + 0.6) +
      0.055 * Math.sin(p * 8.3 - time * 3.1 + 2.0) +
      0.025 * Math.sin(p * 19.0 + time * 5.3);
    return -0.28 + 1.6 * e + b * wave;
  }
  const wave =
    0.07 * Math.sin(p * 5.3 + time * 2.6 + 0.5) +
    0.04 * Math.sin(p * 11.7 - time * 3.9 + 2.1) +
    0.018 * Math.sin(p * 27.0 + time * 6.1);
  return -0.2 + 1.45 * e + b * wave;
}

/** Width of the liquid ribbon that leads the front. */
export const ribbonWidth = (mode: MorphMode, t: number) => (mode === 1 ? 0.1 : 0.065) * bell(t);

/** Map (s, p) back to screen fractions (x, y). */
export function toXY(mode: MorphMode, dir: MorphDir, s: number, p: number): [number, number] {
  if (mode === 1) return [p, s];
  return dir === 1 ? [1 - s, p] : [s, p];
}

/**
 * CSS clip-path polygon (percentages of the element) for the region
 * already reached by the front (`revealed = true`) or the region not yet
 * reached (`revealed = false`). `offset` pushes the front forward, used
 * for the ribbon band.
 */
export function clipPolygon(
  mode: MorphMode,
  dir: MorphDir,
  t: number,
  time: number,
  revealed: boolean,
  offset = 0,
  samples = 36,
): string {
  const pts: string[] = [];
  const clamp = (v: number) => Math.min(Math.max(v, -0.3), 1.3);
  for (let i = 0; i <= samples; i++) {
    const p = i / samples;
    const s = clamp(front(mode, t, p, time) + offset);
    const [x, y] = toXY(mode, dir, s, p);
    pts.push(`${(x * 100).toFixed(2)}% ${(y * 100).toFixed(2)}%`);
  }
  // close the shape on the correct side
  const far = revealed ? -0.3 : 1.3; // s value of the side we close against
  const [x1, y1] = toXY(mode, dir, far, 1);
  const [x0, y0] = toXY(mode, dir, far, 0);
  pts.push(`${(x1 * 100).toFixed(2)}% ${(y1 * 100).toFixed(2)}%`);
  pts.push(`${(x0 * 100).toFixed(2)}% ${(y0 * 100).toFixed(2)}%`);
  return `polygon(${pts.join(",")})`;
}

export function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h, 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}
