/**
 * Colour authoring: inverting, mixing, and building ramps.
 * `generateScale` interpolates in OKLab so steps stay perceptually even.
 */

import {
  formatHex,
  oklabToRgb,
  parseColor,
  rgbToOklab,
} from "../pipeline/color.ts";
import type { Rgb } from "../pipeline/color.ts";

/** Invert a color: `#000000` -> `#ffffff`. Involution — applying twice is identity. */
export function invertColor(input: string): string {
  const { r, g, b } = parseColor(input);
  return formatHex({ r: 255 - r, g: 255 - g, b: 255 - b, a: 1 });
}

/** Mix `a` toward `b` by `amount` (0 keeps `a`, 1 gives `b`) in gamma-encoded sRGB (CSS `color-mix`). */
export function mixColors(a: string, b: string, amount = 0.5): string {
  if (a === b) return formatHex(parseColor(a));
  const from = parseColor(a);
  const to = parseColor(b);
  const t = Math.max(0, Math.min(1, Number.isFinite(amount) ? amount : 1));
  const mix = (x: number, y: number): number => x + (y - x) * t;
  return formatHex({
    r: mix(from.r, to.r),
    g: mix(from.g, to.g),
    b: mix(from.b, to.b),
    a: 1,
  });
}

/**
 * Build a `steps`-long black→white ramp tinted with `base`'s hue: OKLab L walks
 * 0→1 (ends exactly black/white, luminance strictly rising); chroma follows a
 * sine hump so the end steps stay unsaturated.
 */
export function generateScale(base: string, steps = 11): string[] {
  if (!Number.isInteger(steps) || steps < 0) {
    throw new RangeError(`steps must be a non-negative integer, got ${steps}`);
  }
  if (steps === 0) return [];

  const { r, g, b } = parseColor(base);
  const lab = rgbToOklab(r, g, b);
  const chroma = Math.hypot(lab.a, lab.b);
  const hue = Math.atan2(lab.b, lab.a);

  const out: string[] = [];
  for (let i = 0; i < steps; i++) {
    const t = steps === 1 ? 0 : i / (steps - 1);
    const c = chroma * Math.sin(Math.PI * t);
    const srgb: Rgb = oklabToRgb(t, c * Math.cos(hue), c * Math.sin(hue));
    out.push(formatHex(srgb));
  }
  return out;
}
