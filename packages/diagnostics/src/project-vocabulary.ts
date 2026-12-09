/**
 * Per-project facts assembly over oracle vocabulary + theme leaves.
 *
 * `factsFor` builds the `Facts` the checks decide from: the utility
 * families, the claimed primitives, and the surfaces arrive through
 * `EngineAnswers` — filled by the engine, never reached for — and what
 * the themes can produce arrives through the shared oracle
 * (`deriveVocabulary`), never re-derived. The colours, values, and paths
 * come from the theme documents beside them.
 */

import {
  cssVarName,
  indexTree,
  parseTokens,
} from "@spinjs/theme";
import type { ThemeDocument, TokenTree } from "@spinjs/theme";
import { designLanguages } from "@spinjs/theme";
import type { EngineAnswers } from "./engine-types.ts";
import { deriveVocabulary } from "./vocabulary.ts";
import type { Facts } from "./core.ts";
import { paintKeyFor, tiersForFamilies } from "./tiers.ts";
import type { Decision } from "./properties.ts";
import type { Surfaces } from "./surface.ts";

/** The catalog group that holds the variant prefixes. */
const VARIANTS_GROUP = "variants";

/** The trees a set of documents parses to, in order. */
function treesOf(documents: readonly ThemeDocument[]): TokenTree[] {
  const out: TokenTree[] = [];
  for (const document of documents) {
    const parsed = parseTokens(document);
    if (!parsed.ok) continue;
    out.push(parsed.tree);
  }
  return out;
}

/**
 * The facts for a set of theme documents and the engine's answers about them.
 *
 * An empty set of documents is not "a theme with nothing in it" — it is a
 * vocabulary that could not be read, and the checks abstain rather than flag
 * every class in the file.
 *
 * `generated` is the classes the engine produces beyond the families — the
 * ones wind4 answers for. They are added to the vocabulary, not to the
 * tiers: a class no family names has no tier, so the semantic check has
 * nothing to say about it.
 *
 */
export function factsFor(
  documents: readonly ThemeDocument[],
  answers: EngineAnswers,
  generated: ReadonlySet<string> = new Set(),
  components: readonly string[] = [],
  iconCollections: ReadonlySet<string> = new Set(),
  savedIcons: ReadonlySet<string> = new Set(),
): Facts {
  const trees = treesOf(documents);
  if (trees.length === 0) return unreadable(answers.surfaces);

  const oracle = deriveVocabulary({ trees, answers, generated });
  const utilities = new Set<string>([...oracle.utilities]);
  const tiers = tiersForFamilies(answers.families);
  const paints = new Map<string, Decision>();
  for (const family of answers.families) {
    if (family.id === VARIANTS_GROUP) continue;
    if ((family.tier ?? tiers.get(family.utilities[0] ?? "")) === undefined) continue;
    for (const utility of family.utilities) {
      const decision = paintKeyFor(utility, family.id);
      if (decision === undefined) continue;
      if (!paints.has(utility)) paints.set(utility, decision);
    }
  }
  const prefixes = oracle.prefixes;

  const colors = new Set<string>();
  for (const tree of trees) {
    for (const leaf of Object.values(indexTree(tree).leaves)) {
      if (leaf.type !== "color" || leaf.path[0] !== "color") continue;
      colors.add(leaf.path.slice(1).join("-"));
    }
  }
  const inks = new Set(
    [...colors].filter((name) => name.startsWith("on-")),
  );

  return {
    readable: true,
    utilities,
    variants: oracle.variants,
    scopes: [...answers.primitives.scopes],
    tiers,
    paints,
    prefixes,
    components,
    colors,
    inks,
    values: new Map(oracle.values),
    paths: pathsOf(trees),
    surfaces: answers.surfaces,
    iconCollections,
    savedIcons,
  };
}

/**
 * The theme's token paths, by custom property name.
 *
 * The path is the token's own name in the document, and the variable is the
 * generator's spelling of it. A theme that renames a token renames both, so
 * the path is what a reader asks for.
 */
function pathsOf(trees: readonly TokenTree[]): Map<string, string> {
  const out = new Map<string, string>();
  for (const tree of trees) {
    for (const leaf of Object.values(indexTree(tree).leaves)) {
      out.set(cssVarName(leaf.path), leaf.path.join("."));
    }
  }
  return out;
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
  * The facts of a project: its own themes, and the design languages beside them.
  *
  * The languages are the fallback, not the owned set: a project that has forked
  * a theme still serves the others, so both are in the vocabulary. And the
  * project's own theme is read LAST, because a value is the project's
  * answer: where the project and the language it was forked from disagree,
  * the project is what the pages render.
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
    [...Object.values(designLanguages), ...Object.values(projectThemes)],
    answers,
    generated,
    components,
    iconCollections,
    savedIcons,
  );
}
