/**
 * The project contract: wire shapes, routes, and summaries only.
 */

import { oc } from "@orpc/contract";
import * as v from "valibot";
import {
  BrandCreateOptionsSchema,
  BrandNameSchema,
  BrandPaletteSeedSchema,
  BrandRenameSchema,
  BrandReportSchema,
  BrandTypeChoiceSchema,
  BrandWriteResultSchema,
  InitProjectOptionsSchema,
  ProjectFacetSchema,
  ProjectReportSchema,
  ProjectThemeSchema,
  WriteResultSchema,
  SetupApplyInputSchema,
  SetupApplyOutputSchema,
  SetupCancelInputSchema,
  SetupCancelOutputSchema,
  SetupInspectInputSchema,
  SetupInspectSchema,
  SetupOpenInputSchema,
  SetupOpenOutputSchema,
  SetupPlanInputSchema,
  SetupPlanSchema,
  SetupPreviewInputSchema,
  SetupDesignSchema,
  SkillStatusEntrySchema,
  ThemeNameSchema,
} from "../project/index.ts";

/** Absent-or-string field: a root or themes directory a call may omit. */
const OptionalString = v.optional(v.string());

/** A mutation's answer: the write landed, or why it did not. */
const ErrorResult = v.object({ error: v.nullable(v.string()) });

/** A project a call is about; absent means the daemon's own root. */
const ProjectInput = v.object({
  root: v.pipe(
    OptionalString,
    v.description("Defaults to the daemon's own project root."),
  ),
});

export const listThemes = oc
  .input(ProjectInput)
  .output(v.array(ProjectThemeSchema))
  .route({
    method: "GET",
    path: "/project/themes/list",
    summary:
      "List the project's themes: what the build serves, local files beside the unforked brand",
  });

export const readTheme = oc
  .input(v.object({ name: ThemeNameSchema, root: OptionalString }))
  .output(v.object({ text: v.nullable(v.string()) }))
  .route({
    method: "GET",
    path: "/project/themes/read",
    summary: "Read one theme by name, disk first, then the brand layer",
  });

export const writeTheme = oc
  .input(
    v.object({
      name: ThemeNameSchema,
      text: v.string(),
      root: OptionalString,
    }),
  )
  .output(ErrorResult)
  .route({
    method: "POST",
    path: "/project/themes/write",
    summary: "Write one theme file by name",
  });

export const removeTheme = oc
  .input(v.object({ name: ThemeNameSchema, root: OptionalString }))
  .output(ErrorResult)
  .route({
    method: "POST",
    path: "/project/themes/remove",
    summary: "Remove one theme file by name",
  });

export const copyTheme = oc
  .input(
    v.object({ from: ThemeNameSchema, to: ThemeNameSchema, root: OptionalString }),
  )
  .output(ErrorResult)
  .route({
    method: "POST",
    path: "/project/themes/copy",
    summary: "Copy one theme file to a new name",
  });

export const listFacets = oc
  .input(ProjectInput)
  .output(v.array(ProjectFacetSchema))
  .route({
    method: "GET",
    path: "/project/themes/facets",
    summary: "List the project's facets: palette and spacing files by name and kind",
  });

export const createFacet = oc
  .input(
    v.object({
      name: v.string(),
      base: ThemeNameSchema,
      kind: v.picklist(["palette", "spacing"]),
      tokens: v.record(v.string(), v.unknown()),
      root: OptionalString,
    }),
  )
  .output(ErrorResult)
  .route({
    method: "POST",
    path: "/project/themes/createFacet",
    summary: "Write one facet file, shape-checked before write",
  });

/** Whether a root is a spin project. */
export const detectProject = oc
  .input(v.object({ root: v.string() }))
  .output(ProjectReportSchema)
  .route({
    method: "POST",
    path: "/project/detect",
    summary: "Report whether a root is a spin project",
  });

/** The daemon's own project, reported when a call names none. */
export const currentProject = oc
  .input(v.object({}))
  .output(ProjectReportSchema)
  .route({
    method: "POST",
    path: "/project/current",
    summary: "Report the daemon's own project",
  });

export const seedPrimitives = oc
  .input(
    v.object({
      root: v.string(),
      /** Shipped primitive names to adopt as re-exports. */
      names: v.array(v.string()),
      themesDir: OptionalString,
    }),
  )
  .output(ErrorResult)
  .route({
    method: "POST",
    path: "/project/seed-primitives",
    summary: "Seed the primitives index re-exporting shipped defaults",
  });

export const initProject = oc
  .input(InitProjectOptionsSchema)
  .output(WriteResultSchema)
  .route({
    method: "POST",
    path: "/project/init",
    summary: "Create the spin directory, a theme, and a build config",
  });

export const createBrand = oc
  .input(BrandCreateOptionsSchema)
  .output(BrandWriteResultSchema)
  .route({
    method: "POST",
    path: "/project/brand/create",
    summary: "Create a brand: its directory and its definition",
  });

export const setBrandDesignLanguage = oc
  .input(
    v.object({
      root: v.string(),
      brand: BrandNameSchema,
      language: v.string(),
      themesDir: OptionalString,
    }),
  )
  .output(BrandWriteResultSchema)
  .route({
    method: "POST",
    path: "/project/brand/setDesignLanguage",
    summary: "Name the brand's design language: writes $extends, nothing else",
  });

export const setBrandPalette = oc
  .input(BrandPaletteSeedSchema)
  .output(BrandWriteResultSchema)
  .route({
    method: "POST",
    path: "/project/brand/setPalette",
    summary: "Seed the brand's palette from one primary, validated before write",
  });

export const setBrandType = oc
  .input(BrandTypeChoiceSchema)
  .output(BrandWriteResultSchema)
  .route({
    method: "POST",
    path: "/project/brand/setType",
    summary: "Set the brand's type: curated faces plus icon stroke, validated before write",
  });

export const getBrand = oc
  .input(
    v.object({
      root: v.string(),
      brand: BrandNameSchema,
      themesDir: OptionalString,
    }),
  )
  .output(BrandReportSchema)
  .route({
    method: "POST",
    path: "/project/brand/get",
    summary: "Read a brand: its definition, its layers, and the composition's judgment",
  });

export const renameBrand = oc
  .input(BrandRenameSchema)
  .output(BrandWriteResultSchema)
  .route({
    method: "POST",
    path: "/project/brand/rename",
    summary: "Rename a brand: its directory and the name inside",
  });

export const skillStatus = oc
  .input(
    v.object({
      root: OptionalString,
      customDir: v.optional(v.string()),
    }),
  )
  .output(
    v.object({
      dirs: v.array(SkillStatusEntrySchema),
    }),
  )
  .route({
    method: "POST",
    path: "/project/skills/status",
    summary: "Report installed Spin skills across known skill directories",
  });

export const installSkills = oc
  .input(
    v.object({
      root: OptionalString,
      skillDir: v.string(),
      general: v.optional(v.boolean()),
      brandSkill: v.optional(v.boolean()),
      brandDir: v.optional(v.string()),
    }),
  )
  .output(
    v.object({
      written: v.array(v.string()),
      error: v.nullable(v.string()),
    }),
  )
  .route({
    method: "POST",
    path: "/project/skills/install",
    summary: "Install general spin skill and optional <brand>-brand skill",
  });

export const setupInspect = oc
  .input(SetupInspectInputSchema)
  .output(SetupInspectSchema)
  .route({
    method: "POST",
    path: "/project/setup/inspect",
    summary: "Read the selected project without running it",
  });

export const setupPreview = oc
  .input(SetupPreviewInputSchema)
  .output(SetupDesignSchema)
  .route({
    method: "POST",
    path: "/project/setup/preview",
    summary: "Preview the proposed design before applying it",
  });

export const setupPlan = oc
  .input(SetupPlanInputSchema)
  .output(SetupPlanSchema)
  .route({
    method: "POST",
    path: "/project/setup/plan",
    summary: "Plan the setup files, install command, and manual steps",
  });

export const setupApply = oc
  .input(SetupApplyInputSchema)
  .output(SetupApplyOutputSchema)
  .route({
    method: "POST",
    path: "/project/setup/apply",
    summary: "Apply one reviewed setup plan",
  });

export const setupOpen = oc
  .input(SetupOpenInputSchema)
  .output(SetupOpenOutputSchema)
  .route({
    method: "POST",
    path: "/project/setup/open",
    summary: "Point the editor at the confirmed project root",
  });

export const setupCancel = oc
  .input(SetupCancelInputSchema)
  .output(SetupCancelOutputSchema)
  .route({
    method: "POST",
    path: "/project/setup/cancel",
    summary: "Cancel the local setup session without changing files",
  });

export const projectContract = {
  project: {
    detect: detectProject,
    current: currentProject,
    init: initProject,
    seedPrimitives,
    setup: {
      inspect: setupInspect,
      preview: setupPreview,
      plan: setupPlan,
      apply: setupApply,
      open: setupOpen,
      cancel: setupCancel,
    },
    brand: {
      create: createBrand,
      setDesignLanguage: setBrandDesignLanguage,
      setPalette: setBrandPalette,
      setType: setBrandType,
      get: getBrand,
      rename: renameBrand,
    },
    themes: {
      list: listThemes,
      read: readTheme,
      write: writeTheme,
      remove: removeTheme,
      copy: copyTheme,
      createFacet,
      facets: listFacets,
    },
    skills: {
      status: skillStatus,
      install: installSkills,
    },
  },
};
