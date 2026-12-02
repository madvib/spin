/** Class vocabulary and icon collection diagnostics. */

import { coreName, replacementOf } from "./semantic.ts";
import { isProducibleClass, isStateMarker } from "./strict-classification.ts";
import { suggestTypeStyle } from "./type-style.ts";
import type { ClassFacts, Facts, Finding } from "./core.ts";

export function checkClosedVocabulary(
  facts: Facts,
  node: ClassFacts,
): Finding[] {
  if (!facts.readable) return [];
  const out: Finding[] = [];
  // A declaration that names its own error reports it on every class list
  // instead of standing down: an empty shortcut must fail the lint, not
  // silence it.
  if (facts.shortcutError !== undefined) {
    out.push({
      messageId: "shortcutError",
      data: { error: facts.shortcutError },
      position: node.position,
      remedy: facts.shortcutError,
    });
    return out;
  }
  // The project composes, and the lint cannot see what it composed: the
  // vocabulary is incomplete, and a class the project declared would be
  // reported as one it does not know. The rule says nothing rather than
  // say the wrong thing.
  if (facts.shortcuts === null) return [];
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
    const shortcut = facts.shortcuts.get(cls) ?? facts.shortcuts.get(core);
    if (shortcut !== undefined) {
      for (const part of shortcut) {
        if (isProducibleClass({ facts, cls: part })) continue;
        if (coreName(part, facts.prefixes).startsWith("i-")) {
          out.push({
            messageId: "iconShortcut",
            data: { shortcut: cls, cls: part, collections: [...facts.iconCollections].sort().join(", ") },
            position: node.position,
            remedy: "Change the icon in `" + cls + "`, or save its glyph to `spin/icons/`.",
          });
          continue;
        }
        out.push({
          messageId: "shortcut",
          data: { shortcut: cls, cls: part },
          position: node.position,
          remedy: "Change what `" + cls + "` expands to, or drop it.",
        });
      }
      continue;
    }
    const suggestion = suggestTypeStyle(core, facts.values, node.tag);
    out.push({
      messageId: "unknown",
      data: { cls },
      position: node.position,
      ...(suggestion !== undefined ? { fix: replacementOf(node, index, suggestion) } : {}),
      remedy: suggestion !== undefined
        ? "Did you mean `" + suggestion + "`? Drop `" + cls + "` and wear the style instead."
        : `Replace \`${cls}\` with Spin utilities or a semantic primitive. If this file contains legacy non-Spin UI, exclude its path via \`!\` negations in \`include\` in \`spin.ts\` instead of suppressing with shortcuts.`,
    });
  }
  return out;
}

