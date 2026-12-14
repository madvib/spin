/** Font loading: `@font-face` sources for the families a theme names. */

import * as v from "valibot";
import type { ValidationIssue } from "../pipeline/types.ts";
import { asRecord } from "../json.ts";

const Font = v.object({
  family: v.pipe(v.string(), v.nonEmpty("a font needs a family name")),
  src: v.pipe(v.string(), v.nonEmpty("a font needs a source")),
  weight: v.optional(v.string()),
  style: v.optional(v.string()),
  display: v.optional(
    v.picklist(["auto", "block", "swap", "fallback", "optional"]),
  ),
});

export type FontDeclaration = v.InferOutput<typeof Font>;

export interface FontResult {
  /** Declarations that parsed, in document order. */
  fonts: FontDeclaration[];
  /** One issue per declaration that did not, naming its index. */
  issues: ValidationIssue[];
}

/** The declared fonts, plus what was wrong with the ones that were not. */
export function readFonts(doc: Record<string, unknown>): FontResult {
  const declared = asRecord(asRecord(doc)?.["$extensions"])?.["spin"];
  const fontList = asRecord(declared)?.["fonts"];
  if (!Array.isArray(fontList)) return { fonts: [], issues: [] };

  const result: FontResult = { fonts: [], issues: [] };
  for (const [index, entry] of fontList.entries()) {
    const parsed = v.safeParse(Font, entry);
    if (parsed.success) {
      result.fonts.push(parsed.output);
      continue;
    }
    // Malformed declarations are reported, not dropped.
    for (const issue of parsed.issues) {
      const key = issue.path?.map((segment) =>
        typeof segment === "object" && segment !== null
          ? String(segment.key)
          : String(segment)
      ).join(".") ?? "";
      result.issues.push({
        path: `$extensions.spin.fonts[${index}]${key ? `.${key}` : ""}`,
        message: issue.message,
      });
    }
  }
  return result;
}

/** One `@font-face` block per distinct family, in declaration order. */
export function fontFaces(result: FontResult): string {
  const seen = new Set<string>();
  const blocks: string[] = [];
  for (const font of result.fonts) {
    if (seen.has(font.family)) continue;
    seen.add(font.family);
    blocks.push([
      "@font-face {",
      `  font-family: "${font.family.replace(/["\\\n\r]/g, (ch) => `\\${ch}`)}";`,
      `  src: ${font.src};`,
      ...(font.weight !== undefined ? [`  font-weight: ${font.weight};`] : []),
      ...(font.style !== undefined ? [`  font-style: ${font.style};`] : []),
      ...(font.display !== undefined
        ? [`  font-display: ${font.display};`]
        : []),
      "}",
    ].join("\n"));
  }
  return blocks.join("\n\n");
}
