// Invariant: a pair that cannot be scored fails closed, never silently passes.
import type { Diagnostic } from "./diagnostics.ts";

export const CONTRAST_FLOOR = 4.5;
const HEX6 = /^#[0-9a-fA-F]{6}$/;

export interface ContrastPair {
  readonly fg: string;
  readonly bg: string;
}

export type Palette = Record<string, Record<string, string>>;

function luminance(hex: string): number {
  const rgb = [1, 3, 5].map((i) => {
    const channel = parseInt(hex.slice(i, i + 2), 16) / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * rgb[0]! + 0.7152 * rgb[1]! + 0.0722 * rgb[2]!;
}

function ratio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** Every pair in every mode: floor met (silent) or named (diagnostic). */
export function checkContrast(
  pairs: ContrastPair[],
  palettes: Palette,
  floor = CONTRAST_FLOOR,
): Diagnostic[] {
  const out: Diagnostic[] = [];
  for (const [mode, palette] of Object.entries(palettes)) {
    for (const pair of pairs) {
      const fg = palette[pair.fg];
      const bg = palette[pair.bg];
      if (fg === undefined || bg === undefined || !HEX6.test(fg) || !HEX6.test(bg)) {
        const missing =
          fg === undefined || !HEX6.test(fg) ? pair.fg : pair.bg;
        out.push({
          code: "unknown-token",
          severity: "error",
          message: `"${missing}" has no resolved color in mode "${mode}".`,
          fix: `Resolve every gated token to a hex value per mode before checking.`,
        });
        continue;
      }
      const value = ratio(fg, bg);
      if (value < floor) {
        out.push({
          code: "low-contrast",
          severity: "error",
          message: `"${pair.fg}" on "${pair.bg}" scores ${value.toFixed(2)}:1 in mode "${mode}" (floor ${floor}:1).`,
          fix: `Darken the foreground or lighten the background until the pair clears ${floor}:1 in every mode.`,
        });
      }
    }
  }
  return out;
}
