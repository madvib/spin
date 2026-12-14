/**
 * Invariant: no live engine computes declarations for literal class
 * strings, so recipe answers are empty except for theme-derived cssVars.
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
  if (!Array.isArray(documents)) return vars;
  for (const document of documents) {
    if (document === null || document === undefined) continue;
    const parsed = parseTokens(document);
    if (!parsed.ok) continue;
    for (const leaf of Object.values(indexTree(parsed.tree).leaves)) {
      vars.add(cssVarName(leaf.path));
    }
  }
  return vars;
}

/** The shipped themes' vars, parsed once; each answer gets its own copy. */
let optionalCache: ReadonlySet<string> | undefined;
function optionalThemeVars(): ReadonlySet<string> {
  optionalCache ??= themeVars([baseDocument, ...Object.values(designLanguages)]);
  return new Set(optionalCache);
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
    optionalCssVars: optionalThemeVars(),
  };
}
