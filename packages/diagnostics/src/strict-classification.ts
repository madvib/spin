/**
 * The shared strict-classification adapter.
 *
 * The closed-vocabulary lint and the build gate ask the same questions of a
 * class: can the project produce it, and does the file's zone allow it. One
 * pure answer for each keeps the editor rule and the hard gate from drifting.
 */

import type { Facts } from "./core.ts";
import { coreName } from "./semantic.ts";
import { type UtilitiesPolicy, zoneDenies, zoneKindOf, type ZoneVocabulary } from "./zone.ts";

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

/**
 * Whether the vocabulary can produce a class.
 *
 * The question the closed-vocabulary rule asks of a class in markup, also
 * asked of the classes a shortcut spends: a variant prefix does not change
 * what a utility is, and an icon glyph comes from the icon preset — or
 * from the project's declared set, when it declares one.
 */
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

/** A token the build gate classifies against the vocabulary and the zone. */
export interface StrictTokenInput {
  readonly cls: string;
  readonly prefixes: ReadonlySet<string>;
  readonly vocabulary: ReadonlySet<string>;
  readonly matched: ReadonlySet<string>;
  readonly hostZoned: boolean;
  readonly zoneVocab: ZoneVocabulary;
  readonly utilitiesPolicy?: UtilitiesPolicy;
}

/** The verdict for one token, before the caller's own variant-compound check. */
export interface StrictTokenClassification {
  readonly core: string;
  readonly known: boolean;
  readonly dead: boolean;
  readonly zoneDenied: boolean;
}

/**
 * Classify one build token.
 *
 * `known` mirrors the generator's own resolution plus the catalogued
 * vocabulary. The `group`/`peer` markers have no token to resolve but are
 * not dead: they are the system's own classes. The zone verdict is
 * only meaningful in a host template the project zoned as layout-only;
 * shortcut parts pass `hostZoned: false` and ignore it.
 */
export function classifyStrictToken(input: StrictTokenInput): StrictTokenClassification {
  const { cls, prefixes, vocabulary, matched, hostZoned, zoneVocab, utilitiesPolicy } = input;
  const core = coreName(cls, prefixes);
  const known = matched.has(cls) || vocabulary.has(cls) || matched.has(core) || vocabulary.has(core);
  const exempt = isStateMarker(cls);
  return {
    core,
    known,
    dead: !exempt && !known,
    zoneDenied: hostZoned && zoneDenies(utilitiesPolicy ?? "layout", zoneKindOf(cls, zoneVocab)),
  };
}
