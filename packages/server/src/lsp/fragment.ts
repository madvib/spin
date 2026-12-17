import * as primitivesModule from "@spinjs/primitives";
import { matchBrace } from "@spinjs/spinnaret/markup";

export interface FragmentSegment {
  readonly displayStart: number;
  readonly synthStart: number;
  readonly length: number;
}

let runtimeNames: readonly string[] | undefined;
const PRIMITIVE_NAMES = Object.keys(primitivesModule);

async function syntheticHeader(text: string): Promise<string> {
  const used = (names: readonly string[]): string[] =>
    names.filter((n) => new RegExp(`\\b${n}\\b`).test(text));
  const parts: string[] = [];
  // The runtime is an optional peer of the toolchain.
  runtimeNames ??= Object.keys(await import("@spinjs/spin"));
  const rt = used(runtimeNames);
  if (rt.length > 0) parts.push(`import { ${rt.join(", ")} } from "@spinjs/spin";`);
  const pr = used(PRIMITIVE_NAMES);
  if (pr.length > 0) parts.push(`import { ${pr.join(", ")} } from "@spinjs/spin/primitives";`);
  if (/\btokens\b/.test(text)) parts.push(`import { tokens } from "@spinjs/theme/tokens";`);
  return parts.length > 0 ? `${parts.join("\n")}\n` : "";
}

/**
 * Markup fragments (no imports of their own) are rewritten as expression
 * statements behind a synthetic header so the language server can resolve
 * the calls inside `{...}` holes. Returns null for whole-file text.
 */
export async function wrapFragment(
  text: string,
): Promise<{ readonly synth: string; readonly segments: readonly FragmentSegment[] } | null> {
  if (!text.trimStart().startsWith("<")) return null;
  const holes: { expr: string; start: number }[] = [];
  for (let i = 0; i < text.length; i += 1) {
    if (text[i] === "$" && text[i + 1] === "{") {
      const close = matchBrace(text, i + 1, text.length);
      holes.push({ expr: text.slice(i + 2, close), start: i + 2 });
      i = close;
    } else if (text[i] === "{") {
      const close = matchBrace(text, i, text.length);
      if (close < text.length) {
        holes.push({ expr: text.slice(i + 1, close), start: i + 1 });
        i = close;
      }
    }
  }
  if (holes.length === 0) return null;
  let synth = await syntheticHeader(text);
  const segments: FragmentSegment[] = [];
  for (const hole of holes) {
    segments.push({ displayStart: hole.start, synthStart: synth.length + 1, length: hole.expr.length });
    synth += `(${hole.expr});\n`;
  }
  return { synth, segments };
}

/** Map a synth span back to displayed offsets, or null outside every hole. */
export function mapThroughSegments(
  segments: readonly FragmentSegment[],
  start: number,
  end: number,
): readonly [number, number] | null {
  const segment = segments.find((s) => start >= s.synthStart && end <= s.synthStart + s.length);
  if (segment === undefined) return null;
  return [
    segment.displayStart + (start - segment.synthStart),
    segment.displayStart + (end - segment.synthStart),
  ];
}
