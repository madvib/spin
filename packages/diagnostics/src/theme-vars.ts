/** Active-theme CSS variables, for editor hover and completion. */
import {
  baseDocument,
  cssVarName,
  designLanguages,
  indexTree,
  parseTokens,
} from "@spinjs/theme";
import type { ThemeDocument } from "@spinjs/theme";

export interface ThemeVariables {
  /** `--`-prefixed custom properties declared by the project's active themes. */
  readonly cssVars: ReadonlySet<string>;
  /** `--`-prefixed custom properties declared by shipped Spin themes/schema. */
  readonly optionalCssVars: ReadonlySet<string>;
}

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

/** The active theme's variables plus the shipped optional set. */
export function themeVariables(documents: readonly ThemeDocument[]): ThemeVariables {
  return {
    cssVars: themeVars(documents),
    optionalCssVars: optionalThemeVars(),
  };
}

export const NO_THEME_VARIABLES: ThemeVariables = {
  cssVars: new Set(),
  optionalCssVars: new Set(),
};
