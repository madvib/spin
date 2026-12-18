/**
 * The shared strict-classification adapter for literal classes.
 *
 * The closed-vocabulary lint and the build gate ask the same question of a
 * literal class: can the project produce it. Typed-zone enforcement lives in
 * the compiler and reads typed props, not class strings.
 */

import type { Facts } from "./core.ts";
import { coreName } from "./semantic.ts";

export function isStateMarker(cls: string): boolean {
  return cls === "group" || cls === "peer";
}

/**
 * Whether an icon glyph is inside the project's icon set.
 *
 * Undeclared means unenforced: a project that names no collection spends
 * whatever the icon preset resolves. A declared set holds `i-<collection>-*`
 * to its collections — matched by prefix, so a multi-word collection
 * (`material-symbols`) reads whole — and a glyph the project saved passes
 * by its exact name, whatever set it came from.
 */
function iconAllowed(facts: Facts, core: string): boolean {
  if (facts.iconCollections.size === 0) return true;
  if (facts.savedIcons.has(core)) return true;
  for (const collection of facts.iconCollections) {
    if (core.startsWith(`i-${collection}-`) || core === `i-${collection}`) return true;
  }
  return false;
}

/** Whether the literal class vocabulary can produce a class. */
export function isProducibleClass(input: { facts: Facts; cls: string }): boolean {
  const { facts, cls } = input;
  if (isStateMarker(cls)) return true;
  if (facts.utilities.has(cls)) return true;
  if (facts.variants.has(cls)) return true;
  const core = coreName(cls, facts.prefixes);
  if (core.startsWith("i-")) return iconAllowed(facts, core);
  if (facts.utilities.has(core)) return true;
  if (facts.variants.has(core)) return true;
  return false;
}

/** A literal token the build gate classifies against the closed vocabulary. */
export interface StrictTokenInput {
  readonly cls: string;
  readonly prefixes: ReadonlySet<string>;
  readonly vocabulary: ReadonlySet<string>;
}

/** The verdict for one literal token. */
export interface StrictTokenClassification {
  readonly core: string;
  readonly known: boolean;
  readonly dead: boolean;
}

export function classifyStrictToken(input: StrictTokenInput): StrictTokenClassification {
  const { cls, prefixes, vocabulary } = input;
  const core = coreName(cls, prefixes);
  const known = vocabulary.has(cls) || vocabulary.has(core);
  const exempt = isStateMarker(cls);
  return {
    core,
    known,
    dead: !exempt && !known,
  };
}
