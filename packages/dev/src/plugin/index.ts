/** The composed bundler plugin plus the `@spinjs/build` stages it re-exports. */
export {
  SPIN_COMPONENTS_ID,
  type SpinComponentsOptions,
  spinComponentsStage,
  tagForProjectFile,
} from "@spinjs/build";
export {
  candidatesInFile,
  checkStrictClasses,
  type DeadClass,
  deadClasses,
  formatStrictClassesError,
  nearestSuggestion,
  suggestFor,
  type StrictClassesInput,
} from "@spinjs/build";
export {
  type ContentMap,
  type ContentOptions,
  expandBraces,
  globFiles,
  isIncluded,
  joinContent,
  scanContent,
} from "@spinjs/build";
export { spin } from "./plugin.ts";
export {
  compileRecipesSheet,
  type RecipesSheetInput,
  type RecipesSheetOut,
} from "./recipes-sheet.ts";
export { MINIMAL_ICONS, PH_ICONS, TABLER_ICONS } from "./icon-maps.ts";
export { parseLibraryMapping } from "./brand-icons.ts";
export type { DevServer } from "./stylesheet-stage.ts";
export type { SpinPluginOptions } from "./project-sources.ts";
