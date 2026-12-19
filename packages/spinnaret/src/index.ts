// The primitive compiler's public surface: the runtime plus the static
// pipeline (usage, project) the plugin drives.
export * from "./runtime.ts";
export {
  callSites,
  dynamicCalls,
  fileLocals,
  fileScope,
  readValue,
  primitiveBindings,
} from "./usage.ts";
export type { CallResolution, CallSite, CallValue, FileLocals, MixValue, Oxc, ParsedSource, ScannedFile, Scope } from "./usage.ts";
export { parseSource, setParseSync, type ParseSyncImpl } from "./usage.ts";
export { LAYER_ORDER, compileProject, createProjectCache, parseDefinitions, toStyleValue } from "./project.ts";
export type { ParsedDef } from "./project.ts";
export { loadTheme } from "./theme.ts";
export type { LoadedTheme } from "./theme.ts";
export type { CachedScan, ProjectCache, ProjectOptions, ProjectOut, TokenRead } from "./project.ts";
export { AUTHOR_ANIMATIONS, KEYFRAMES_CSS, KEYFRAME_NAMES } from "./keyframes.ts";
export { describeRecipeCatalog, tierOfProp, PROP_TIERS, FAMILIES, THEME_STYLE_PROPERTIES, variantSelections } from "./catalog.ts";
export { cssPropertyName } from "./compiler.ts";
export type {
  PropTier,
  RecipeCatalog,
  RecipeComponentToken,
  RecipeFamily,
  RecipePatternSummary,
  RecipePrimitiveSummary,
} from "./catalog.ts";
export {
  RECIPE_CALL_CONTROLS,
  RECIPE_SECTIONS,
  claimedFamilies,
  propsFor,
  sectionForFamily,
} from "./organization.ts";
export type { RecipeCallControl, RecipeSection } from "./organization.ts";
export { CSS_PROPS } from "./schema.ts";
export type { Primitive } from "./schema.ts";
export type { SlotPrimitiveDef } from "./slots.ts";
export { closest } from "./diagnostics.ts";
export {
  scanUiCalls,
  tierOfUiProp,
  typedZoneViolations,
  typedZoneViolationsForCalls,
  utilitiesPolicyAllows,
  type TypedUtilitiesPolicy,
  type TypedZoneScanOptions,
  type TypedZoneViolation,
} from "./zone.ts";
