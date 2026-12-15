/**
 * @spinjs/project — where a project is, what it holds, what it declares.
 * Every operation takes its root per call; nothing here reads a global.
 * Invariant: `./sync.ts` is the browser-safe entry — `node:` imports here
 * must never follow it into the daemon's browser bundle.
 */

export {
  COMPONENTS_DIR,
  CONFIG_FILES,
  DESIGN_SYSTEM_ENTRY_FILES,
  ICONS_DIR,
  INTEGRATION_FILES,
  MANIFEST_GEN_FILENAME,
  PRIMITIVES_DIR,
  STYLES_FILENAME,
  TOKENS_FILENAME,
  UNO_FILENAME,
  initFiles,
  isWired,
  PROJECT_DIR,
  defaultPrefix,
} from "./facts.ts";
export {
  createDesignSystem,
  generateDesignSystemManifest,
  writeDesignSystemManifest,
  writeDesignSystemPackage,
} from "./design-system.ts";
export type {
  DesignSystem,
  DesignSystemCallOptions,
  DesignSystemManifest,
  DesignSystemOptions,
  DesignSystemStrictness,
} from "./design-system.ts";

export {
  copyTheme,
  currentProject,
  detectBundler,
  detectLinter,
  detectProject,
  findExistingConfigFile,
  initProject,
  listThemes,
  projectService,
  prefixOf,
  readConfiguration,
  readTheme,
  removeTheme,
  writeTheme,
} from "./service.ts";

export { resolveProjectDir } from "./resolve-dir.ts";
export {
  brandIconDeclarations,
  brandThemesDir,
  brandTokenModule,
  writeBrandFile,
  writeBrandTypes,
  writeProjectBrandTypes,
} from "./brand-types.ts";
export { loadBrandMap, mergeBrandIconMaps } from "./brand-icons.ts";
export type { BrandIconMap } from "./brand-icons.ts";
export {
  cachedIntegration,
  clearIntegrationCache,
  designSystemPrefixes,
  findIntegrationFile,
  isSpecifierPrefix,
  loadSpinIntegration,
  validateSpinIntegration,
} from "./integration.ts";
export type { LoadedSpinIntegration, SpinIntegration } from "./integration.ts";
export {
  brandIconCollections,
  expandBraces,
  findConfigRoot,
  findProjectRoot,
  findProjectRootIn,
  foreignFiles,
  globToRegExp,
  isSpinScopedPath,
  savedIconGlyphs,
  splitIncludeGlobs,
  themeTextsIn,
  themeTextsInAt,
} from "./sync.ts";
export {
  clearOverlay,
  hasOverlay,
  forgetDiskDocument,
  isStudioActive,
  noteDiskDocument,
  noteDiskDocuments,
  noteStudioHeartbeat,
  onOverlayChange,
  overlayDirty,
  overlayThemes,
  resolveThemes,
  setOverlay,
} from "./session.ts";
export {
  collectComponentDtsEntries,
  type ComponentDtsSourceFile,
  type ProjectComponentEntry,
  prefixForFile,
  projectComponentFiles,
  renderComponentsDts,
  resolveProjectComponentDirs,
  resolveProjectComponents,
  writeComponentDeclarations,
  writeNewProjectComponent,
  writeProjectComponentsDts,
} from "./components.ts";
export type { ResolvedDir } from "./resolve-dir.ts";

export { loadProjectBrand } from "./brand.ts";
export { isProjectSource, projectSourceFiles } from "./sources.ts";
export type { ThemeFacets } from "./brand.ts";

export {
  copyBrandDirectory,
  createBrand,
  getBrand,
  renameBrand,
  setBrandDesignLanguage,
  setBrandPalette,
  setBrandType,
} from "./brand-service.ts";
export type { BrandPaletteSeed as BrandPaletteSeedArgs, BrandTypeChoice as BrandTypeChoiceArgs } from "./brand-service.ts";
export { listIcons, readIcon, removeIcon, writeIcon } from "./icons.ts";
export {
  KNOWN_SKILL_DIRS,
  installProjectSkills,
  projectSkillStatus,
  renderBrandSkill,
} from "./skill.ts";
export {
  copyProjectPrimitive,
  defaultStylesCss,
  listProjectPrimitives,
  parsePrimitiveIndex,
  projectPrimitiveExports,
  readProjectPrimitiveFiles,
  resolveProjectPrimitiveDirs,
  resolveProjectPrimitiveSelection,
  seedPrimitiveReexports,
  shippedExportName,
  shippedPrimitiveNames,
} from "./primitives.ts";
export type {
  ProjectPrimitiveFile,
  ProjectPrimitiveSelection,
  ProjectPrimitiveStatus,
} from "./primitives.ts";
export {
  ISSUES_REL_PATH,
  IssueAnnotationSchema,
  IssueBoundingBoxSchema,
  IssueRecordSchema,
  IssueStatusSchema,
  CreateIssueInputSchema,
  createIssue,
  readIssues,
  removeIssue,
  reopenIssue,
  resolveIssue,
} from "./issues.ts";
export type {
  CreateIssueInput,
  IssueAnnotation,
  IssueRecord,
  IssueStatus,
} from "./issues.ts";

export type { ProjectConfiguration } from "./types.ts";
export type {
  BrandCreateOptions,
  BrandIssue,
  BrandPaletteSeed,
  BrandReport,
  BrandTypeChoice,
  BrandWriteResult,
  BundlerKind,
  IconAttribution,
  LinterKind,
  InitProjectOptions,
  ProjectDesignSystem,
  ProjectFacet,
  ProjectIcon,
  ProjectPolicy,
  ProjectReport,
  ProjectTheme,
  ProjectTopology,
  OpenState,
  OverlayState,
  ThemeDocuments,
  WriteResult,
} from "./schema.ts";
export {
  BrandCreateOptionsSchema,
  BrandIssueSchema,
  BrandNameSchema,
  BrandPaletteSeedSchema,
  BrandRenameSchema,
  BrandReportSchema,
  BrandTypeChoiceSchema,
  BrandWriteResultSchema,
  BundlerKindSchema,
  IconAttributionSchema,
  LinterKindSchema,
  InitProjectOptionsSchema,
  ProjectDesignSystemSchema,
  ProjectFacetSchema,
  ProjectIconSchema,
  ProjectPolicySchema,
  ProjectReportSchema,
  ProjectThemeSchema,
  ProjectTopologySchema,
  OpenStateSchema,
  OverlayStateSchema,
  ThemeDocumentsSchema,
  ThemeNameSchema,
  WriteResultSchema,
} from "./schema.ts";
