/**
 * What the style engines answer, joined.
 *
 * The lint judges residual strings (teaching specimens, consumer
 * scaffolds) after the string world's deletion: families and variants
 * come frozen (the minimal vocabulary tombstone), cssVars live from the
 * project theme. Primitives and surfaces are silent — no live engine
 * computes declarations for strings anymore, and the checks abstain
 * where they have nothing to read.
 */
import type { EngineAnswers } from "./engine-types.ts";
import { FROZEN_FAMILIES, FROZEN_VARIANTS } from "./frozen-vocabulary.ts";
import {
  baseDocument,
  cssVarName,
  designLanguages,
  indexTree,
  parseTokens,
} from "@spinjs/theme";
import type { ThemeDocument } from "@spinjs/theme";

/** Every `--*` name a set of documents declares, unparseable documents skipped. */
function themeVars(documents: readonly ThemeDocument[]): ReadonlySet<string> {
  const vars = new Set<string>();
  for (const document of documents) {
    const parsed = parseTokens(document);
    if (!parsed.ok) continue;
    for (const leaf of Object.values(indexTree(parsed.tree).leaves)) {
      vars.add(cssVarName(leaf.path));
    }
  }
  return vars;
}

/** Everything the checks ask the engines, answered. Second engine, same shape. */
export function recipeAnswers(documents: readonly ThemeDocument[]): EngineAnswers {
  return {
    families: FROZEN_FAMILIES.map((family) => ({
      id: family.id,
      ...(family.tier === undefined ? {} : { tier: family.tier }),
      utilities: [...family.utilities],
    })),
    primitives: { scopes: [], variants: new Set(FROZEN_VARIANTS) },
    surfaces: {
      element: () => new Map(),
      utility: () => new Map(),
      variants: () => [],
      worn: () => new Map(),
    },
    cssVars: themeVars(documents),
    optionalCssVars: themeVars([baseDocument, ...Object.values(designLanguages)]),
  };
}
