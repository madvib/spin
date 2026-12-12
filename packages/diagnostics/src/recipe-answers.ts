/**
 * What the style engines answer, joined.
 *
 * No live engine computes declarations for literal class strings: the
 * compiler emits only typed calls, so a string class in authored source
 * generates no CSS and the vocabulary answers empty — every literal
 * utility is dead on arrival, judged by closed-vocabulary and the build
 * gate alike. cssVars live from the project theme.
 */
import type { EngineAnswers } from "./engine-types.ts";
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
    families: [],
    primitives: { scopes: [], variants: new Set() },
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
