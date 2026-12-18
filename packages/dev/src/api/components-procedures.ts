/**
 * Implements {@link componentsContract}. Machines are discovered on the
 * filesystem: each ships `examples/*.spin` beside it (stem = variant name).
 */

import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import { implement } from "@orpc/server";
import { primitiveCustomTags } from "@spinjs/primitives/contracts";
import { PRIMITIVE_SOURCES } from "@spinjs/primitives/primitive-sources";
import { componentExamples } from "@spinjs/primitives/fixtures";
import {
  createProjectCache,
  describeRecipeCatalog,
  parseDefinitions,
  variantSelections,
} from "@spinjs/spinnaret";
import { ui } from "@spinjs/spinnaret/runtime";
import { ELEMENT_ROLES } from "@spinjs/theme";
import { EXAMPLE_ONLOAD } from "../examples/index.ts";
import { componentsContract } from "./components-contract.ts";
import {
  PROJECT_DIR,
  designSystemPrefixes,
  copyProjectPrimitive,
  listProjectPrimitives,
  loadSpinIntegration,
  prefixOf,
  readConfiguration,
  readProjectPrimitiveFiles,
  resolveProjectComponents,
  shippedExportName,
  writeNewProjectComponent,
  writeProjectComponentsDts,
  type ProjectPrimitiveFile,
  type ProjectPrimitiveStatus,
} from "@spinjs/server/project";
import { resolveIncludes, tagForProjectFile } from "@spinjs/spin/compiler";
import { compileRecipesSheet } from "../plugin/index.ts";
import { rootFor } from "@spinjs/server/procedures";
export { componentsContract };

/** An unknown thrown value as a wire `error` string. */
const errorText = (err: unknown): string =>
  err instanceof Error ? err.message : String(err);

/** Optional example fields, carried onto a wire row when present. */
function exampleExtras(examples: {
  readonly onLoad?: string;
  readonly classes?: readonly { name: string; kind: string; description: string }[];
}) {
  return {
    ...(examples.onLoad !== undefined ? { onLoad: examples.onLoad } : {}),
    ...(examples.classes !== undefined ? { classes: [...examples.classes] } : {}),
  };
}

/** Shipped primitive summaries, read once; definition truth, theme-independent. */
let recipeCatalogCache: ReturnType<typeof describeRecipeCatalog> | undefined;
function recipeCatalog(): ReturnType<typeof describeRecipeCatalog> {
  recipeCatalogCache ??= describeRecipeCatalog({});
  return recipeCatalogCache;
}

/** Primitives that ship examples, with catalog selections and reads by name. */
export function listedPrimitives(): {
  name: string;
  tags: string[];
  variants: string[];
  reads: string[];
  examples?: {
    onLoad?: string;
    note: string;
    classes?: { name: string; kind: string; description: string }[];
    rows: { name: string; html: string; source?: string }[];
  };
}[] {
  const summaries = new Map(recipeCatalog().primitives.map((p) => [p.name, p]));
  return Object.values(componentExamples).map((examples) => {
    const summary = summaries.get(examples.id);
    return {
      name: examples.id,
      tags: [],
      variants: [...(summary?.variants ?? [])],
      reads: [...(summary?.reads ?? [])],
      examples: {
        ...exampleExtras(examples),
        note: examples.note,
        rows: [...examples.rows],
      },
    };
  });
}

let componentsRootUrl: URL | undefined;
const componentsRoot = (): URL =>
  (componentsRootUrl ??= new URL(
    ".",
    pathToFileURL(createRequire(import.meta.url).resolve("@spinjs/spin")),
  ));

/** `spin-tree-view` → `tree-view`: the directory prefix is packaging. */
const machineOf = (dir: string): string =>
  dir.startsWith("spin-") ? dir.slice("spin-".length) : dir;

const capitalized = (word: string): string =>
  word.length === 0 ? word : (word[0]?.toUpperCase() ?? "") + word.slice(1);

const titleOf = (stem: string): string => stem.split("-").map(capitalized).join(" ");

interface SpinExampleRow {
  readonly name: string;
  readonly title: string;
  readonly html: string;
  readonly mountHtml: string;
  readonly stem: string;
  readonly copyable?: boolean;
  readonly onLoad?: string;
}

const readDir = async (dir: URL): Promise<string[]> => {
  try {
    const { readdir } = await import("node:fs/promises");
    return (await readdir(dir)).filter((entry) => entry.endsWith(".spin"))
      .sort();
  } catch {
    return [];
  }
};

interface DiscoveredSpin {
  readonly dir: string;
  readonly stems: string[];
}

/** Every `.spin` component directory with examples under `@spinjs/spin`. */
const discover = async (): Promise<Map<string, DiscoveredSpin>> => {
  const { readdir } = await import("node:fs/promises");
  const found = new Map<string, DiscoveredSpin>();
  let dirs: string[];
  let root: URL;
  try {
    root = componentsRoot();
    dirs = await readdir(root);
  } catch {
    return found;
  }
  for (const dir of dirs) {
    if (dir.includes(".") || dir === "shared") continue;
    const name = machineOf(dir);
    const stems = (await readDir(new URL(`./${dir}/examples/`, root)))
      .map((file) => file.slice(0, -".spin".length));
    if (stems.length === 0) continue;
    found.set(name, { dir, stems });
  }
  return found;
};

const readExampleFile = async (
  dir: string,
  example: string,
): Promise<{ name: string; title: string; html: string } | null> => {
  if (
    example.includes("/") || example.includes("\\") || dir.includes("/")
  ) return null;
  try {
    const { readFile } = await import("node:fs/promises");
    const { join } = await import("node:path");
    const { fileURLToPath } = await import("node:url");
    const root = componentsRoot();
    const raw = await readFile(
      new URL(`./${dir}/examples/${example}.spin`, root),
      "utf8",
    );
    // Includes flatten through the compiler resolver, kept inside examples/.
    const html = await resolveIncludes(raw, `${dir}/examples/${example}.spin`, async (rel) => {
      if (!rel.startsWith(`${dir}/examples/`)) {
        throw new Error(`include ${rel} escapes ${dir}/examples/`);
      }
      return readFile(join(fileURLToPath(root), rel), "utf8");
    });
    return { name: example, title: titleOf(example), html };
  } catch {
    return null;
  }
};

/** Showcase mount for a tag: a centered column. */
const mountHtmlFor = (tag: string): string =>
  `<${tag} class="${ui({ display: "flex", width: "full", minWidth: 0, flexDirection: "column", alignItems: "center" })}"></${tag}>`;

const spinRow = async (
  name: string,
  dir: string,
  stem: string,
): Promise<SpinExampleRow | null> => {
  const row = await readExampleFile(dir, stem);
  if (row === null) return null;
  const onLoad = EXAMPLE_ONLOAD[`${name}/${stem}`];
  return {
    name: row.title,
    title: row.title,
    html: row.html,
    mountHtml: mountHtmlFor(`${name}-${stem}`),
    stem,
    copyable: true,
    ...(onLoad === undefined ? {} : { onLoad }),
  };
};

const rewriteExampleImports = (html: string): string =>
  html.replace(
    /from\s+(["'])\.\.\/[^"']+\.(?:presentation|machine|platform)\.(?:ts|js)\1/g,
    'from "@spinjs/spin/machines"',
  );
type ComponentManifest = {
  readonly parts: string[];
  readonly slots: string[];
  readonly readers: string[];
  readonly methods: string[];
  readonly commands: string[];
  readonly events: string[];
};

const EMPTY_MANIFEST: ComponentManifest = {
  parts: [],
  slots: [],
  readers: [],
  methods: [],
  commands: [],
  events: [],
};

const camelOf = (name: string): string =>
  name.split("-").map((word, i) => (i === 0 ? word : capitalized(word))).join("");

const copyManifest = (m: Partial<ComponentManifest>): ComponentManifest => ({
  parts: [...(m.parts ?? [])],
  slots: [...(m.slots ?? [])],
  readers: [...(m.readers ?? [])],
  methods: [...(m.methods ?? [])],
  commands: [...(m.commands ?? [])],
  events: [...(m.events ?? [])],
});

let catalogCache: Record<string, unknown> | undefined;
const manifestOf = async (name: string): Promise<ComponentManifest> => {
  if (catalogCache === undefined) {
    const core = await import("@spinjs/spin").catch(() => ({}));
    const machines = await import("@spinjs/spin/machines").catch(() => ({}));
    catalogCache = { ...(core as Record<string, unknown>), ...(machines as Record<string, unknown>) };
  }
  const rec = catalogCache;
  // The registry exportName is the name truth (tags-input → tags); camelCase is the fallback.
  const machines = rec["MACHINES"] as
    | readonly { readonly id: string; readonly exportName: string }[]
    | undefined;
  const exportName = machines?.find((m) => m.id === name)?.exportName ?? camelOf(name);
  const handle = rec[exportName] as {
    readonly manifest?: Partial<ComponentManifest>;
  } | undefined;
  if (handle?.manifest !== undefined) return copyManifest(handle.manifest);
  const sibling = rec[`${camelOf(name)}Manifest`] as
    | Partial<ComponentManifest>
    | undefined;
  if (sibling !== undefined) return copyManifest(sibling);
  return EMPTY_MANIFEST;
};

/** Per-element tokens declared in `@spinjs/theme` for `name` (e.g. `card.*`). */
const componentTokensFor = (name: string): { path: string; type: string; value: string }[] =>
  ELEMENT_ROLES
    .filter((role) => role.group === name)
    .map((role) => ({ path: role.path, type: role.type, value: String(role.value) }));

const kebabOf = (name: string): string =>
  name.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();

const machineOfScript = (html: string): string | undefined => {
  const subpath = /from\s+["']@spinjs\/spin\/([^"']+)["']/.exec(html)?.[1];
  if (subpath !== undefined) return subpath;
  const factory = /import\s*\{([^}]*)\}\s*from\s*["']@spinjs\/spin["']/.exec(html)?.[1];
  const first = factory?.split(",").map((s) => s.trim().split(/\s+/)[0]).find((s) => s !== undefined && s.length > 0);
  if (first === undefined || first.length === 0) return undefined;
  return kebabOf(first);
};

interface ProjectEntry {
  readonly name: string;
  readonly tag: string;
  readonly file: string;
  readonly dir: string;
  readonly html: string;
  readonly manifest: ComponentManifest;
}

/** The project's own `.spin` entries, via the build's resolved dirs and tags. */
const projectEntries = async (
  root: string,
  moniker: string,
): Promise<ProjectEntry[]> => {
  const { readFile } = await import("node:fs/promises");
  const { join } = await import("node:path");
  const out: ProjectEntry[] = [];
  for (const entry of await resolveProjectComponents(root, { prefix: moniker })) {
    let html: string;
    try {
      html = await readFile(join(root, entry.file), "utf8");
    } catch {
      continue;
    }
    const machine = machineOfScript(html);
    out.push({
      name: entry.name,
      tag: entry.tag,
      file: entry.file,
      dir: entry.dir,
      html,
      manifest: machine === undefined ? EMPTY_MANIFEST : await manifestOf(machine),
    });
  }
  return out.sort((a, b) => a.name < b.name ? -1 : 1);
};

/** A vendored definition's declared variants and reads, from its own source. */
function actualPrimitiveMeta(source: string): { variants: string[]; reads: string[] } {
  const reads = new Set([...source.matchAll(/--[a-zA-Z][\w-]*/g)].map((m) => m[0]));
  let variants: string[] = [];
  try {
    const { defs } = parseDefinitions(source, (segments) => `var(--${segments.join("-")})`);
    for (const def of defs) {
      variants = [...new Set([...variants, ...variantSelections(def.def)])].sort();
      for (const m of JSON.stringify(def.def).matchAll(/var\((--[\w-]+)/g)) reads.add(m[1]!);
    }
  } catch {
    // Dynamic definition: the regex reads above stand; variants stay empty
    // rather than repeating the shipped original's.
  }
  return { variants, reads: [...reads].sort() };
}

/** The catalog summary for a shipped primitive name, when one is modeled. */
function shippedPrimitiveSummary(name: string) {
  return recipeCatalog().primitives.find((p) => p.name === name);
}

/** A project's css row for a primitive status; a contract adds `component`. */
function projectCssRow(
  status: ProjectPrimitiveStatus,
  fileInfo: { readonly source: string } | undefined,
) {
  const meta = fileInfo !== undefined ? actualPrimitiveMeta(fileInfo.source) : undefined;
  const summary = shippedPrimitiveSummary(status.name);
  return {
    kind: "css" as const,
    source: "project" as const,
    origin: status.origin,
    active: status.active,
    ...(status.file !== undefined ? { file: status.file } : {}),
    ...(status.dir !== undefined ? { dir: status.dir } : {}),
    name: status.name,
    tags: [] as string[],
    variants: meta?.variants ?? [...(summary?.variants ?? [])],
    reads: meta?.reads ?? [...(summary?.reads ?? [])],
    examples: projectCssExamples(status.name, status.file),
  };
}

/** Showcase rows for a project css entry: shipped fixtures when it has them. */
function projectCssExamples(
  name: string,
  file: string | undefined,
): { note: string; onLoad?: string; classes?: { name: string; kind: string; description: string }[]; rows: { name: string; html: string; source?: string }[] } {
  const examples = componentExamples[name];
  if (examples !== undefined) {
    return {
      note: file === undefined
        ? examples.note
        : `Project definition in ${file}; the specimen compiles from the project's definitions, not the shipped ones.`,
      ...exampleExtras(examples),
      rows: examples.rows.map((row) => ({
        name: row.name,
        html: row.html,
        ...(row.source !== undefined ? { source: row.source } : {}),
      })),
    };
  }
  return {
    note: file === undefined
      ? `Shipped primitive ${name}.`
      : `Project primitive definition in ${file}.`,
    rows: [{ name: "Preview", html: `<div class="${name}">${name}</div>` }],
  };
}

const projectRow = (entry: ProjectEntry): SpinExampleRow => {
  const stem = entry.name.split("/").pop() ?? entry.name;
  return {
    name: titleOf(stem),
    title: titleOf(stem),
    html: entry.html,
    mountHtml: mountHtmlFor(entry.tag),
    stem,
    copyable: false,
  };
};

/** A project's spin summary row; a contract adds `component`. */
const projectSpinRow = (entry: ProjectEntry) => ({
  kind: "spin" as const,
  source: "project" as const,
  file: entry.file,
  dir: entry.dir,
  name: entry.name,
  tags: [entry.tag],
  variants: [] as string[],
  reads: [] as string[],
  manifest: entry.manifest,
  examples: {
    note: "Project .spin component from the project's resolved components dirs.",
    rows: [projectRow(entry)],
  },
});


/** `component-` / `spin-` prefixes are caller shorthand, never storage. */
const bareName = (name: string): string =>
  name.replace(/^(?:component-|spin-)/, "");

const hasCallerPrefix = (name: string): boolean =>
  name.startsWith("component-") || name.startsWith("spin-");

/** A project entry a caller names by bare or prefixed name. */
const entryMatches = (entry: ProjectEntry, name: string, wanted: string): boolean =>
  entry.name === wanted || entry.name === name || bareName(entry.name) === wanted;

const findProjectEntry = (entries: readonly ProjectEntry[], name: string) => {
  const wanted = bareName(name);
  return entries.find((e) => entryMatches(e, name, wanted));
};

/** A project-scoped lookup; undefined when no project is in scope. */
async function tryProject<T>(fn: () => Promise<T | undefined>): Promise<T | undefined> {
  try {
    return await fn();
  } catch {
    return undefined;
  }
}

/** One project's primitive statuses and files, keyed by file path. */
async function projectPrimitives(input: { readonly root?: string }) {
  const root = rootFor(input);
  const themesDir = (await readConfiguration(root)).themesDir;
  const statuses = await listProjectPrimitives(root, PRIMITIVE_SOURCES, themesDir);
  const files = await readProjectPrimitiveFiles(root, themesDir);
  return {
    root,
    themesDir,
    statuses,
    files,
    fileByPath: new Map(files.map((f) => [f.file, f])),
  };
}

/** The project's moniker, or "*" when the call names no project. */
const tagMoniker = async (input: Record<string, unknown>): Promise<string> => {
  try {
    return (await prefixOf(rootFor(input))) ?? "*";
  } catch {
    return "*";
  }
};

const os = implement(componentsContract);

const buildSpinEntry = async (
  name: string,
  entry: DiscoveredSpin,
  moniker: string,
) => {
  const rows: SpinExampleRow[] = [];
  for (const stem of entry.stems) {
    const row = await spinRow(name, entry.dir, stem);
    if (row !== null) rows.push(row);
  }
  return {
    kind: "spin" as const,
    source: "library" as const,
    name,
    tags: [`${moniker}-${name}`],
    variants: [...entry.stems],
    reads: [] as string[],
    component: componentTokensFor(name),
    manifest: await manifestOf(name),
    examples: {
      note: "Interactive .spin component. Requires the runtime (@spinjs/spin).",
      rows,
    },
  };
};


/** Project scope: adopted or authored rows only; shadowed duplicates stay, inactive. */
async function projectList(input: { readonly root?: string }) {
  const { root, statuses, fileByPath } = await projectPrimitives(input);
  const cssEntries = statuses
    .filter((s) => s.file !== undefined || s.active)
    .map((status) => ({
      ...projectCssRow(status, status.file !== undefined ? fileByPath.get(status.file) : undefined),
      ...(status.shadowedBy !== undefined ? { shadowedBy: status.shadowedBy } : {}),
    }));
  const moniker = await tagMoniker(input);
  const spinEntries = (await projectEntries(root, moniker)).map(projectSpinRow);
  return [...cssEntries, ...spinEntries];
}

const list = os.components.list.handler(async ({ input }) => {
  if (input.scope === "project") return projectList(input);
  const moniker = await tagMoniker(input);
  // No project in scope: the library listing stands alone.
  const project = await tryProject(() => projectPrimitives(input));
  const statusByName = new Map((project?.statuses ?? []).map((s) => [s.name, s]));
  const projectFilesByFile = project?.fileByPath;

  const cssEntries: {
    kind: "css";
    source?: "library" | "project";
    origin?: "shipped" | "copied" | "custom";
    file?: string;
    active?: boolean;
    name: string;
    tags: string[];
    variants: string[];
    reads: string[];
    examples?: {
      onLoad?: string;
      note: string;
      classes?: { name: string; kind: string; description: string }[];
      rows: { name: string; html: string }[];
    };
  }[] = listedPrimitives().map((entry) => {
    const status = statusByName.get(entry.name);
    return {
      kind: "css" as const,
      source: "library" as const,
      ...(status !== undefined
        ? {
          origin: status.origin,
          active: status.active,
          ...(status.file !== undefined ? { file: status.file } : {}),
          ...(status.dir !== undefined ? { dir: status.dir } : {}),
          ...(status.shadowedBy !== undefined ? { shadowedBy: status.shadowedBy } : {}),
        }
        : { origin: "shipped" as const }),
      name: entry.name,
      tags: entry.tags,
      variants: entry.variants,
      reads: entry.reads,
      ...(entry.examples !== undefined ? { examples: entry.examples } : {}),
    };
  });
  for (const status of statusByName.values()) {
    if (input.scope === "library" || status.origin !== "custom" || status.file === undefined) continue;
    const fileInfo = projectFilesByFile?.get(status.file);
    if (fileInfo === undefined) continue;
    const meta = actualPrimitiveMeta(fileInfo.source);
    cssEntries.push({
      kind: "css",
      source: "project",
      origin: "custom",
      file: status.file,
      ...(status.dir !== undefined ? { dir: status.dir } : {}),
      active: status.active,
      name: status.name,
      tags: [],
      variants: meta.variants,
      reads: meta.reads,
      examples: projectCssExamples(status.name, status.file),
    });
  }
  const found = await discover();
  const librarySpin = await Promise.all(
    [...found.entries()].map(async ([name, entry]) => {
      const built = await buildSpinEntry(name, entry, moniker);
      const { component: _tokens, ...summary } = built;
      return summary;
    }),
  );
  if (input.scope === "library") return [...cssEntries, ...librarySpin];
  const projectSpin = (await tryProject(async () =>
    (await projectEntries(rootFor(input), moniker)).map(projectSpinRow)
  )) ?? [];
  return [...cssEntries, ...librarySpin, ...projectSpin];
});

const ambiguousError = (kind: string, name: string, files: readonly string[]): string =>
  `Ambiguous ${kind} "${name}" in this project: ${files.join(", ")} — name the file.`;

/** A css contract from the project's definitions; undefined when it has none. */
async function projectCssContract(
  input: { readonly name: string; readonly root?: string; readonly file?: string },
  mode: "project" | "default",
) {
  const { statuses, fileByPath } = await projectPrimitives(input);
  const wanted = bareName(input.name);
  const matches = (s: ProjectPrimitiveStatus) => s.name === wanted || s.name === input.name;
  let status: ProjectPrimitiveStatus | undefined;
  if (input.file !== undefined) {
    status = statuses.find((s) => matches(s) && s.file === input.file);
    if (status === undefined) return { error: `No primitive file "${input.file}" for "${input.name}" in this project.` };
  } else if (mode === "project") {
    // Two files for one bare name: refuse rather than pick a winner.
    const withFiles = statuses.filter((s) => matches(s) && s.file !== undefined);
    if (withFiles.length > 1) {
      return { error: ambiguousError("primitive", wanted, withFiles.map((s) => s.file!)) };
    }
    status = withFiles[0] ?? statuses.find((s) => matches(s) && s.active);
    if (status === undefined) return undefined;
  } else {
    // Default scope: only a file-backed winner reroutes the contract from
    // the shipped catalog to the project's own definition.
    status = statuses.filter((s) => matches(s) && s.file !== undefined && s.active).at(-1);
    if (status === undefined) return undefined;
  }
  const fileInfo = status.file !== undefined ? fileByPath.get(status.file) : undefined;
  const summary = shippedPrimitiveSummary(status.name);
  return {
    ...projectCssRow(status, fileInfo),
    component: summary?.component.map((entry) => ({ ...entry })) ?? componentTokensFor(status.name),
  };
}

/** A project `.spin` contract by name, or by file when the name is duplicated. */
async function projectSpinContract(
  input: { readonly name: string; readonly root?: string; readonly file?: string },
  mode: "project" | "default",
) {
  const root = rootFor(input);
  const moniker = await tagMoniker(input);
  const entries = await projectEntries(root, moniker);
  const wanted = bareName(input.name);
  const matches = (e: ProjectEntry) => entryMatches(e, input.name, wanted);
  let entry: ProjectEntry | undefined;
  if (input.file !== undefined) {
    entry = entries.find((e) => matches(e) && e.file === input.file);
    if (entry === undefined) return { error: `No component file "${input.file}" for "${input.name}" in this project.` };
  } else {
    const found = entries.filter(matches);
    if (found.length === 0) return undefined;
    if (mode === "project" && found.length > 1) {
      return { error: ambiguousError("component", wanted, found.map((e) => e.file)) };
    }
    entry = found[0];
  }
  return {
    ...projectSpinRow(entry),
    component: componentTokensFor(entry.name),
  };
}

const contract = os.components.contract.handler(async ({ input }) => {
  try {
    return await contractFor(input);
  } catch (err) {
    return { error: errorText(err) };
  }
});

async function contractFor(input: {
  readonly name: string;
  readonly root?: string;
  readonly file?: string;
  readonly scope?: "library" | "project";
}) {
  const name = bareName(input.name);
  if (input.scope === "project") {
    try {
      const preferSpin = hasCallerPrefix(input.name);
      const order = preferSpin
        ? [projectSpinContract(input, "project"), projectCssContract(input, "project")]
        : [projectCssContract(input, "project"), projectSpinContract(input, "project")];
      for (const pending of order) {
        const result = await pending;
        if (result !== undefined) return result;
      }
    } catch {
      // No project in scope: fall through to the unknown-component error.
    }
    return { error: `Unknown component in this project: ${input.name}` };
  }
  const found = await discover();
  const discovered = found.get(name);
  const preferSpin = hasCallerPrefix(input.name);
  if (preferSpin && discovered !== undefined) {
    return await buildSpinEntry(name, discovered, await tagMoniker(input));
  }
  const project = input.scope === undefined
    ? await tryProject(() => projectCssContract(input, "default"))
    : undefined;
  if (project !== undefined) return project;
  const summaries = new Map(recipeCatalog().primitives.map((p) => [p.name, p]));
  const primitive = summaries.get(name) ?? summaries.get(input.name);
  if (primitive !== undefined) {
    const examples = componentExamples[primitive.name];
    return {
      kind: "css" as const,
      name: primitive.name,
      tags: [],
      variants: [...primitive.variants],
      reads: [...primitive.reads],
      component: primitive.component.map((entry) => ({ ...entry })),
      ...(examples !== undefined
        ? {
          examples: {
            ...exampleExtras(examples),
            note: examples.note,
            rows: [...examples.rows],
          },
        }
        : {}),
    };
  }
  if (discovered !== undefined) {
    return await buildSpinEntry(name, discovered, await tagMoniker(input));
  }
  if (input.scope === "library") return { error: `Unknown library component: ${input.name}` };
  try {
    const root = rootFor(input);
    const moniker = await tagMoniker(input);
    const entry = findProjectEntry(await projectEntries(root, moniker), input.name);
    if (entry !== undefined) {
      return { ...projectSpinRow(entry), component: componentTokensFor(entry.name) };
    }
    const config = await readConfiguration(root);
    const files = await readProjectPrimitiveFiles(root, config.themesDir);
    const custom = files.find((f) => f.name === name || f.name === input.name);
    if (custom !== undefined) {
      const meta = actualPrimitiveMeta(custom.source);
      return {
        kind: "css" as const,
        source: "project" as const,
        origin: "custom" as const,
        file: custom.file,
        dir: custom.dir,
        active: true,
        name: custom.name,
        tags: [],
        variants: meta.variants,
        reads: meta.reads,
        component: [],
        examples: projectCssExamples(custom.name, custom.file),
      };
    }
  } catch {
    // No project in scope.
  }
  return { error: `Unknown component: ${input.name}` };
}

/** Balanced `{...}` expressions in authored markup, quote-aware. */
function markupExpressions(source: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let start = -1;
  let quote: string | undefined;
  for (let i = 0; i < source.length; i++) {
    const ch = source[i]!;
    if (quote !== undefined) {
      if (ch === "\\") i++;
      else if (ch === quote) quote = undefined;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === "`") {
      quote = ch;
      continue;
    }
    if (ch === "{") {
      if (depth === 0) start = i;
      depth++;
    } else if (ch === "}" && depth > 0) {
      depth--;
      if (depth === 0 && start >= 0) out.push(source.slice(start + 1, i));
    }
  }
  return out;
}

/** The specimen module: only the calls its markup or class tokens actually spend. */
function synthSpecimen(
  input: { readonly source?: string; readonly html?: string },
  defFiles: readonly ProjectPrimitiveFile[],
  specifierPrefix: string,
): string {
  const exportByName = new Map<string, string>();
  for (const [name, source] of Object.entries(PRIMITIVE_SOURCES)) {
    exportByName.set(name, shippedExportName(name, source));
  }
  for (const file of defFiles) {
    exportByName.set(file.name, shippedExportName(file.name, file.source));
  }
  const primitiveNames = [...exportByName.keys()].sort((a, b) => b.length - a.length);

  let exprs = input.source !== undefined ? markupExpressions(input.source) : [];
  if (exprs.length === 0 && input.source !== undefined && !input.source.includes("<")) {
    return input.source;
  }
  if (exprs.length === 0 && input.html !== undefined) {
    const tokens = [...input.html.matchAll(/class="([^"]*)"/g)].flatMap((m) =>
      m[1]!.split(/\s+/).filter(Boolean)
    );
    const bare = new Set<string>();
    const selections = new Map<string, Map<string, string>>();
    for (const token of tokens) {
      const name = primitiveNames.find(
        (n) => token === n || token.startsWith(`${n}--`) || token.startsWith(`${n}-`),
      );
      if (name === undefined) continue;
      const at = token.indexOf("--");
      if (at < 0) {
        bare.add(name);
        continue;
      }
      const tail = token.slice(at + 2);
      const dash = tail.indexOf("-");
      if (dash < 0) continue;
      const axes = selections.get(name) ?? new Map<string, string>();
      axes.set(tail.slice(0, dash), tail.slice(dash + 1));
      selections.set(name, axes);
    }
    for (const [name, axes] of selections) {
      exprs.push(
        `${exportByName.get(name)}({ ${[...axes].map(([k, v]) => `${k}: ${JSON.stringify(v)}`).join(", ")} })`,
      );
    }
    for (const name of bare) {
      if (!selections.has(name)) exprs.push(`${exportByName.get(name)}({})`);
    }
  }
  if (exprs.length === 0) return "";
  const called = new Set([...exprs.join("\n").matchAll(/([A-Za-z_$][\w$]*)\s*\(/g)].map((m) => m[1]!));
  const primitives = [...exportByName]
    .filter(([, exported]) => called.has(exported))
    .map(([, exported]) => exported);
  const helpers = [...called].filter((n) => n === "ui" || n === "cx" || n === "icon");
  const imports = [
    primitives.length > 0
      ? `import { ${[...new Set(primitives)].sort().join(", ")} } from "${specifierPrefix}/primitives";`
      : "",
    helpers.length > 0
      ? `import { ${helpers.sort().join(", ")} } from "@spinjs/spin";`
      : "",
    /\btokens\./.test(exprs.join("\n"))
      ? `import { tokens } from "${specifierPrefix}/tokens";`
      : "",
  ].filter(Boolean);
  return [...imports, ...exprs.map((e) => `(${e});`)].join("\n") + "\n";
}

const specimen = os.components.specimen.handler(async ({ input }) => {
  try {
    const root = rootFor(input);
    const themesDir = (await readConfiguration(root)).themesDir;
    const loaded = await loadSpinIntegration(root);
    const defFiles = await readProjectPrimitiveFiles(root, themesDir);
    const synth = synthSpecimen(
      input,
      defFiles,
      designSystemPrefixes(loaded.integration)[0] ?? PROJECT_DIR,
    );
    if (synth.trim() === "") {
      return {
        css: "",
        mode: "disconnected" as const,
        files: [] as string[],
        error: "No specimen calls to compile: the row carries neither authored source nor primitive classes.",
      };
    }
    const files: Record<string, string> = { "__specimen__.tsx": synth };
    // Shipped definitions first: the synth's calls resolve against them,
    // and project definitions after them win by name.
    for (const [name, source] of Object.entries(PRIMITIVE_SOURCES)) {
      files[`__shipped__/${name}.primitive.ts`] = source;
    }
    for (const file of defFiles) files[file.file] = file.source;
    const used = defFiles.map((f) => f.file);
    const out = compileRecipesSheet({
      files,
      themes: loaded.integration.themes,
      emitReset: false,
      emitRootTheme: false,
      specifierPrefix: designSystemPrefixes(loaded.integration),
      cache: createProjectCache(),
    });
    const errors = out.diagnostics
      .filter((d) => d.severity === "error")
      .map((d) => d.message);
    return {
      css: out.css,
      mode: "project" as const,
      files: used,
      error: errors.length > 0 ? errors.join("; ") : null,
    };
  } catch (error) {
    return {
      css: "",
      mode: "disconnected" as const,
      files: [] as string[],
      error: errorText(error),
    };
  }
});

/** Every catalog read, grouped by its first dash segment. */
function catalogReadsByGroup(): Record<string, string[]> {
  const out = new Map<string, Set<string>>();
  for (const primitive of recipeCatalog().primitives) {
    for (const read of primitive.reads) {
      const bare = read.startsWith("--") ? read.slice(2) : read;
      const [group, ...rest] = bare.split("-") as [string, ...string[]];
      // A single-segment name like `white` has no group; color takes it.
      const key = rest.length > 0 ? group : "color";
      let set = out.get(key);
      if (set === undefined) {
        set = new Set<string>();
        out.set(key, set);
      }
      set.add(read);
    }
  }
  return Object.fromEntries(
    [...out.entries()].map(([group, names]) => [group, [...names].sort()]),
  );
}

const tokens = os.components.tokens.handler(async ({ input }) => {
  const all = catalogReadsByGroup();
  if (input.name === undefined) {
    return { reads: all };
  }
  const name = bareName(input.name);
  const summaries = new Map(recipeCatalog().primitives.map((p) => [p.name, p]));
  const primitive = summaries.get(name) ?? summaries.get(input.name);
  if (primitive !== undefined) {
    const wanted: ReadonlySet<string> = new Set(primitive.reads);
    const filtered: Record<string, string[]> = {};
    for (const [group, names] of Object.entries(all)) {
      const matching = names.filter((token) => wanted.has(token));
      if (matching.length > 0) filtered[group] = matching;
    }
    return { reads: filtered };
  }
  return { reads: {} };
});

const examples = os.components.examples.handler(async ({ input }) => {
  const name = bareName(input.name);
  const found = await discover();
  const entry = found.get(name);
  const rows: SpinExampleRow[] = [];
  if (entry !== undefined) {
    for (const stem of entry.stems) {
      const row = await spinRow(name, entry.dir, stem);
      if (row !== null) rows.push(row);
    }
  }
  if (rows.length > 0) return { examples: rows };
  const project = await tryProject(async () =>
    findProjectEntry(
      await projectEntries(rootFor(input), await tagMoniker(input)),
      input.name,
    )
  );
  if (project !== undefined) rows.push(projectRow(project));
  return { examples: rows };
});

const copy = os.components.copy.handler(async ({ input }) => {
  const name = bareName(input.name);
  const discovered = (await discover()).get(name);
  if (discovered === undefined) {
    return {
      file: null,
      tag: null,
      error: `Unknown component: ${input.name}`,
    };
  }
  if (input.example === undefined) {
    return {
      file: null,
      tag: null,
      error: `Unknown example: ${input.name} needs an example variant (${discovered.stems.join(", ")})`,
    };
  }
  const found = await readExampleFile(discovered.dir, input.example);
  if (found === null) {
    return {
      file: null,
      tag: null,
      error: `Unknown example: ${input.name}/${input.example}`,
    };
  }
  const targetRel = `${name}/${input.example}.spin`;
  try {
    const { join } = await import("node:path");
    const root = rootFor(input);
    const config = await readConfiguration(root);
    const componentsDir = config.componentsDir;
    const file = join(componentsDir, targetRel);
    await writeNewProjectComponent(root, file, rewriteExampleImports(found.html));
    const moniker = (await prefixOf(root)) ?? "*";
    const tag = tagForProjectFile(
      join(root, file),
      componentsDir,
      moniker,
    );
    await writeProjectComponentsDts(
      root,
      {
        componentsDir,
        ...(moniker !== "*" ? { prefix: moniker } : {}),
        primitiveTags: primitiveCustomTags(),
      },
      { onlyIfSrcExists: true },
    );
    return { file, tag, error: null };
  } catch (err) {
    return {
      file: null,
      tag: null,
      error: errorText(err),
    };
  }
});

const copyPrimitive = os.components.copyPrimitive.handler(async ({ input }) => {
  const shipped = PRIMITIVE_SOURCES[input.name];
  if (shipped === undefined) {
    return {
      file: null,
      stylesFile: null,
      error: `Unknown primitive: "${input.name}"`,
    };
  }
  try {
    const root = rootFor(input);
    const config = await readConfiguration(root);
    const res = await copyProjectPrimitive(root, input.name, shipped, {
      themesDir: config.themesDir,
    });
    return { file: res.file, stylesFile: null, error: null };
  } catch (err) {
    return {
      file: null,
      stylesFile: null,
      error: errorText(err),
    };
  }
});

export const componentsRouter = os.router({
  components: {
    list,
    contract,
    specimen,
    tokens,
    examples,
    copy,
    copyPrimitive,
  },
});
