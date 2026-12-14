/**
 * Invariant: engine answers arrive through `EngineAnswers` and theme
 * producibility through `deriveVocabulary`; never re-derived here.
 */

import {
  cssVarName,
  indexTree,
  parseTokens,
} from "@spinjs/theme";
import type { ThemeDocument, TokenTree } from "@spinjs/theme";
import { designLanguages } from "@spinjs/theme";
import { fallbackAnswers } from "./engine-types.ts";
import type { EngineAnswers } from "./engine-types.ts";
import { deriveVocabulary } from "./vocabulary.ts";
import type { Facts } from "./core.ts";
import { paintKeyFor, tiersForFamilies } from "./tiers.ts";
import type { Decision } from "./properties.ts";
import type { Surfaces } from "./surface.ts";

/** The catalog group that holds the variant prefixes. */
const VARIANTS_GROUP = "variants";
const COLOR_GROUP = "color";
const INK_PREFIX = "on-";

/** The trees a set of documents parses to, in order; malformed documents skipped. */
function treesOf(documents: readonly ThemeDocument[]): TokenTree[] {
  const out: TokenTree[] = [];
  if (!Array.isArray(documents)) return out;
  for (const document of documents) {
    if (document === null || document === undefined) continue;
    const parsed = parseTokens(document);
    if (!parsed.ok) continue;
    out.push(parsed.tree);
  }
  return out;
}

/** Token paths by custom-property name, and the color leaves' names, in one leaf pass. */
function themeMaps(trees: readonly TokenTree[]): {
  paths: Map<string, string>;
  colors: Set<string>;
} {
  const paths = new Map<string, string>();
  const colors = new Set<string>();
  for (const tree of trees) {
    for (const leaf of Object.values(indexTree(tree).leaves)) {
      if (!Array.isArray(leaf.path) || leaf.path.length === 0) continue;
      paths.set(cssVarName(leaf.path), leaf.path.join("."));
      if (leaf.type === "color" && leaf.path[0] === COLOR_GROUP) {
        colors.add(leaf.path.slice(1).join("-"));
      }
    }
  }
  return { paths, colors };
}

/**
 * Invariant: no readable document means an unreadable vocabulary — the
 * checks abstain rather than flag every class. `generated` classes join
 * the vocabulary, not the tiers (no family names them).
 */
export function factsFor(
  documents: readonly ThemeDocument[],
  answers: EngineAnswers,
  generated: ReadonlySet<string> = new Set(),
  components: readonly string[] = [],
  iconCollections: ReadonlySet<string> = new Set(),
  savedIcons: ReadonlySet<string> = new Set(),
): Facts {
  const fallback = fallbackAnswers();
  const families = Array.isArray(answers?.families) ? answers.families : fallback.families;
  const usable: EngineAnswers = {
    ...(answers ?? fallback),
    families,
    primitives: {
      scopes: Array.isArray(answers?.primitives?.scopes) ? answers.primitives.scopes : fallback.primitives.scopes,
      variants: answers?.primitives?.variants ?? fallback.primitives.variants,
    },
    surfaces: answers?.surfaces ?? fallback.surfaces,
  };
  const trees = treesOf(documents);
  if (trees.length === 0) return unreadable(usable.surfaces);

  const oracle = deriveVocabulary({ trees, answers: usable, generated: generated ?? new Set() });
  const utilities = new Set<string>(oracle.utilities);
  const tiers = tiersForFamilies(families);
  const paints = new Map<string, Decision>();
  for (const family of families) {
    if (family?.id === VARIANTS_GROUP) continue;
    const familyUtilities = Array.isArray(family?.utilities) ? family.utilities : [];
    if ((family.tier ?? tiers.get(familyUtilities[0] ?? "")) === undefined) continue;
    for (const utility of familyUtilities) {
      const decision = paintKeyFor(utility, family.id);
      if (decision === undefined) continue;
      if (!paints.has(utility)) paints.set(utility, decision);
    }
  }
  const prefixes = oracle.prefixes;
  const { paths, colors } = themeMaps(trees);
  const inks = new Set([...colors].filter((name) => name.startsWith(INK_PREFIX)));

  return {
    readable: true,
    utilities,
    variants: oracle.variants,
    scopes: [...(usable.primitives?.scopes ?? [])],
    tiers,
    paints,
    prefixes,
    components: components ?? [],
    colors,
    inks,
    values: new Map(oracle.values),
    paths,
    surfaces: usable.surfaces,
    iconCollections: iconCollections ?? new Set(),
    savedIcons: savedIcons ?? new Set(),
  };
}

/**
 * The facts of a vocabulary nobody could read.
 */
function unreadable(surfaces: Surfaces): Facts {
  return {
    readable: false,
    utilities: new Set(),
    variants: new Set(),
    scopes: [],
    tiers: new Map(),
    paints: new Map(),
    components: [],
    prefixes: new Set(),
    colors: new Set(),
    inks: new Set(),
    values: new Map(),
    paths: new Map(),
    surfaces,
    iconCollections: new Set(),
    savedIcons: new Set(),
  };
}

/**
 * Invariant: design languages first, project themes last — where they
 * disagree on a value, the project's is what renders.
 */
export function projectFacts(
  projectThemes: Record<string, ThemeDocument>,
  answers: EngineAnswers,
  generated: ReadonlySet<string> = new Set<string>(),
  components: readonly string[] = [],
  iconCollections: ReadonlySet<string> = new Set(),
  savedIcons: ReadonlySet<string> = new Set(),
): Facts {
  return factsFor(
    [...Object.values(designLanguages), ...Object.values(projectThemes ?? {})],
    answers,
    generated,
    components,
    iconCollections,
    savedIcons,
  );
}
