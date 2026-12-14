/** Spin diagnostics: source lints and rendered-page checks, delivered as findings. This entry is also the oxlint plugin. */

import { RULES } from "./rules.ts";
export { warmIfLinterHost } from "./generated.ts";

export * from "./core.ts";
export { coreName } from "./semantic.ts";
export {
  classifyStrictToken,
  isProducibleClass,
  type StrictTokenClassification,
  type StrictTokenInput,
} from "./strict-classification.ts";
export {
  type ClassSite,
  type ClassSiteToken,
  classAttributeSitesOf,
  classSiteTokens,
  classSitesOf,
  styleBagSitesOf,
} from "./class-sites.ts";
export { factsFor, projectFacts } from "./project-vocabulary.ts";
export { suggestTypeStyle } from "./type-style.ts";
export {
  deriveVocabulary,
  type OracleInput,
  type OracleVocabulary,
  THEME_STYLE_PROPERTIES,
} from "./vocabulary.ts";
export { findProjectRoot, readProjectThemes, readProjectThemesAt } from "./project.ts";
export { factsForFile, isComponentFile, isFileInScope, rootOf, themesRootOf } from "./provider.ts";
export { decisionOf, type Tier, TIER_BY_GROUP, tierInPlace, tiersForFamilies } from "./tiers.ts";
export {
  checkUtilitiesZone,
  type FileZone,
  projectStrictness,
  projectUtilitiesMode,
  projectUtilitiesPolicy,
  resolveFileZone,
  type UtilitiesMode,
  type UtilitiesPolicy,
  zoneDenies,
  zoneKindOf,
  zoneVocabularyFromFacts,
  type ZoneKind,
  type ZoneVocabulary,
} from "./zone.ts";
export {
  type Decision,
  isSpacing,
  isTypography,
  sameValue,
  TYPOGRAPHY,
} from "./properties.ts";
export { type Ancestor, type Surfaces } from "./surface.ts";
export { fallbackAnswers, type EngineAnswers, type SurfacesOptions, type UtilityFamily } from "./engine-types.ts";
export { recipeAnswers } from "./recipe-answers.ts";
export {
  type GateContext,
  type GateFix,
  type GateMeta,
  type GateNode,
  type GateRule,
  type GateSchema,
  renderMessage,
  RULE_NAMES,
  type RuleName,
  RULES,
  RULE_ROLES,
} from "./rules.ts";
export {
  applyFixes,
  type Diagnostic,
  lintMarkup,
  lintTree,
  parseFile,
  type RuleRun,
} from "./engine.ts";
export {
  check,
  DISK,
  filesUnder,
  lint,
  lintFiles,
  type LintOptions,
  type LintReport,
  type LintView,
  type StagedDocument,
} from "./service.ts";
export {
  applyFix,
  type FindingsReport,
  type FixIdentity,
  type FixOutcome,
  lintSource,
  type ProjectFinding,
  type RuleGroup,
  sourceFiles,
} from "./source.ts";
export {
  type CheckConfig,
  type CheckName,
  type CheckRoute,
  type FrameState,
  type GeometryClaim,
  type PageAdapter,
  type RenderedFinding,
  type RenderedHarness,
  type RenderedRun,
  type SubjectState,
} from "./check.ts";
export {
  analyzeContract,
  CONTRACT_DEFINITION,
  type ContractGap,
  type ContractInsertion,
  contractInsertions,
  contractJson,
  type ContractReport,
  formatContractMigrate,
  formatContractText,
} from "./contract-parity.ts";

/** The plugin, as oxlint's JavaScript plugin API reads it. */
export default {
  meta: { name: "spin" },
  rules: RULES,
};
