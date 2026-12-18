/** @spinjs/theme — DTCG JSON in, token trees out. */

// Types — the closed vocabulary and the shapes every stage speaks.
export type {
  CssOptions,
  ParseResult,
  ResolvedTokenTree,
  ThemeDocument,
  TokenGroup,
  TokenLeaf,
  TokenNode,
  TokenTree,
  TokenType,
  ValidateOptions,
  ValidationIssue,
  ValidationReport,
} from "./pipeline/types.ts";
export { TOKEN_TYPES } from "./pipeline/types.ts";

// Stage 1: parse.
export { isTokenType, parseDocument, parseTokens } from "./pipeline/parse.ts";
export type { DocumentResult } from "./pipeline/parse.ts";

// Stage 2: resolve.
export {
  aliasTarget,
  cssVarName,
  detectCycles,
  indexTree,
  isAliasValue,
  lookupNode,
  resolveAliases,
  type TokenIndex,
} from "./pipeline/resolve.ts";

// Stage 3: validate.
export {
  everyTokenTypeIsDecided,
  validateTokens,
} from "./pipeline/validate.ts";
export { validatePaletteFacet, validateSpacingFacet, validateTheme } from "./contract/validate-theme.ts";
export type {
  ThemeReport,
  ValidateThemeOptions,
} from "./contract/validate-theme.ts";
export { compose } from "./compose.ts";
export { expandExtends, mergeThemeDocuments } from "./extends.ts";
export type { Composition, CompositionIssue } from "./compose.ts";
export { GATES, themeGate, themeGates } from "./contract/battery.ts";
export type {
  BatteryOptions,
  BatteryReport,
  GateName,
  GateResult,
} from "./contract/battery.ts";
export {
  BASE_ROLES,
  inkTokens,
  legibilityFloors,
  requiredPaths,
  themeSchema,
} from "./contract/roles.ts";
export { contractGroups, themeGroups, themeGroupZones, type TokenZone } from "./contract/groups.ts";
export { ELEMENT_ROLES, elementPaths } from "./contract/elements.ts";
export type { ElementDeclaration } from "./contract/elements.ts";
export { ownedStyleFields, ownedStyleNames } from "./contract/typography.ts";
export type { NamedStyleField } from "./contract/typography.ts";
export { spinThemeJsonSchema, validateLegibility } from "./contract/schema.ts";
export { spinBrandJsonSchema } from "./contract/brand-schema.ts";
export { judgeComposedTree } from "./contract/composed.ts";
export {
  LOOP_DURATION,
  LOOP_FALLBACK,
  LOOP_STEP,
  STROBE_FLOOR_MS,
} from "./contract/motion.ts";
export type { LegibilityFloor, RoleDeclaration } from "./contract/roles.ts";

// Authoring: changing themes.
export {
  removeToken,
  renameToken,
  setToken,
  treeToJson,
} from "./authoring/mutate.ts";
export type { MutationError, MutationResult } from "./authoring/mutate.ts";
export { MUTATION_ERROR_CODES } from "./contract/errors.ts";
export type { MutationErrorCode } from "./contract/errors.ts";

// Stage 4: generate.
export {
  accessorMap,
  generateCss,
  generateThemeCss,
  generateTokens,
  generateTypes,
  stripTokenTypes,
} from "./pipeline/generate.ts";

export type {
  Theme,
  ThemeBorder,
  ThemeCssVar,
  ThemeTokenPath,
  ThemeTokens,
  ThemeType,
} from "./theme-types.d.ts";

// The typed token accessor: every token by its nested path, leaves as refs.
export { tokens } from "./tokens.ts";
export type { TokenRef, Tokens } from "./tokens.ts";
export { MINIMAL_ICONS, PH_ICONS, TABLER_ICONS } from "./icon-maps.ts";

// The uno theme: names derived from paths, values as references.
export { resolveTheme, type ResolvedTheme } from "./resolve-theme.ts";

// Procedures: the typed interface, owned by the module that implements it.
export { themeContract } from "./contract/contract.ts";
export { themeRouter } from "./contract/procedures.ts";

// Colour reading and contrast — what validation depends on.
export {
  contrastRatio,
  CSS_WIDE_COLORS,
  formatHex,
  isColor,
  parseColor,
  relativeLuminance,
  type Rgb,
  toHex,
} from "./pipeline/color.ts";

// Colour authoring — the toolbox for composing new colours.
export { generateScale, invertColor, mixColors } from "./authoring/color.ts";

export {
  brandParentDocument,
  brandParentNames,
  seedPalette,
  sparseLayer,
  suggestionFaces,
  typeSuggestions,
} from "./brand/index.ts";
export type { PaletteSeed, SeededPalette, TypeSuggestion } from "./brand/index.ts";

export {
  MODES,
  supportsDark,
  themeModes,
  treeInMode,
  valuesInMode,
} from "./modes.ts";
export type { Mode } from "./modes.ts";

export {
  baseDocument,
  designLanguageGroups,
  type DesignLanguageName,
  designLanguages,
  editorialLanguage,
  glassmorphicLanguage,
  isDesignLanguage,
  materialLanguage,
  minimalLanguage,
  neobrutalistLanguage,
  neumorphicLanguage,
} from "./languages/index.ts";
export {
  auroraPalette,
  bauhausPalette,
  botanicalPalette,
  catppuccinPalette,
  ceramicPalette,
  compactSpacing,
  demoPalettes,
  demoSpacings,
  eucalyptusPalette,
  graphitePalette,
  languageDefaultPaletteLabels,
  type LanguagePaletteOption,
  languagePalettes,
  nordicPalette,
  ochrePalette,
  risographPalette,
  rosewaterPalette,
  spaciousSpacing,
  terracottaPalette,
} from "./facets/index.ts";
