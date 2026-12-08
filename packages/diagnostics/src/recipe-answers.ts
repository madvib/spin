/**
 * What the style engines answer, joined.
 *
 * The lint judges two worlds during the migration: the string classes the
 * sources still carry (docs, studio, compounds) and the theme facts every
 * check needs regardless of spelling. The strings are the preset's truth
 * until step 18 deletes the preset track — the catalog has no strings to
 * contribute, and inventing any would be a lie the closed vocabulary would
 * enforce. The theme facts are recipe-owned now: the var sets come from the
 * theme documents directly, through `@spinjs/theme`, instead of the
 * preset's theme reader.
 *
 * At step 18 the preset half deletes: families become the catalog families
 * (which carry no strings, because none exist), primitives and surfaces go
 * silent, and the checks abstain over a codeless-of-classes tree. The var
 * sets stay exactly as they are here.
 */

import { engineAnswers } from "@spinjs/preset";
import type { EngineAnswers } from "@spinjs/preset";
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
  const preset = engineAnswers(documents);
  return {
    families: preset.families,
    primitives: preset.primitives,
    surfaces: preset.surfaces,
    cssVars: themeVars(documents),
    optionalCssVars: themeVars([baseDocument, ...Object.values(designLanguages)]),
  };
}
