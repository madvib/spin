/**
 * The strict-classification surface the build consumes, behind its own
 * subpath so sandbox hosts (vent) bundle vocabulary logic without the
 * diagnostics barrel (which pulls the oxc-backed lint engine).
 */
export { coreName } from "./semantic.ts";
export { classifyStrictToken } from "./strict-classification.ts";
export { deriveVocabulary } from "./vocabulary.ts";
export { projectUtilitiesPolicy, resolveFileZone, type FileZone, type UtilitiesPolicy } from "./zone.ts";
export { suggestTypeStyle } from "./type-style.ts";
