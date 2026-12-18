/**
 * Components contract. Invariant: `kind` distinguishes CSS primitives from
 * `.spin` machines; a machine's examples are its `examples/*.html` listing.
 */

import { oc } from "@orpc/contract";
import * as v from "valibot";

const ComponentName = v.pipe(
  v.string(),
  v.minLength(1),
  v.description("Component name, e.g. 'button' or 'tree-view'."),
);

/** One row of a component's showcase, as the RPC surface carries it. */
const PrimitiveExampleRow = v.object({
  name: v.string(),
  html: v.string(),
  /** The authored typed-call markup the html was built from, when shipped. */
  source: v.optional(v.string()),
});

const PrimitiveClassDoc = v.object({
  name: v.string(),
  kind: v.string(),
  description: v.string(),
});

const PrimitiveExamples = v.object({
  note: v.string(),
  /** The script that finishes an example markup alone cannot finish. */
  onLoad: v.optional(v.string()),
  classes: v.optional(v.array(PrimitiveClassDoc)),
  rows: v.array(PrimitiveExampleRow),
});

/** One vendored `.spin` component example, as the RPC surface carries it. */
const SpinExampleRow = v.object({
  name: v.string(),
  title: v.string(),
  html: v.string(),
  /** The mount tag (`slider-basic`), rendered in the preview stage. */
  mountHtml: v.string(),
  /** The example stem (`basic`). */
  stem: v.string(),
  /** False for examples already present in the caller's project. */
  copyable: v.optional(v.boolean()),
  /** Runs against the row after it mounts, for property-driven examples. */
  onLoad: v.optional(v.string()),
});

const SpinExamples = v.object({
  note: v.string(),
  rows: v.array(SpinExampleRow),
});

const ComponentTokenSchema = v.object({
  path: v.string(),
  type: v.string(),
  value: v.string(),
});

const ManifestSchema = v.object({
  parts: v.array(v.string()),
  slots: v.array(v.string()),
  readers: v.array(v.string()),
  methods: v.array(v.string()),
  commands: v.array(v.string()),
  events: v.array(v.string()),
});

const ScopeKind = v.picklist(["library", "project"]);
const OptionalScopeKind = v.optional(ScopeKind);
const OptionalOrigin = v.optional(v.picklist(["shipped", "copied", "custom"]));
const OptionalString = v.optional(v.string());
const StringArray = v.array(v.string());
/** Fields every summary/contract row carries, whichever kind it is. */
const NamedFields = {
  name: v.string(),
  tags: StringArray,
  variants: StringArray,
  reads: StringArray,
};

const CssSummary = v.object({
  kind: v.literal("css"),
  source: OptionalScopeKind,
  origin: OptionalOrigin,
  file: OptionalString,
  dir: OptionalString,
  shadowedBy: OptionalString,
  /** True only in the static sandbox: no project build stands behind the row. */
  disconnected: v.optional(v.boolean()),
  active: v.optional(v.boolean()),
  ...NamedFields,
  examples: v.optional(PrimitiveExamples),
});

const SpinSummary = v.object({
  kind: v.literal("spin"),
  source: ScopeKind,
  file: OptionalString,
  dir: OptionalString,
  ...NamedFields,
  manifest: ManifestSchema,
  examples: SpinExamples,
});

const ComponentSummary = v.union([CssSummary, SpinSummary]);

const CssContractOutput = v.object({
  kind: v.literal("css"),
  source: OptionalScopeKind,
  origin: OptionalOrigin,
  file: OptionalString,
  dir: OptionalString,
  active: v.optional(v.boolean()),
  ...NamedFields,
  component: v.array(ComponentTokenSchema),
  examples: v.optional(PrimitiveExamples),
});

const SpinContractOutput = v.object({
  kind: v.literal("spin"),
  source: ScopeKind,
  file: OptionalString,
  dir: OptionalString,
  ...NamedFields,
  component: v.array(ComponentTokenSchema),
  manifest: ManifestSchema,
  examples: SpinExamples,
});

const ContractOutput = v.union([
  CssContractOutput,
  SpinContractOutput,
]);

const ContractError = v.object({
  error: v.string(),
});

const ContractResult = v.union([ContractOutput, ContractError]);

const TokensOutput = v.object({
  reads: v.record(v.string(), v.array(v.string())),
});

const ExamplesOutput = v.object({
  examples: v.array(SpinExampleRow),
});

const CopyOutput = v.object({
  /** The path written, relative to the project root. */
  file: v.nullable(v.string()),
  /** The custom element tag the file registers (`<moniker>-<name>-<example>`). Null when the write failed. */
  tag: v.nullable(v.string()),
  error: v.nullable(v.string()),
});

const CopyPrimitiveOutput = v.object({
  file: v.nullable(v.string()),
  stylesFile: v.nullable(v.string()),
  error: v.nullable(v.string()),
});

/** The inventory scope: the shipped library, or what one project adopted. */
const Scope = v.optional(
  v.pipe(
    ScopeKind,
    v.description(
      "library (default) lists everything shipped; project lists only the adopted/effective set of the named root",
    ),
  ),
);

/** List every component — primitives first, then machines — with reads. */
export const list = oc
  .input(v.object({ root: v.optional(v.string()), scope: Scope }))
  .output(v.array(ComponentSummary))
  .route({
    method: "POST",
    path: "/components/list",
    summary: "List css primitives and spin components with examples",
  });

/** Get the full contract for one component, or an error if unknown. */
export const contract = oc
  .input(
    v.object({
      name: ComponentName,
      root: v.optional(v.string()),
      scope: Scope,
      /** Disambiguates duplicate bare names across resolved dirs: the file, project-relative. */
      file: v.optional(v.string()),
    }),
  )
  .output(ContractResult)
  .route({
    method: "POST",
    path: "/components/contract",
    summary: "Get a component's contract",
  });

const SpecimenOutput = v.object({
  css: v.string(),
  /** project: compiled from the named project's definitions. disconnected: no project build stands behind it. */
  mode: v.picklist(["project", "disconnected"]),
  /** The definition files that entered the compile set, project-relative. */
  files: v.array(v.string()),
  error: v.nullable(v.string()),
});

/** Compile a specimen against the project's resolved primitive files. */
export const specimen = oc
  .input(
    v.object({
      name: v.optional(ComponentName),
      html: v.optional(v.string()),
      source: v.optional(v.string()),
      root: v.optional(v.string()),
    }),
  )
  .output(SpecimenOutput)
  .route({
    method: "POST",
    path: "/components/specimen",
    summary: "Compile a specimen's CSS from the project's definitions",
  });

/** List custom properties components read, grouped by token group. */
export const tokens = oc
  .input(
    v.object({
      name: v.optional(ComponentName),
    }),
  )
  .output(TokensOutput)
  .route({
    method: "POST",
    path: "/components/tokens",
    summary: "List token reads by group",
  });

/** Get one machine's examples, or an empty list when it ships none yet. */
export const examples = oc
  .input(v.object({ name: ComponentName, root: v.optional(v.string()) }))
  .output(ExamplesOutput)
  .route({
    method: "POST",
    path: "/components/examples",
    summary: "Get a spin component's examples",
  });

/** Copy a `.spin` example template into the caller's project. */
export const copy = oc
  .input(
    v.object({
      name: ComponentName,
      example: v.optional(v.string()),
      root: v.optional(v.string()),
    }),
  )
  .output(CopyOutput)
  .route({
    method: "POST",
    path: "/components/copy",
    summary: "Copy a machine example into the project",
  });

export const copyPrimitive = oc
  .input(v.object({ name: ComponentName, root: v.optional(v.string()) }))
  .output(CopyPrimitiveOutput)
  .route({
    method: "POST",
    path: "/components/primitive/copy",
    summary: "Copy a shipped primitive definition into the project",
  });

export const componentsContract = {
  components: {
    list,
    contract,
    specimen,
    tokens,
    examples,
    copy,
    copyPrimitive,
  },
};
