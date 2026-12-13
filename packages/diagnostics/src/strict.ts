/**
 * The strict-classification surface the build consumes, behind its own
 * subpath so sandbox hosts (vent) bundle vocabulary logic without the
 * diagnostics barrel (which pulls the oxc-backed lint engine).
 */
export { fallbackAnswers } from "./engine-types.ts";
export { recipeAnswers } from "./recipe-answers.ts";
export { coreName } from "./semantic.ts";
export { classifyStrictToken } from "./strict-classification.ts";
export { deriveVocabulary } from "./vocabulary.ts";
export { projectUtilitiesPolicy, resolveFileZone, type ZoneVocabulary } from "./zone.ts";
export { tiersForFamilies } from "./tiers.ts";
export { suggestTypeStyle } from "./type-style.ts";
