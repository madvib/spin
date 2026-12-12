/**
 * The components contract: primitives, machines, and vendored examples.
 *
 * One RPC service for both kinds Spin ships. CSS primitives (28 entries)
 * carry their contract and showcase rows in memory; runtime machines (36)
 * ship `examples/*.html` beside each def, so the directory listing IS the
 * list — no index, no map. `kind` tells a caller which one an entry is.
 * Users discover components over RPC and copy examples into their projects
 * at a known location (`spin/<component>/<example>.html`).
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

const CssSummary = v.object({
  kind: v.literal("css"),
  source: v.optional(v.picklist(["library", "project"])),
  origin: v.optional(v.picklist(["shipped", "copied", "custom"])),
  file: v.optional(v.string()),
  dir: v.optional(v.string()),
  shadowedBy: v.optional(v.string()),
  /** True only in the static sandbox: no project build stands behind the row. */
  disconnected: v.optional(v.boolean()),
  active: v.optional(v.boolean()),
  name: v.string(),
  tags: v.array(v.string()),
  variants: v.array(v.string()),
  reads: v.array(v.string()),
  examples: v.optional(PrimitiveExamples),
});

const SpinSummary = v.object({
  kind: v.literal("spin"),
  source: v.picklist(["library", "project"]),
  file: v.optional(v.string()),
  dir: v.optional(v.string()),
  name: v.string(),
  tags: v.array(v.string()),
  variants: v.array(v.string()),
  reads: v.array(v.string()),
  manifest: ManifestSchema,
  examples: SpinExamples,
});

const ComponentSummary = v.union([CssSummary, SpinSummary]);

const CssContractOutput = v.object({
  kind: v.literal("css"),
  source: v.optional(v.picklist(["library", "project"])),
  origin: v.optional(v.picklist(["shipped", "copied", "custom"])),
  file: v.optional(v.string()),
  dir: v.optional(v.string()),
  active: v.optional(v.boolean()),
  name: v.string(),
  tags: v.array(v.string()),
  variants: v.array(v.string()),
  reads: v.array(v.string()),
  component: v.array(ComponentTokenSchema),
  examples: v.optional(PrimitiveExamples),
});

const SpinContractOutput = v.object({
  kind: v.literal("spin"),
  source: v.picklist(["library", "project"]),
  file: v.optional(v.string()),
  dir: v.optional(v.string()),
  name: v.string(),
  tags: v.array(v.string()),
  variants: v.array(v.string()),
  reads: v.array(v.string()),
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
    v.picklist(["library", "project"]),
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

/**
 * Compile one specimen's CSS from the project's own definitions.
 *
 * The html is the built markup a showcase row carries; `source` is the
 * authored typed-call markup behind it when shipped. The compile set is
 * the project's resolved primitive files plus the specimen — an unspent
 * adopted call proves its project styling here without entering the
 * project's production sheet.
 */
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
