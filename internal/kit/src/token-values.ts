import {
  accessorMap,
  demoSpacings,
  designLanguages,
  isDesignLanguage,
  languagePalettes,
  mergeThemeDocuments,
  parseTokens,
  resolveTheme,
} from "@spinjs/theme";

interface TokenLookup {
  readonly values: Readonly<Record<string, unknown>>;
  readonly accessors: ReadonlyMap<string, string>;
}

let current: { theme: string; mode: string; palette: string; spacing: string; lookup: TokenLookup } | undefined;

export function tokenLookup(
  themeName: string,
  modeName: string,
  paletteName = "",
  spacingName = "",
): TokenLookup {
  const theme = isDesignLanguage(themeName) ? themeName : "minimal";
  if (current?.theme === theme && current.mode === modeName &&
      current.palette === paletteName && current.spacing === spacingName) return current.lookup;

  let document = designLanguages[theme];
  const palette = languagePalettes[theme].find(({ id }) => id === paletteName);
  if (palette) document = mergeThemeDocuments(document, palette.document);
  const spacing = demoSpacings[spacingName];
  if (spacing) document = mergeThemeDocuments(document, spacing);

  const parsed = parseTokens(document);
  if (!parsed.ok) throw new Error(parsed.error);
  const lookup = {
    values: resolveTheme(document, modeName).values,
    accessors: accessorMap(parsed.tree),
  };
  current = { theme, mode: modeName, palette: paletteName, spacing: spacingName, lookup };
  return lookup;
}
