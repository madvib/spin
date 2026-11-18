/**
 * Implements {@link componentsContract}. Primitives are in-memory data from
 * the manifest; machines are discovered on the filesystem — each ships
 * `examples/*.spin` beside it (file stem = variant name), so the directory
 * listing IS the list.
 */

import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import { implement } from "@orpc/server";
import {
  extractRootClaims,
  parsePrimitiveSheet,
  primitiveComponents,
  primitiveCustomTags,
  primitiveReadsByGroup,
  PRIMITIVE_SHEETS,
  transformSheetToClassMode,
} from "@spinjs/preset";
import { componentExamples } from "@spinjs/preset";
import { ELEMENT_ROLES } from "@spinjs/theme";
import { EXAMPLE_ONLOAD } from "../examples/index.ts";
import { componentsContract } from "./components-contract.ts";
import {
  copyProjectPrimitive,
  diffProjectPrimitive,
  listProjectPrimitives,
  prefixOf,
  projectComponentFiles,
  readConfiguration,
  readProjectPrimitiveFiles,
  updateProjectPrimitive,
  writeProjectComponentsDts,
  type ProjectPrimitiveStatus,
} from "@spinjs/server/project";
import { tagForProjectFile } from "@spinjs/components/compiler";
import { rootFor } from "@spinjs/server/procedures";
export { componentsContract };

/**
 * Every primitive a reader can browse: the ones that ship examples.
 *
 * The manifest is not that set. It also holds `a11y`, a utility family, and
 * `field`, the contract input/textarea share — neither is something a
 * gallery card can open. And it misses the components whose examples are
 * authored beside rules it does not name at all. The gallery is therefore
 * driven by what has something to show, and the manifest's tags, variants and
 * reads ride along wherever it models the same name.
 */
export function listedPrimitives(): {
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
}[] {
  return Object.values(componentExamples).map((examples) => {
    const component = primitiveComponents[examples.id];
    return {
      name: examples.id,
      tags: [...(component?.tags ?? [])],
      variants: [...(component?.variants ?? [])],
      reads: [...(component?.reads ?? [])],
      examples: {
        ...(examples.onLoad !== undefined ? { onLoad: examples.onLoad } : {}),
        ...(examples.classes !== undefined
          ? { classes: [...examples.classes] }
          : {}),
        note: examples.note,
        rows: [...examples.rows],
      },
    };
  });
}

const HERE = new URL(
  ".",
  pathToFileURL(createRequire(import.meta.url).resolve("@spinjs/components")),
);

/** `spin-tree-view` → `tree-view`: the directory prefix is packaging. */
const machineOf = (dir: string): string =>
  dir.startsWith("spin-") ? dir.slice("spin-".length) : dir;

const titleOf = (stem: string): string =>
  stem.split("-").map((word) =>
    word.length === 0 ? word : word[0]?.toUpperCase() + word.slice(1)
  ).join(" ");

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
  readonly starter: boolean;
  readonly stems: string[];
}

/** Every `.spin` component directory under `@spinjs/components` (starters and machines). */
const discover = async (): Promise<Map<string, DiscoveredSpin>> => {
  const { readdir, stat } = await import("node:fs/promises");
  const found = new Map<string, DiscoveredSpin>();
  let dirs: string[];
  try {
    dirs = await readdir(HERE);
  } catch {
    return found;
  }
  for (const dir of dirs) {
    if (dir.includes(".") || dir === "shared") continue;
    const name = machineOf(dir);
    const stems = (await readDir(new URL(`./${dir}/examples/`, HERE)))
      .map((file) => file.slice(0, -".spin".length));
    let starter = false;
    try {
      starter = (await stat(new URL(`./${dir}/${name}.spin`, HERE))).isFile();
    } catch {
      starter = false;
    }
    if (stems.length === 0 && !starter) continue;
    found.set(name, { dir, starter, stems });
  }
  return found;
};

const readStarterFile = async (dir: string, name: string): Promise<string | null> => {
  if (name.includes("/") || name.includes("\\")) return null;
  try {
    const { readFile } = await import("node:fs/promises");
    return await readFile(new URL(`./${dir}/${name}.spin`, HERE), "utf8");
  } catch {
    return null;
  }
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
    let html = await readFile(
      new URL(`./${dir}/examples/${example}.spin`, HERE),
      "utf8",
    );
    for (let pass = 0; pass < 8; pass += 1) {
      const m = /<include\s+file="([^"]+)"\s*\/?>/.exec(html);
      if (m === null) break;
      const target = m[1]!.replace(/^\.\//, "");
      if (target.includes("/") || target.includes("\\")) break;
      const included = await readFile(
        new URL(`./${dir}/examples/${target}`, HERE),
        "utf8",
      );
      const body = included.replace(/<script(\s[^>]*)?>[\s\S]*?<\/script>\s*/, "");
      html = html.replace(m[0], body);
    }
    return { name: example, title: titleOf(example), html };
  } catch {
    return null;
  }
};

const spinRow = async (
  name: string,
  dir: string,
  stem: string,
  copyable: boolean,
): Promise<SpinExampleRow | null> => {
  const row = await readExampleFile(dir, stem);
  if (row === null) return null;
  const onLoad = EXAMPLE_ONLOAD[`${name}/${stem}`];
  return {
    name: row.title,
    title: row.title,
    html: row.html,
    mountHtml: `<${name}-${stem} class="flex w-full min-w-0 flex-col items-center"></${name}-${stem}>`,
    stem,
    copyable,
    ...(onLoad !== undefined ? { onLoad } : {}),
  };
};

const rewriteExampleImports = (html: string): string =>
  html.replace(
    /from\s+["']\.\.\/(?:\.\.\/)?[^"']*?([^/"']+)\.(?:presentation|controller-def)\.ts["']/g,
    (_match, _stem) => `from "@spinjs/components"`,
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
  name.split("-").map((word, i) =>
    i === 0
      ? word
      : word.length === 0
      ? word
      : word[0]?.toUpperCase() + word.slice(1)
  ).join("");

let catalogCache: Record<string, unknown> | undefined;
const manifestOf = async (name: string): Promise<ComponentManifest> => {
  catalogCache ??= await import("@spinjs/components").catch(() => ({}));
  const rec = catalogCache;
  const handle = rec[camelOf(name)] as {
    readonly manifest?: Partial<ComponentManifest>;
  } | undefined;
  if (handle?.manifest !== undefined) {
    const m = handle.manifest;
    return {
      parts: [...(m.parts ?? [])],
      slots: [...(m.slots ?? [])],
      readers: [...(m.readers ?? [])],
      methods: [...(m.methods ?? [])],
      commands: [...(m.commands ?? [])],
      events: [...(m.events ?? [])],
    };
  }
  const sibling = rec[`${camelOf(name)}Manifest`] as
    | Partial<ComponentManifest>
    | undefined;
  if (sibling !== undefined) {
    return {
      parts: [...(sibling.parts ?? [])],
      slots: [...(sibling.slots ?? [])],
      readers: [...(sibling.readers ?? [])],
      methods: [...(sibling.methods ?? [])],
      commands: [...(sibling.commands ?? [])],
      events: [...(sibling.events ?? [])],
    };
  }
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
  const subpath = /from\s+["']@spinjs\/components\/([^"']+)["']/.exec(html)?.[1];
  if (subpath !== undefined) return subpath;
  const factory = /import\s*\{([^}]*)\}\s*from\s*["']@spinjs\/components["']/.exec(html)?.[1];
  const first = factory?.split(",").map((s) => s.trim().split(/\s+/)[0]).find((s) => s !== undefined && s.length > 0);
  if (first === undefined || first.length === 0) return undefined;
  return kebabOf(first);
};

interface ProjectEntry {
  readonly name: string;
  readonly tag: string;
  readonly html: string;
  readonly manifest: ComponentManifest;
}

const projectEntries = async (
  root: string,
  moniker: string,
): Promise<ProjectEntry[]> => {
  const config = await readConfiguration(root);
  const componentsDir = config.componentsDir;
  const files = await projectComponentFiles(root, componentsDir);
  const { readFile } = await import("node:fs/promises");
  const { join } = await import("node:path");
  const out: ProjectEntry[] = [];
  for (const file of files) {
    const rel = file.replace(/\\/g, "/");
    const prefix = `${componentsDir.replace(/\\/g, "/").replace(/\/$/, "")}/`;
    const name = (rel.startsWith(prefix) ? rel.slice(prefix.length) : rel).replace(/\.spin$/, "");
    let html: string;
    try {
      html = await readFile(join(root, file), "utf8");
    } catch {
      continue;
    }
    const machine = machineOfScript(html);
    out.push({
      name,
      tag: tagForProjectFile(join(root, file), componentsDir, moniker),
      html,
      manifest: machine === undefined ? EMPTY_MANIFEST : await manifestOf(machine),
    });
  }
  return out.sort((a, b) => a.name < b.name ? -1 : 1);
};

const projectRow = (entry: ProjectEntry): SpinExampleRow => {
  const stem = entry.name.split("/").pop() ?? entry.name;
  return {
    name: titleOf(stem),
    title: titleOf(stem),
    html: entry.html,
    mountHtml: `<${entry.tag} class="flex w-full min-w-0 flex-col items-center"></${entry.tag}>`,
    stem,
    copyable: false,
  };
};


/** `component-` / `spin-` prefixes are caller shorthand, never storage. */
const bareName = (name: string): string =>
  name.replace(/^(?:component-|spin-)/, "");

/**
 * The moniker a machine's tag carries: the served project's own, or a
 * wildcard when the call is about no project (or one that names nothing).
 * A tag is where a component lands in a user's document, so it carries
 * their moniker — never the catalog's.
 */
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
    const row = await spinRow(name, entry.dir, stem, !entry.starter);
    if (row !== null) rows.push(row);
  }
  return {
    kind: "spin" as const,
    source: "library" as const,
    name,
    tags: [`${moniker}-${name}`],
    variants: [...entry.stems],
    reads: [] as string[],
    ...(entry.starter ? { copyTarget: name } : {}),
    component: componentTokensFor(name),
    manifest: await manifestOf(name),
    examples: {
      note: entry.starter
        ? `Multi-part .spin component. Copy ${name}.spin into spin/components/.`
        : "Interactive .spin component. Requires the runtime (@spinjs/components/runtime).",
      rows,
    },
  };
};

const SHIPPED_CSS_MAP: Readonly<Record<string, string>> = Object.fromEntries(
  Object.entries(PRIMITIVE_SHEETS).map(([name, sheet]) => [name, sheet.css]),
);
// The shipped version comes from the package manifest, never a literal, so
// copied/updatable primitives track the installed @spinjs/dev release.
const DEV_MANIFEST = createRequire(import.meta.url)("@spinjs/dev/package.json") as {
  version?: unknown;
};
const SHIPPED_VERSION = typeof DEV_MANIFEST.version === "string" ? DEV_MANIFEST.version : "0.0.0";

function customCssMetadata(name: string, css: string, file: string) {
  const parsed = parsePrimitiveSheet(css, name);
  const claims = new Set<string>();
  for (const rule of parsed.rules) {
    for (const claim of extractRootClaims(rule.selector)) claims.add(claim);
  }
  const tags: string[] = [];
  const classes: string[] = [];
  for (const claim of claims) {
    if (claim.startsWith("tag:")) tags.push(claim.slice("tag:".length).split("[")[0]!);
    else if (claim.startsWith("class:.")) classes.push(claim.slice("class:.".length));
  }
  const firstTag = tags[0];
  const firstClass = classes[0];
  const previewHtml = firstTag !== undefined
    ? `<${firstTag}${firstClass ? ` class="${firstClass}"` : ""}>${name}</${firstTag}>`
    : `<div class="${firstClass ?? name}">${name}</div>`;
  return {
    tags,
    variants: classes,
    examples: {
      note: `Project primitive CSS in ${file}.`,
      rows: [{ name: "Preview", html: previewHtml }],
    },
  };
}

const list = os.components.list.handler(async ({ input }) => {
  const moniker = await tagMoniker(input);
  let statusByName = new Map<string, ProjectPrimitiveStatus>();
  let projectFilesByFile = new Map<string, { name: string; file: string; css: string }>();
  let themesDir = "spin";
  try {
    const root = rootFor(input);
    themesDir = (await readConfiguration(root)).themesDir;
    const statuses = await listProjectPrimitives(root, SHIPPED_CSS_MAP, SHIPPED_VERSION, themesDir);
    statusByName = new Map(statuses.map((s) => [s.name, s]));
    const files = await readProjectPrimitiveFiles(root, themesDir);
    projectFilesByFile = new Map(files.map((f) => [f.file, f]));
  } catch {
    // No project in scope: library listing only.
  }

  const cssEntries: {
    kind: "css";
    source?: "library" | "project";
    origin?: "shipped" | "copied" | "custom";
    file?: string;
    active?: boolean;
    updateAvailable?: boolean;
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
          updateAvailable: status.updateAvailable,
          ...(status.file !== undefined ? { file: status.file } : {}),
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
    if (status.origin !== "custom" || status.file === undefined) continue;
    const fileInfo = projectFilesByFile.get(status.file);
    if (fileInfo === undefined) continue;
    const meta = customCssMetadata(status.name, fileInfo.css, status.file);
    cssEntries.push({
      kind: "css",
      source: "project",
      origin: "custom",
      file: status.file,
      active: status.active,
      updateAvailable: false,
      name: status.name,
      tags: meta.tags,
      variants: meta.variants,
      reads: [],
      examples: meta.examples,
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
  let projectSpin: {
    kind: "spin";
    source: "project";
    name: string;
    tags: string[];
    variants: string[];
    reads: string[];
    manifest: ComponentManifest;
    examples: { note: string; rows: SpinExampleRow[] };
  }[] = [];
  try {
    const root = rootFor(input);
    projectSpin = (await projectEntries(root, moniker)).map((entry) => ({
      kind: "spin" as const,
      source: "project" as const,
      name: entry.name,
      tags: [entry.tag],
      variants: [],
      reads: [],
      manifest: entry.manifest,
      examples: {
        note: "Project .spin component authored in spin/components.",
        rows: [projectRow(entry)],
      },
    }));
  } catch {
    // No project in scope: the catalog stands alone.
  }
  return [...cssEntries, ...librarySpin, ...projectSpin];
});

const contract = os.components.contract.handler(async ({ input }) => {
  const name = bareName(input.name);
  const found = await discover();
  const discovered = found.get(name);
  const preferSpin = input.name.startsWith("component-") || input.name.startsWith("spin-");
  if (preferSpin && discovered !== undefined) {
    return await buildSpinEntry(name, discovered, await tagMoniker(input));
  }
  const primitive = primitiveComponents[name] ?? primitiveComponents[input.name];
  if (primitive !== undefined) {
    const examples = componentExamples[primitive.name];
    return {
      kind: "css" as const,
      name: primitive.name,
      tags: [...primitive.tags],
      variants: [...primitive.variants],
      reads: [...primitive.reads],
      component: [...primitive.component],
      ...(examples !== undefined
        ? {
          examples: {
            ...(examples.onLoad !== undefined ? { onLoad: examples.onLoad } : {}),
            ...(examples.classes !== undefined ? { classes: [...examples.classes] } : {}),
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
  try {
    const root = rootFor(input);
    const moniker = await tagMoniker(input);
    const entry = (await projectEntries(root, moniker)).find((e) =>
      e.name === name || e.name === input.name || bareName(e.name) === name
    );
    if (entry !== undefined) {
      return {
        kind: "spin" as const,
        source: "project" as const,
        name: entry.name,
        tags: [entry.tag],
        variants: [],
        reads: [],
        component: componentTokensFor(entry.name),
        manifest: entry.manifest,
        examples: {
          note: "Project .spin component authored in spin/components.",
          rows: [projectRow(entry)],
        },
      };
    }
    const config = await readConfiguration(root);
    const files = await readProjectPrimitiveFiles(root, config.themesDir);
    const custom = files.find((f) => f.name === name || f.name === input.name);
    if (custom !== undefined) {
      const meta = customCssMetadata(custom.name, custom.css, custom.file);
      return {
        kind: "css" as const,
        name: custom.name,
        tags: meta.tags,
        variants: meta.variants,
        reads: [],
        component: [],
        examples: meta.examples,
      };
    }
  } catch {
    // No project in scope.
  }
  return { error: `Unknown component: ${input.name}` };
});

const tokens = os.components.tokens.handler(async ({ input }) => {
  const all = primitiveReadsByGroup();
  const merged: Record<string, Set<string>> = {};
  for (const [group, names] of Object.entries(all)) {
    merged[group] = new Set(names);
  }
  if (input.name === undefined) {
    return {
      reads: Object.fromEntries(
        Object.entries(merged).map(([group, names]) => [group, [...names]]),
      ),
    };
  }
  const name = bareName(input.name);
  const primitive = primitiveComponents[name] ??
    primitiveComponents[input.name];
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
      const row = await spinRow(name, entry.dir, stem, !entry.starter);
      if (row !== null) rows.push(row);
    }
  }
  if (rows.length > 0) return { examples: rows };
  try {
    const root = rootFor(input);
    const moniker = await tagMoniker(input);
    const project = (await projectEntries(root, moniker)).find((e) =>
      e.name === name || e.name === input.name || bareName(e.name) === name
    );
    if (project !== undefined) rows.push(projectRow(project));
  } catch {
    // No project in scope.
  }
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
  let sourceText: string | null = null;
  let targetRel = "";
  if (discovered.starter) {
    if (input.example !== undefined && input.example !== name) {
      return {
        file: null,
        tag: null,
        error: `Unknown template "${input.example}" for starter component ${input.name} (omit example or pass "${name}")`,
      };
    }
    sourceText = await readStarterFile(discovered.dir, name);
    targetRel = `${name}.spin`;
  } else {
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
    sourceText = found.html;
    targetRel = `${name}/${input.example}.spin`;
  }
  if (sourceText === null) {
    return {
      file: null,
      tag: null,
      error: `Unreadable source for ${input.name}`,
    };
  }
  try {
    const { mkdir, writeFile } = await import("node:fs/promises");
    const { dirname, join } = await import("node:path");
    const root = rootFor(input);
    const config = await readConfiguration(root);
    const componentsDir = config.componentsDir;
    const file = join(componentsDir, targetRel);
    await mkdir(dirname(join(root, file)), { recursive: true });
    await writeFile(
      join(root, file),
      rewriteExampleImports(sourceText),
      "utf8",
    );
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
      error: err instanceof Error ? err.message : String(err),
    };
  }
});

const copyPrimitive = os.components.copyPrimitive.handler(async ({ input }) => {
  const shipped = SHIPPED_CSS_MAP[input.name];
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
    const res = await copyProjectPrimitive(
      root,
      input.name,
      shipped,
      Object.keys(SHIPPED_CSS_MAP),
      SHIPPED_VERSION,
      {
        themesDir: config.themesDir,
        toClassMode: transformSheetToClassMode,
      },
    );
    return { file: res.file, stylesFile: res.stylesFile, error: null };
  } catch (err) {
    return {
      file: null,
      stylesFile: null,
      error: err instanceof Error ? err.message : String(err),
    };
  }
});

const primitiveDiff = os.components.primitiveDiff.handler(async ({ input }) => {
  const shipped = SHIPPED_CSS_MAP[input.name];
  if (shipped === undefined) {
    return {
      name: input.name,
      file: null,
      modified: false,
      updateAvailable: false,
      diff: "",
      error: `Unknown primitive: "${input.name}"`,
    };
  }
  try {
    const root = rootFor(input);
    const config = await readConfiguration(root);
    const res = await diffProjectPrimitive(root, input.name, shipped, {
      themesDir: config.themesDir,
      toClassMode: transformSheetToClassMode,
    });
    return {
      name: res.name,
      file: res.file,
      modified: res.modified,
      updateAvailable: res.updateAvailable,
      diff: res.diff,
      error: null,
    };
  } catch (err) {
    return {
      name: input.name,
      file: null,
      modified: false,
      updateAvailable: false,
      diff: "",
      error: err instanceof Error ? err.message : String(err),
    };
  }
});

const updatePrimitive = os.components.updatePrimitive.handler(async ({ input }) => {
  const shipped = SHIPPED_CSS_MAP[input.name];
  if (shipped === undefined) {
    return {
      file: null,
      version: null,
      error: `Unknown primitive: "${input.name}"`,
    };
  }
  try {
    const root = rootFor(input);
    const config = await readConfiguration(root);
    const res = await updateProjectPrimitive(
      root,
      input.name,
      shipped,
      SHIPPED_VERSION,
      {
        themesDir: config.themesDir,
        toClassMode: transformSheetToClassMode,
      },
    );
    return { file: res.file, version: res.version, error: null };
  } catch (err) {
    return {
      file: null,
      version: null,
      error: err instanceof Error ? err.message : String(err),
    };
  }
});

export const componentsRouter = os.router({
  components: {
    list,
    contract,
    tokens,
    examples,
    copy,
    copyPrimitive,
    primitiveDiff,
    updatePrimitive,
  },
});
