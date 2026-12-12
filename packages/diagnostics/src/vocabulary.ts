/**
 * The one oracle: what the themes can produce, derived once.
 *
 * Three derivations of this set used to coexist — the lint's `factsFor`,
 * the build's `deadClasses`, and the generator probe — and each new family
 * had to land in all three or a surface silently disagreed. Every consumer
 * (oxlint/ESLint visitors, `spin lsp`, the bundler build)
 * reads this module instead: a family added once is known everywhere, and a
 */

import type { EngineAnswers } from "./engine-types.ts";

/** The `animate-*` classes an author may write: the shipped author subset of the keyframes. */
const ANIMATION_VARIANTS: ReadonlySet<string> = new Set(
  AUTHOR_ANIMATIONS.map((name) => `animate-${name}`),
);
import { AUTHOR_ANIMATIONS, FAMILIES, cssPropertyName } from "@spinjs/spinnaret";
import type { TokenTree } from "@spinjs/theme";
import {
  cssVarName,
  indexTree,
  resolveAliases,
} from "@spinjs/theme";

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

/**
 * What the themes can produce, derived once.
 *
 * Moved verbatim from the lint's `factsFor` (the family loop, the
 * `VARIANTS_GROUP` prefix rule, the breakpoint/`max-` prefix read, the
 * `animationVariants()` union over the primitives' variants) and the
 * build's `deadClasses` (the values-map build, the shortcut-name fold):
 * behavior preservation is the requirement, so this moves code, not
 * redesigns it.
 */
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

  // The breakpoints are the theme's own scale, so the prefixes that carry
  // them are read from the theme rather than listed.
  for (const tree of input.trees) {
    for (const leaf of Object.values(indexTree(tree).leaves)) {
      if (leaf.path[0] !== "breakpoint") continue;
      const name = leaf.path[1];
      if (name !== undefined) {
        prefixes.add(`${name}:`);
        prefixes.add(`max-${name}:`);
      }
    }
  }

  // The theme's resolved values, for the removed-type suggestion: a dead
  // `text-sm` names the style that reads that way, the way the lint remedy
  // does. Aliases followed, last document winning.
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
    // The animation layer is vocabulary too: `animate-spin` is a real
    // class, not an unknown utility, and a check that flagged it would be
    // wrong.
    variants: new Set([...input.answers.primitives.variants, ...ANIMATION_VARIANTS]),
    prefixes,
    values,
  };
}

/**
 * The CSS properties an inline `style` or style object must not set:
 * the properties of the token-value families (the theme owns their
 * values), plus the CSS-text shorthands typed props never name. One
 * kebab-case spelling for both call sites; each side converts at its
 * boundary. Keyword-valued and runtime-valued members of those families
 * (geometry, filters, background composition) stay legal inline.
 */
const CSS_TEXT_SHORTHANDS: readonly string[] = [
  "background",
  "border",
  "border-width",
  "border-style",
  "font",
];
const THEME_VALUE_FAMILIES: ReadonlySet<string> = new Set([
  "spacing",
  "typography",
  "color",
  "borders",
  "radius",
  "backgrounds",
  "effects",
]);
const NOT_THEME_VALUE: ReadonlySet<string> = new Set([
  "top",
  "right",
  "bottom",
  "left",
  "inset",
  "inset-inline",
  "inset-block",
  "inset-inline-start",
  "inset-inline-end",
  "inset-block-start",
  "inset-block-end",
  "font-style",
  "opacity",
  "filter",
  "backdrop-filter",
  "background-image",
  "background-position",
  "background-repeat",
  "background-size",
  "background-attachment",
  "background-clip",
  "background-origin",
]);
export const THEME_STYLE_PROPERTIES: ReadonlySet<string> = new Set([
  ...FAMILIES.filter((family) => THEME_VALUE_FAMILIES.has(family.id)).flatMap(
    (family) =>
      family.props
        .map((prop) => cssPropertyName(prop))
        .filter((name) => !NOT_THEME_VALUE.has(name)),
  ),
  ...CSS_TEXT_SHORTHANDS,
]);
export { suggestTypeStyle } from "./type-style.ts";
