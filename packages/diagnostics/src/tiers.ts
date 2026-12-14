/**
 * What a utility does to an element, read from the catalog's grouping:
 * layout (where/how big), skin (how it looks), structure (text size),
 * spacing (layout that lands on a theme-typed element). The map is by
 * catalog group, so a new family is tiered the moment the catalog names it.
 */

import type { UtilityFamily } from "./engine-types.ts";
import type { Decision } from "./properties.ts";

/** What a utility does to an element. */
export type Tier = "layout" | "skin" | "structure" | "spacing";

/** Every catalog group except `variants` (prefixes, not utilities). */
export const TIER_BY_GROUP: Readonly<Record<string, Tier>> = {
  layout: "layout",
  sizing: "layout",
  grid: "layout",
  display: "layout",
  text: "layout",
  position: "layout",
  overflow: "layout",
  padding: "layout",
  margin: "layout",
  gap: "layout",
  interactivity: "layout",
  transitions: "layout",

  background: "skin",
  "text-color": "skin",
  border: "skin",
  divide: "skin",
  radius: "skin",
  shadow: "skin",
  opacity: "skin",
  "text-decoration": "skin",
  typography: "skin",

  // Named styles inherit the raw sizes' tier.
  "font-style": "structure",
};

/** The word the message uses for what a tier overwrites. */
const DECISION_BY_TIER: Readonly<Record<Tier, string>> = {
  layout: "layout",
  skin: "fill",
  structure: "size",
  spacing: "spacing",
};

export function decisionOf(tier: Tier): string {
  return DECISION_BY_TIER[tier];
}

/** The decision each catalog group makes, in the primitives' own names. */
export const PAINT_BY_GROUP: Readonly<Record<string, Decision>> = {
  background: "background",
  "text-color": "ink",
  border: "edge",
  divide: "edge",
  radius: "corner",
  shadow: "elevation",
  opacity: "opacity",
  "text-decoration": "decoration",
  "font-style": "size",
};

/** The decision a utility makes; `typography` splits by utility name. */
export function paintKeyFor(
  utility: string,
  group: string,
): Decision | undefined {
  const named = PAINT_BY_GROUP[group];
  if (named !== undefined) return named;
  if (group === "typography") {
    if (utility.startsWith("outline-")) return "edge";
    return "case";
  }
  return undefined;
}


/** The catalog group holding variant prefixes, not tiered utilities. */
const VARIANTS_GROUP = "variants";

/** Build a utility -> tier lookup directly from engine families (theme-backed first). */
export function tiersForFamilies(families: readonly UtilityFamily[]): Map<string, Tier> {
  const tiers = new Map<string, Tier>();
  for (const family of families) {
    if (family.id === VARIANTS_GROUP) continue;
    const tier = family.tier ?? TIER_BY_GROUP[family.id];
    if (tier === undefined) continue;
    for (const utility of family.utilities) {
      if (!tiers.has(utility)) tiers.set(utility, tier);
    }
  }
  return tiers;
}
/** Spacing is layout unless the theme types the element AND states the same family (padding/margin). */
export function tierInPlace(
  tier: Tier,
  properties: readonly string[],
  element: ReadonlyMap<string, string>,
): Tier {
  if (tier !== "layout") return tier;
  const hasPrefix = (names: Iterable<string>, prefix: string): boolean => {
    for (const name of names) if (name.startsWith(prefix)) return true;
    return false;
  };
  const pads = hasPrefix(properties, "padding") && hasPrefix(element.keys(), "padding");
  return pads || (hasPrefix(properties, "margin") && hasPrefix(element.keys(), "margin"))
    ? "spacing"
    : tier;
}
