/** What the themes can produce, derived once for every consumer. */

import { AUTHOR_ANIMATIONS } from "@spinjs/spinnaret";
import type { TokenTree } from "@spinjs/theme";
import { cssVarName, indexTree, resolveAliases } from "@spinjs/theme";

/** The `animate-*` classes an author may write: the shipped author subset of the keyframes. */
const ANIMATION_VARIANTS: ReadonlySet<string> = new Set(
  AUTHOR_ANIMATIONS.map((name) => `animate-${name}`),
);

/** What `deriveVocabulary` reads: the themes and project-generated classes. */
export interface OracleInput {
  /** The parsed theme documents, in precedence order (later wins for values). */
  readonly trees: readonly TokenTree[];
  /** The classes the project's primitives/generator produce. */
  readonly generated: ReadonlySet<string>;
}

/** What the themes and generated declarations can produce, derived once. */
export interface OracleVocabulary {
  /** Generated literal classes plus project-declared classes. */
  readonly utilities: ReadonlySet<string>;
  /** The animation layer's shipped author variants. */
  readonly variants: ReadonlySet<string>;
  /** The theme's own breakpoint prefixes. */
  readonly prefixes: ReadonlySet<string>;
  /** The theme's own values, by custom property name (aliases followed). */
  readonly values: ReadonlyMap<string, string>;
}

const BREAKPOINT_GROUP = "breakpoint";

export function deriveVocabulary(input: OracleInput): OracleVocabulary {
  const utilities = new Set<string>(input.generated);
  const prefixes = new Set<string>();

  // Breakpoint prefixes come from the theme's own scale.
  for (const tree of input.trees) {
    for (const leaf of Object.values(indexTree(tree).leaves)) {
      if (leaf.path[0] !== BREAKPOINT_GROUP) continue;
      const name = leaf.path[1];
      if (name !== undefined) {
        prefixes.add(`${name}:`);
        prefixes.add(`max-${name}:`);
      }
    }
  }

  // Resolved theme values by custom property; aliases followed, last document winning.
  const values = new Map<string, string>();
  for (const tree of input.trees) {
    const resolved = resolveAliases(tree);
    for (const leaf of Object.values(indexTree(resolved.tree).leaves)) {
      const value = leaf.value;
      if (value === undefined || value === null) continue;
      values.set(cssVarName(leaf.path), String(value));
    }
  }

  return {
    utilities,
    variants: new Set(ANIMATION_VARIANTS),
    prefixes,
    values,
  };
}

export { THEME_STYLE_PROPERTIES } from "@spinjs/spinnaret";
export { suggestTypeStyle } from "./type-style.ts";
