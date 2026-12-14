/** Class vocabulary and icon collection diagnostics. */

import { classSiteRemovalOf } from "./class-sites.ts";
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
  const iconCollections = [...(facts.iconCollections ?? [])].sort();
  const iconCollectionNames = iconCollections.map((name) => `\`${name}\``).join(", ");
  for (const [index, cls] of (node.classes ?? []).entries()) {
    if (isStateMarker(cls)) continue;
    if (facts.variants.has(cls)) continue;
    if (facts.utilities.has(cls)) continue;
    const core = coreName(cls, facts.prefixes);
    if (facts.utilities.has(core)) continue;
    if (facts.variants.has(core)) continue;
    // Invariant: icon glyphs pass only via the declared set / saved icons.
    if (core.startsWith("i-")) {
      if (isProducibleClass({ facts, cls })) continue;
      out.push({
        messageId: "iconCollection",
        data: { cls, collections: iconCollections.join(", ") },
        position: node.position,
        remedy: `Choose a glyph from ${iconCollectionNames}, or save this glyph to \`spin/icons/\`.`,
      });
      continue;
    }
    const suggestion = suggestTypeStyle(core, facts.values, node.tag);
    // Invariant: only a removed type utility carries a fix; generic
    // unknowns are never stripped blind.
    const token =
      suggestion === undefined
        ? undefined
        : node.tokens?.find((candidate) => candidate.name === cls);
    const fix = token === undefined ? undefined : classSiteRemovalOf(token);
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

