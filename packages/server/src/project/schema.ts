/** The project's shapes, stated once: the valibot schema IS the domain; TS types derive via `v.InferOutput`. */

import * as v from "valibot";

/** The project root a named operation acts in. */
const rootField = v.string();
/** Themes directory; call sites default it to the project dir. */
const themesDirField = v.optional(v.string());
/** Package-mode import prefix; absent keeps co-located specifiers. */
const specifierPrefixField = v.optional(v.string());

/** A theme on disk, named by its file stem. */
export const ThemeNameSchema = v.pipe(
  v.string(),
  v.regex(/^[a-z0-9][a-z0-9-]*$/i),
  v.description("A theme file stem, e.g. `default`."),
);

/** A theme the project holds. The text is what an author edits. */
export const ProjectThemeSchema = v.object({
  /** File stem, and the name written back to disk. */
  name: ThemeNameSchema,
  /** The raw JSON text, which is what an author edits. */
  text: v.string(),
  /**
   * Path within the project, shown so the author knows what they edit.
   *
   * `null` for a theme the project has not forked: it is served from the
   * brand or from a verbatim `themes:` map, and a save writes
   * `spin/<name>.json` to fork it.
   */
  file: v.nullable(v.string()),
  /** Where the theme is served from: a local file, the brand, or a verbatim map. */
  origin: v.picklist(["local", "brand", "verbatim"]),
});

export type ProjectTheme = v.InferOutput<typeof ProjectThemeSchema>;

/** A facet the project holds: a palette or spacing file composing over a base. */
export const ProjectFacetSchema = v.object({
  /** File stem before the kind suffix: `<name>.palette.json` serves `name`. */
  name: v.string(),
  /** Which tokens the facet carries. */
  kind: v.picklist(["palette", "spacing"]),
});

export type ProjectFacet = v.InferOutput<typeof ProjectFacetSchema>;

/** Project integration policy resolved from `spin.ts`. */
export const ProjectPolicySchema = v.object({
  brand: v.optional(v.string()),
  utilities: v.optional(v.union([v.literal("*"), v.array(v.string())])),
  strictness: v.optional(v.picklist(["strict", "balanced", "lenient"])),
  include: v.optional(v.array(v.string())),
  prefix: v.optional(v.string()),
});

export type ProjectPolicy = v.InferOutput<typeof ProjectPolicySchema>;

/** Design system metadata referenced by a project. */
export const ProjectDesignSystemSchema = v.object({
  name: v.string(),
  root: v.nullable(v.string()),
  external: v.boolean(),
});

export type ProjectDesignSystem = v.InferOutput<typeof ProjectDesignSystemSchema>;

/** Whether this root authors a design system or consumes one via `spin.ts`. */
export const ProjectTopologySchema = v.object({
  role: v.picklist(["design-system", "consumer"]),
  writable: v.boolean(),
  integrationFile: v.nullable(v.string()),
  designSystem: v.optional(ProjectDesignSystemSchema),
  policy: ProjectPolicySchema,
});

export type ProjectTopology = v.InferOutput<typeof ProjectTopologySchema>;

/** What a project root looks like. */
export const ProjectReportSchema = v.object({
  root: rootField,
  /** Whether `spin/` or `spin.ts` is present — the mark of a spin project. */
  spin: v.boolean(),
  /** Whether a bundler config is present, where the plugin gets wired. */
  uno: v.boolean(),
  /** Whether the bundler config names the spin plugin. */
  wired: v.boolean(),
  /** Local brand names in `spin/`, if any. */
  themes: v.array(v.string()),
  /** Resolved design-system vs. consumer-app topology and `spin.ts` policy. */
  topology: v.optional(ProjectTopologySchema),
});

export type ProjectReport = v.InferOutput<typeof ProjectReportSchema>;

/** A brand's name: the `spin/<brand>/` directory it lives in. */
export const BrandNameSchema = ThemeNameSchema;

/** What a rename names: the brand, and the name it takes. */
export const BrandRenameSchema = v.object({
  root: rootField,
  brand: BrandNameSchema,
  to: BrandNameSchema,
  themesDir: themesDirField,
});

export type BrandRename = v.InferOutput<typeof BrandRenameSchema>;

/** What an operation that writes answers with. */
export const WriteResultSchema = v.object({
  /** The refusal, or null when the write landed. */
  error: v.nullable(v.string()),
  /** Manual steps the caller must take, e.g. an unknown build host. */
  manual: v.optional(v.array(v.string())),
});

export type WriteResult = v.InferOutput<typeof WriteResultSchema>;

/** One brand procedure's answer: the written layer, or why it refused. */
export const BrandWriteResultSchema = v.object({
  ...WriteResultSchema.entries,
  /** The layer text written, present only when the write landed. */
  tokensJson: v.optional(v.string()),
});

export type BrandWriteResult = v.InferOutput<typeof BrandWriteResultSchema>;

/** A brand's judgment: one problem in one layer, located by layer. */
export const BrandIssueSchema = v.object({
  layer: v.string(),
  path: v.string(),
  message: v.string(),
});

export type BrandIssue = v.InferOutput<typeof BrandIssueSchema>;

/** The brand a `get` answers with: its definition, its layers, its judgment. */
export const BrandReportSchema = v.object({
  /** The brand's name. */
  name: v.string(),
  /** The brand's definition: name, description, icon preference. */
  definition: v.record(v.string(), v.unknown()),
  /** The brand's layers by file: what the brand owns, sparse. */
  layers: v.record(v.string(), v.unknown()),
  /** The composed document the build serves, with `$extends` naming the parent. */
  composed: v.optional(v.unknown()),
  /** Whether the composition holds. */
  valid: v.boolean(),
  /** Every problem, located by layer — empty when the composition holds. */
  issues: v.array(BrandIssueSchema),
});

export type BrandReport = v.InferOutput<typeof BrandReportSchema>;

/** What `create` writes: the brand's home on disk. */
export const BrandCreateOptionsSchema = v.object({
  root: rootField,
  /** The brand's name: the `spin/<brand>/` directory it lives in. */
  name: BrandNameSchema,
  /** Plain text on the brand definition file. Brand metadata, nothing more. */
  description: v.optional(v.string()),
  specifierPrefix: specifierPrefixField,
  themesDir: themesDirField,
});

export type BrandCreateOptions = v.InferOutput<typeof BrandCreateOptionsSchema>;

/** What `setPalette` seeds from: one primary, and the ramp behind it. */
export const BrandPaletteSeedSchema = v.object({
  root: rootField,
  /** The brand to seed. */
  brand: BrandNameSchema,
  /** The brand's mark: primary actions, links, focus rings. */
  primary: v.string(),
  /** The neutral ramp's own seed: paper and charcoal when the primary is loud. */
  neutral: v.optional(v.string()),
  themesDir: themesDirField,
});

export type BrandPaletteSeed = v.InferOutput<typeof BrandPaletteSeedSchema>;

/** What `setType` states: faces, and the icon stroke beside them. */
export const BrandTypeChoiceSchema = v.object({
  root: rootField,
  /** The brand to set type on. */
  brand: BrandNameSchema,
  /** The display face. */
  display: v.optional(v.string()),
  /** The body face. */
  body: v.optional(v.string()),
  /** The mono face: code, identifiers, tabular figures. */
  mono: v.optional(v.string()),
  /** A named design language whose pairing to wear outright. */
  suggestion: v.optional(v.string()),
  /** The icon collection, kept as metadata: Lucide, Phosphor, or the author's own. */
  icons: v.optional(v.string()),
  /** The icon stroke: outline or filled. Type-adjacent, so asked together. */
  stroke: v.optional(v.string()),
  themesDir: themesDirField,
});

export type BrandTypeChoice = v.InferOutput<typeof BrandTypeChoiceSchema>;

/** The linter a fresh project lints with. */
export const LinterKindSchema = v.picklist(["oxlint", "eslint", "none"]);

export type LinterKind = v.InferOutput<typeof LinterKindSchema>;

/** The bundler a fresh project builds with. */
export const BundlerKindSchema = v.picklist([
  "vite",
  "rspack",
  "webpack",
  "rollup",
  "rolldown",
  "esbuild",
  "bun",
]);

export type BundlerKind = v.InferOutput<typeof BundlerKindSchema>;

/** What `init` writes. */
export const InitProjectOptionsSchema = v.object({
  root: rootField,
  /** The theme name to seed. */
  name: ThemeNameSchema,
  language: v.pipe(
    v.string(),
    v.description("The design language to seed the theme from."),
  ),
  /** The bundler to scaffold a config for. */
  bundler: v.optional(BundlerKindSchema),
  /** Shipped primitives to seed as re-exports. Absent seeds all; empty seeds none. */
  primitives: v.optional(v.array(v.string())),
  themesDir: themesDirField,
  /** The components directory. Defaults to `"spin/components"`. */
  componentsDir: v.optional(v.string()),
  /** The custom-element prefix. Defaults to the sanitized package name. */
  prefix: v.optional(v.string()),
  specifierPrefix: specifierPrefixField,
  /** Vendor the theme into the project rather than extending it. */
  vendor: v.optional(v.boolean()),
  /** The linter to scaffold a config for. Defaults to detected, else `"none"`. */
  linter: v.optional(LinterKindSchema),
  /** Write the project agent skill under `skillDir` (defaults to `.agents/skills`). */
  skill: v.optional(v.boolean()),
  /** Target directory (relative to root) for project agent skills. */
  skillDir: v.optional(v.string()),
  /** Generate the `<brand>-brand` skill alongside the general `spin` skill. */
  brandSkill: v.optional(v.boolean()),
  from: v.optional(
    v.pipe(
      v.string(),
      v.description("Seed from an existing brand directory instead of a design language."),
    ),
  ),
});

export type InitProjectOptions = v.InferOutput<typeof InitProjectOptionsSchema>;

/** Where a saved icon came from. Recordable, not required. */
export const IconAttributionSchema = v.object({
  /** The collection the glyph came from, e.g. `lucide`. */
  collection: v.nullable(v.string()),
  /** Who made it. */
  author: v.nullable(v.string()),
  /** The licence it is under, e.g. `ISC`. */
  license: v.nullable(v.string()),
});

export type IconAttribution = v.InferOutput<typeof IconAttributionSchema>;

/** What a save carries: the markup, and where it came from. The name rides the call, not the document. */
export const SavedIconSchema = v.object({
  /** The markup that draws it. */
  markup: v.string(),
  /** Where it came from, when that is known. */
  attribution: IconAttributionSchema,
});

export type SavedIcon = v.InferOutput<typeof SavedIconSchema>;

/** A saved icon the project holds, as operations answer. */
export const ProjectIconSchema = v.object({
  ...SavedIconSchema.entries,
  /** File stem, and the name written back to disk. */
  name: v.string(),
});

export type ProjectIcon = v.InferOutput<typeof ProjectIconSchema>;

/** Theme documents by name, as the overlay holds them. */
export const ThemeDocumentsSchema = v.record(v.string(), v.unknown());

export type ThemeDocuments = v.InferOutput<typeof ThemeDocumentsSchema>;

/** Whether the overlay is the live source rather than disk. */
export const OpenStateSchema = v.object({
  open: v.boolean(),
});

export type OpenState = v.InferOutput<typeof OpenStateSchema>;

/** What the overlay holds now: the live source, its themes, and what differs from disk. */
export const OverlayStateSchema = v.object({
  /** True when the overlay is the live source rather than disk. */
  open: v.boolean(),
  /** The overlaid documents by name. */
  themes: ThemeDocumentsSchema,
  /** The overlaid names whose documents differ from disk. */
  dirty: v.array(v.string()),
});

export type OverlayState = v.InferOutput<typeof OverlayStateSchema>;

/* ------------------------------------------------------------ setup flow -- */

export const SetupPackageManagerSchema = v.picklist(["npm", "pnpm", "yarn", "bun"]);

export type SetupPackageManager = v.InferOutput<typeof SetupPackageManagerSchema>;

/** What `inspectSetup` reads without running project code. */
export const SetupInspectInputSchema = v.object({
  root: v.optional(v.string()),
  path: v.optional(v.string()),
  capability: v.optional(v.string()),
});

export type SetupInspectInput = v.InferOutput<typeof SetupInspectInputSchema>;

export const SetupWorkspaceSchema = v.object({
  detected: v.boolean(),
  root: v.nullable(v.string()),
  members: v.array(v.string()),
  membership: v.picklist(["root", "member", "new", "outside"]),
});

export const SetupPackageSchema = v.object({
  manifestPath: v.nullable(v.string()),
  name: v.nullable(v.string()),
  scripts: v.record(v.string(), v.string()),
});

export const SetupSpinSchema = v.object({
  configured: v.boolean(),
  partial: v.boolean(),
  themes: v.array(v.string()),
  integrationFile: v.nullable(v.string()),
  identity: v.nullable(v.string()),
  conflicts: v.array(v.string()),
});

export const SetupManagerEvidenceSchema = v.object({
  detected: v.nullable(SetupPackageManagerSchema),
  lockfiles: v.array(v.string()),
  conflicting: v.array(v.string()),
  suggested: v.union([SetupPackageManagerSchema, v.literal("unknown")]),
  evidence: v.array(v.string()),
});

export const SetupToolEvidenceSchema = v.object({
  declared: v.record(v.string(), v.string()),
  resolved: v.record(v.string(), v.string()),
  missing: v.array(v.string()),
  launcher: v.object({
    local: v.boolean(),
    temporary: v.boolean(),
  }),
});

export const SetupInstallCommandSchema = v.object({
  packageManager: SetupPackageManagerSchema,
  argv: v.array(v.string()),
  display: v.string(),
  cwd: v.string(),
});

export const SetupInstallPackageSchema = v.object({
  name: v.string(),
  range: v.string(),
  reason: v.string(),
  present: v.boolean(),
});

export const SetupInstallEvidenceSchema = v.object({
  needed: v.boolean(),
  packages: v.array(SetupInstallPackageSchema),
  command: v.nullable(SetupInstallCommandSchema),
  lockfileImpact: v.string(),
});

export const SetupBundlerEvidenceSchema = v.object({
  name: v.string(),
  evidence: v.array(v.string()),
  configFiles: v.array(v.string()),
  wired: v.boolean(),
  pluginCall: v.nullable(v.string()),
  active: v.boolean(),
});

export const SetupHostSchema = v.object({
  name: v.nullable(v.string()),
  evidence: v.array(v.string()),
  supported: v.boolean(),
  manual: v.boolean(),
  reason: v.nullable(v.string()),
  choices: v.array(v.string()),
});

export const SetupBrowserEntrySchema = v.object({
  html: v.string(),
  script: v.nullable(v.string()),
  exists: v.boolean(),
});

export const SetupBrowserSchema = v.object({
  entries: v.array(SetupBrowserEntrySchema),
  entry: v.nullable(v.string()),
  multiple: v.boolean(),
  ssr: v.boolean(),
  stylesheetImport: v.nullable(v.object({ file: v.string(), specifier: v.string() })),
  stylesheetImportable: v.boolean(),
  reason: v.nullable(v.string()),
});

export const SetupLinterSchema = v.object({
  available: v.array(v.picklist(["oxlint", "eslint"])),
  installed: v.array(v.picklist(["oxlint", "eslint"])),
  detected: v.nullable(v.picklist(["oxlint", "eslint"])),
  config: v.nullable(
    v.object({
      file: v.string(),
      kind: v.picklist(["oxlint", "eslint"]),
      compatible: v.boolean(),
      problems: v.array(v.string()),
    }),
  ),
  conflicts: v.array(v.string()),
});

export const SkillInstallStateSchema = v.picklist([
  "missing",
  "current",
  "update-available",
  "modified",
  "unrecognized",
  "newer",
]);

export const SkillFileStateSchema = v.picklist([
  "current",
  "outdated",
  "modified",
  "missing",
  "obsolete",
]);

export const SkillStatusEntrySchema = v.object({
  dir: v.string(),
  general: v.boolean(),
  brandSkill: v.nullable(v.string()),
  state: SkillInstallStateSchema,
  source: v.string(),
  installedSource: v.nullable(v.string()),
  installedVersion: v.nullable(v.string()),
  availableVersion: v.string(),
  prefix: v.nullable(v.string()),
  brand: v.nullable(v.string()),
  brandDir: v.nullable(v.string()),
  installedPrefix: v.nullable(v.string()),
  installedBrand: v.nullable(v.string()),
  installedBrandDir: v.nullable(v.string()),
  files: v.array(
    v.object({
      path: v.string(),
      state: SkillFileStateSchema,
    }),
  ),
  nextStep: v.nullable(v.string()),
});

export const SetupSkillsSchema = v.object({
  homes: v.array(SkillStatusEntrySchema),
  suggestedDir: v.string(),
});

export const SetupMcpSchema = v.object({
  file: v.string(),
  present: v.boolean(),
  configured: v.boolean(),
  conflicting: v.boolean(),
  entry: v.optional(v.unknown()),
  problem: v.nullable(v.string()),
});

export const SetupInspectSchema = v.object({
  root: v.string(),
  path: v.string(),
  target: v.string(),
  exists: v.boolean(),
  workspace: SetupWorkspaceSchema,
  package: SetupPackageSchema,
  spin: SetupSpinSchema,
  packageManager: SetupManagerEvidenceSchema,
  tools: SetupToolEvidenceSchema,
  install: SetupInstallEvidenceSchema,
  bundlers: v.array(SetupBundlerEvidenceSchema),
  host: SetupHostSchema,
  browser: SetupBrowserSchema,
  linter: SetupLinterSchema,
  skills: SetupSkillsSchema,
  mcp: SetupMcpSchema,
  frameworks: v.array(v.string()),
  catalog: v.object({
    primitives: v.array(v.string()),
    components: v.array(
      v.object({
        name: v.string(),
        examples: v.array(v.string()),
      }),
    ),
    languages: v.array(v.string()),
  }),
  conflicts: v.array(v.string()),
  warnings: v.array(v.string()),
  openable: v.boolean(),
});

export type SetupInspect = v.InferOutput<typeof SetupInspectSchema>;

export const SetupColorChoicesSchema = v.object({
  primary: v.optional(v.string()),
  neutral: v.optional(v.string()),
});

export const SetupFaceChoiceSchema = v.union([
  v.pipe(v.string(), v.nonEmpty("a face needs a font stack")),
  v.object({
    stack: v.pipe(v.string(), v.nonEmpty("a face needs a font stack")),
    font: v.optional(v.unknown()),
  }),
]);

export type SetupFaceChoice = v.InferOutput<typeof SetupFaceChoiceSchema>;

export const SetupTypeChoicesSchema = v.object({
  display: v.optional(SetupFaceChoiceSchema),
  body: v.optional(SetupFaceChoiceSchema),
  mono: v.optional(SetupFaceChoiceSchema),
  suggestion: v.optional(v.string()),
  icons: v.optional(v.string()),
  stroke: v.optional(v.string()),
});

export const SetupPrimitiveChoicesSchema = v.object({
  names: v.array(v.string()),
  explicit: v.boolean(),
});

export const SetupWiringChoicesSchema = v.object({
  entry: v.optional(v.string()),
  bundler: v.optional(v.string()),
  stylesheet: v.optional(v.picklist(["auto", "manual", "skip"])),
});

export const SetupChoicesSchema = v.object({
  mode: v.picklist(["app", "package"]),
  system: v.string(),
  brand: v.string(),
  description: v.optional(v.string()),
  preset: v.nullable(v.string()),
  color: v.optional(SetupColorChoicesSchema),
  type: v.optional(SetupTypeChoicesSchema),
  primitives: v.optional(SetupPrimitiveChoicesSchema),
  components: v.optional(v.array(v.string())),
  linter: v.optional(v.picklist(["oxlint", "eslint", "none"])),
  skill: v.optional(v.boolean()),
  skillDir: v.optional(v.string()),
  brandSkill: v.optional(v.boolean()),
  mcp: v.optional(v.boolean()),
  wiring: v.optional(SetupWiringChoicesSchema),
  install: v.optional(v.picklist(["auto", "manual"])),
  packageManager: v.optional(v.union([SetupPackageManagerSchema, v.literal("unknown")])),
});

export type SetupChoices = v.InferOutput<typeof SetupChoicesSchema>;

export const SetupPreviewInputSchema = v.object({
  root: v.optional(v.string()),
  path: v.optional(v.string()),
  choices: SetupChoicesSchema,
  capability: v.optional(v.string()),
});

export const SetupDesignIssueSchema = v.object({
  path: v.string(),
  message: v.string(),
});

export const SetupDesignSchema = v.object({
  brand: v.string(),
  system: v.string(),
  name: v.string(),
  text: v.string(),
  layer: v.string(),
  brandJson: v.string(),
  modes: v.array(v.string()),
  primary: v.object({ light: v.string(), dark: v.string() }),
  valid: v.boolean(),
  issues: v.array(SetupDesignIssueSchema),
  css: v.string(),
  error: v.nullable(v.string()),
});

export type SetupDesign = v.InferOutput<typeof SetupDesignSchema>;

export const SetupPlanInputSchema = v.object({
  root: v.optional(v.string()),
  path: v.optional(v.string()),
  choices: SetupChoicesSchema,
  capability: v.optional(v.string()),
});

export const SetupPlannedFileSchema = v.object({
  path: v.string(),
  action: v.picklist(["create", "update", "keep"]),
  original: v.nullable(v.string()),
  text: v.string(),
  diff: v.string(),
  summary: v.string(),
});

export const SetupManualStepSchema = v.object({
  title: v.string(),
  detail: v.string(),
  path: v.optional(v.string()),
  code: v.optional(v.string()),
  required: v.boolean(),
});

export const SetupInstallActionSchema = v.object({
  packageManager: SetupPackageManagerSchema,
  argv: v.array(v.string()),
  display: v.string(),
  cwd: v.string(),
  packages: v.array(SetupInstallPackageSchema),
  lifecycle: v.string(),
  lockfileImpact: v.string(),
});

export const SetupPlanSchema = v.object({
  reviewId: v.string(),
  root: v.string(),
  path: v.string(),
  target: v.string(),
  mode: v.picklist(["app", "package"]),
  design: SetupDesignSchema,
  files: v.array(SetupPlannedFileSchema),
  install: v.nullable(SetupInstallActionSchema),
  manual: v.array(SetupManualStepSchema),
  warnings: v.array(v.string()),
  conflicts: v.array(v.string()),
  canApply: v.boolean(),
  dependencyVersions: v.record(v.string(), v.string()),
  source: v.string(),
});

export type SetupPlan = v.InferOutput<typeof SetupPlanSchema>;

export const SetupApplyInputSchema = v.object({
  reviewId: v.string(),
  capability: v.optional(v.string()),
});

export const SetupApplyOutputSchema = v.object({
  status: v.picklist(["applied", "action_required", "error", "stale"]),
  root: v.string(),
  target: v.string(),
  written: v.array(v.string()),
  installed: v.nullable(
    v.object({
      ok: v.boolean(),
      command: v.array(v.string()),
      output: v.string(),
    }),
  ),
  manual: v.array(SetupManualStepSchema),
  error: v.nullable(v.string()),
  openUrl: v.string(),
});

export type SetupApplyOutput = v.InferOutput<typeof SetupApplyOutputSchema>;

export const SetupOpenInputSchema = v.object({
  root: v.optional(v.string()),
  path: v.optional(v.string()),
  reviewId: v.optional(v.string()),
  capability: v.optional(v.string()),
});

export const SetupOpenOutputSchema = v.object({
  url: v.string(),
  root: v.string(),
});

export const SetupCancelInputSchema = v.object({
  capability: v.optional(v.string()),
});

export const SetupCancelOutputSchema = v.object({
  cancelled: v.boolean(),
});

export type SetupApplyInput = v.InferOutput<typeof SetupApplyInputSchema>;
export type SetupManualStep = v.InferOutput<typeof SetupManualStepSchema>;
export type SetupPlanInput = v.InferOutput<typeof SetupPlanInputSchema>;
export type SetupPlannedFile = v.InferOutput<typeof SetupPlannedFileSchema>;
export type SetupPreviewInput = v.InferOutput<typeof SetupPreviewInputSchema>;
export type SetupInstallAction = v.InferOutput<typeof SetupInstallActionSchema>;
