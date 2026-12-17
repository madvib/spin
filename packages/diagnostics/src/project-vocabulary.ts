/** The typed, theme-derived facts a lint reads. */

import {
  cssVarName,
  designLanguages,
  indexTree,
  parseTokens,
} from "@spinjs/theme";
import type { ThemeDocument, TokenTree } from "@spinjs/theme";
import { deriveVocabulary } from "./vocabulary.ts";
import type { Facts } from "./core.ts";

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

/** Token paths by custom-property name. */
function pathsOf(trees: readonly TokenTree[]): Map<string, string> {
  const paths = new Map<string, string>();
  for (const tree of trees) {
    for (const leaf of Object.values(indexTree(tree).leaves)) {
      if (!Array.isArray(leaf.path) || leaf.path.length === 0) continue;
      paths.set(cssVarName(leaf.path), leaf.path.join("."));
    }
  }
  return paths;
}

/**
 * Invariant: no readable document means unreadable facts — the checks
 * abstain rather than flag every class.
 */
export function factsFor(
  documents: readonly ThemeDocument[],
  generated: ReadonlySet<string> = new Set(),
  iconCollections: ReadonlySet<string> = new Set(),
  savedIcons: ReadonlySet<string> = new Set(),
): Facts {
  const trees = treesOf(documents);
  if (trees.length === 0) return unreadable();
  const oracle = deriveVocabulary({ trees, generated: generated ?? new Set() });
  return {
    readable: true,
    utilities: new Set<string>(oracle.utilities),
    variants: oracle.variants,
    prefixes: oracle.prefixes,
    values: new Map(oracle.values),
    paths: pathsOf(trees),
    iconCollections: iconCollections ?? new Set(),
    savedIcons: savedIcons ?? new Set(),
  };
}

/** The facts of a vocabulary nobody could read. */
function unreadable(): Facts {
  return {
    readable: false,
    utilities: new Set(),
    variants: new Set(),
    prefixes: new Set(),
    values: new Map(),
    paths: new Map(),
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
  generated: ReadonlySet<string> = new Set(),
  iconCollections: ReadonlySet<string> = new Set(),
  savedIcons: ReadonlySet<string> = new Set(),
): Facts {
  return factsFor(
    [...Object.values(designLanguages), ...Object.values(projectThemes ?? {})],
    generated,
    iconCollections,
    savedIcons,
  );
}
