/** What the themes can produce, derived once for every consumer. */

import { AUTHOR_ANIMATIONS } from "@spinjs/spinnaret";
import type { TokenTree } from "@spinjs/theme";
import { cssVarName, indexTree, resolveAliases } from "@spinjs/theme";
import type { EngineAnswers } from "./engine-types.ts";

/** The `animate-*` classes an author may write: the shipped author subset of the keyframes. */
const ANIMATION_VARIANTS: ReadonlySet<string> = new Set(
  AUTHOR_ANIMATIONS.map((name) => `animate-${name}`),
);

/** What `deriveVocabulary` reads: the themes, the engine, the probe, the project. */
export interface OracleInput {
  /** The parsed theme documents, in precedence order (later wins for values). */
  readonly trees: readonly TokenTree[];
  /** The engine's families and primitive variants. */
  readonly answers: EngineAnswers;
  /** The classes the generator produces beyond the families. */
  readonly generated: ReadonlySet<string>;
}

/** What the themes can produce, derived once. */
export interface OracleVocabulary {
  /** Every utility the catalog names, plus `generated`. */
  readonly utilities: ReadonlySet<string>;
  /** The primitives' own variants plus the animation layer's. */
  readonly variants: ReadonlySet<string>;
  /** The catalog's variant prefixes plus the theme's own breakpoint steps. */
  readonly prefixes: ReadonlySet<string>;
  /** The theme's own values, by custom property name (aliases followed). */
  readonly values: ReadonlyMap<string, string>;
}

/** The catalog group that holds the variant prefixes. */
const VARIANTS_GROUP = "variants";

/** The theme token group holding breakpoint steps. */
const BREAKPOINT_GROUP = "breakpoint";

/** What the themes can produce, derived once. */
export function deriveVocabulary(input: OracleInput): OracleVocabulary {
  const utilities = new Set<string>(input.generated);
  const prefixes = new Set<string>();
  for (const family of input.answers.families) {
    for (const utility of family.utilities) {
      utilities.add(utility);
      if (family.id === VARIANTS_GROUP) {
        prefixes.add(utility);
        continue;
      }
    }
  }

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
    variants: new Set([...input.answers.primitives.variants, ...ANIMATION_VARIANTS]),
    prefixes,
    values,
  };
}

export { THEME_STYLE_PROPERTIES } from "@spinjs/spinnaret";
export { suggestTypeStyle } from "./type-style.ts";
