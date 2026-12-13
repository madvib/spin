/** Class vocabulary and icon collection diagnostics. */

import { coreName } from "./semantic.ts";
import { isProducibleClass, isStateMarker } from "./strict-classification.ts";
import { suggestTypeStyle } from "./type-style.ts";
import type { ClassFacts, Facts, Finding } from "./core.ts";

export function checkClosedVocabulary(
  facts: Facts,
  node: ClassFacts,
): Finding[] {
  if (!facts.readable) return [];
  const out: Finding[] = [];
  for (const [index, cls] of node.classes.entries()) {
    if (isStateMarker(cls)) continue;
    if (facts.variants.has(cls)) continue;
    if (facts.utilities.has(cls)) continue;
    const core = coreName(cls, facts.prefixes);
    if (facts.utilities.has(core)) continue;
    if (facts.variants.has(core)) continue;
    // Icon glyphs come from the icon preset, not the token vocabulary —
    // unless the project declares its icon set, in which case only that
    // set's glyphs (and the project's saved icons) pass.
    if (core.startsWith("i-")) {
      if (isProducibleClass({ facts, cls })) continue;
      out.push({
        messageId: "iconCollection",
        data: { cls, collections: [...facts.iconCollections].sort().join(", ") },
        position: node.position,
        remedy: `Choose a glyph from ${[...facts.iconCollections].sort().map((name) => `\`${name}\``).join(", ")}, or save this glyph to \`spin/icons/\`.`,
      });
      continue;
    }
    const suggestion = suggestTypeStyle(core, facts.values, node.tag);
    // A removed type utility carries its edit: drop the class token (with
    // the touching space). Generic unknowns carry none — foreign classes
    // are the author's to remove, never the fixer's to strip blind.
    const token =
      suggestion === undefined
        ? undefined
        : node.tokens?.find((candidate) => candidate.name === cls);
    const fix =
      token === undefined
        ? undefined
        : token.spaceAfter
          ? { range: [token.range[0], token.range[1] + 1] as const, text: "" }
          : token.spaceBefore
            ? { range: [token.range[0] - 1, token.range[1]] as const, text: "" }
            : { range: token.range, text: "" };
    out.push({
      messageId: "unknown",
      data: { cls },
      position: node.position,
      remedy: suggestion !== undefined
        ? "Did you mean the `" + suggestion + "` style? Drop `" + cls + "` and spend `textStyle: \"" + suggestion + "\"` instead — a literal class generates no CSS."
        : `Replace \`${cls}\` with a typed ui() call or a semantic primitive. If this file contains legacy non-Spin UI, exclude its path via \`!\` negations in \`include\` in \`spin.ts\` instead of suppressing with shortcuts.`,
      ...(fix === undefined ? {} : { fix }),
    });
  }
  return out;
}

