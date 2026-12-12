/**
 * One specifier the app graph needs bridged, and what it becomes.
 *
 * The app graph is bundled by rolldown, which does not read the Deno
 * import maps the packages live in; these entries are the bridge. Nobody
 * edits this table per app — every spin app in the workspace consumes it
 * through the plugin's `config` hook, so a package that moves moves
 * everywhere at once.
 */
interface Specifier {
  /** What an import may spell: an exact id or a prefix pattern. */
  readonly find: string | RegExp;
  /** What it becomes. A prefix capture carries `$1`. */
  readonly replacement: string;
  /**
   * Files the replacement's existence depends on. Every one must exist
   * for the entry to live. Empty for entries that are pure id-prescription
   * (the `npm:` strip), which need no target.
   */
  readonly targets: readonly string[];
}

/**
 * One alias per subpath in a package's exports map, read off the map.
 *
 * A generic `pkg/(.+)` entry maps a subpath to a source DIRECTORY, which
 * the bundler cannot load — and the filename is not derivable from the
 * subpath (`cascade-select` lives in `cascade.presentation.ts`,
 * `theme/resolve` in `pipeline/resolve.ts`). The exports map already
 * names every file, so the entries are generated from it instead of
 * maintained by hand. Missing map (published layout) falls away, and
 * resolution runs natively — the same rule as every other table entry.
 */
async function exportsSubpathEntries(
  packageIndex: string,
  specifier: string,
): Promise<Specifier[]> {
  const { readFile } = await import("node:fs/promises");
  const { dirname, join } = await import("node:path");
  try {
    // The index depth differs per package (primitives nests two levels),
    // so the manifest is found by ascent, not by counting directories.
    let packageDir = dirname(packageIndex);
    for (;;) {
      try {
        await readFile(join(packageDir, "package.json"), "utf8");
        break;
      } catch {
        const parent = dirname(packageDir);
        if (parent === packageDir) return [];
        packageDir = parent;
      }
    }
    const manifest = JSON.parse(
      await readFile(join(packageDir, "package.json"), "utf8"),
    ) as { exports?: Record<string, { default?: unknown }> };
    const out: Specifier[] = [];
    for (const [key, value] of Object.entries(manifest.exports ?? {})) {
      if (!key.startsWith("./") || key === "./package.json") continue;
      const target = value?.default;
      if (typeof target !== "string" || !target.endsWith(".ts") || target.endsWith(".d.ts")) continue;
      const replacement = join(packageDir, target.slice("./".length));
      out.push({
        find: `${specifier}/${key.slice("./".length)}`,
        replacement,
        targets: [replacement, packageIndex],
      });
    }
    return out;
  } catch {
    return [];
  }
}

export async function spinWorkspaceRoot(): Promise<string> {
  if (!import.meta.url.startsWith("file:")) return "/";
  // non-empty `workspaces` array. Every package in the repo has its own
  // package.json, so "first manifest wins" would stop at the preset itself —
  // and the specifier this walk exists for (the uno pin) lives in the hoisted
  // root, not the member dir.
  const { dirname, join } = await import("node:path");
  const { readFile, readdir } = await import("node:fs/promises");
  const { fileURLToPath } = await import("node:url");
  let dir = dirname(dirname(dirname(fileURLToPath(import.meta.url)))); // this file's package dir
  const fallback = dir;
  let projectFallback: string | undefined;
  for (;;) {
    let names: string[];
    try {
      names = await readdir(dir);
    } catch {
      names = [];
    }
    if (names.includes("package.json")) {
      try {
        const manifest = JSON.parse(
          await readFile(join(dir, "package.json"), "utf8"),
        ) as { workspaces?: unknown };
        if (
          Array.isArray(manifest["workspaces"]) &&
          manifest["workspaces"].length > 0
        ) {
          return dir;
        }
        if (projectFallback === undefined && !dir.includes("node_modules")) {
          projectFallback = dir;
        }
      } catch {
        // Unreadable manifest: keep walking.
      }
    }
    const parent = dirname(dir);
    if (parent === dir) return projectFallback ?? fallback;
    dir = parent;
  }
}

/** The public half of an entry: specifier in, id out. */
interface SpecTableEntry {
  /** What an import may spell: an exact id or a prefix pattern. */
  find: string | RegExp;
  /** What it becomes. */
  replacement: string;
}

/**
 * The specifier table, minus entries whose targets do not exist.
 *
 * A package consumed from npm has no source tree to point at: its entries
 * fall away and resolution runs natively, which is exactly what that
 * consumption wants. In-repo, the table is the whole bridge.
 */
export async function spinAliases(): Promise<SpecTableEntry[]> {
  if (!import.meta.url.startsWith("file:")) return [];
  const { stat } = await import("node:fs/promises");
  const { fileURLToPath } = await import("node:url");
  const { dirname, join } = await import("node:path");
  const { createRequire } = await import("node:module");
  const pkg = (rel: string): string =>
    fileURLToPath(new URL(rel, import.meta.url));
  // The sibling workspaces resolve by package name, never by a path
  // climb — and optionally: a preset-only install has no components
  // tree, so those entries fall away with the rest below.
  const req = createRequire(import.meta.url);
  const tryDir = (spec: string): string | undefined => {
    try {
      return dirname(req.resolve(spec));
    } catch {
      return undefined;
    }
  };
  const missing = "/__spin_workspace_absent__";
  // Published consumption: the sibling packages are bundled inside
  // @spinjs/dev and @spinjs/components, so their specifiers resolve to
  // the published subpaths that carry the same modules.
  const published = (spec: string, fallback: string): string =>
    req.resolve(spec, { paths: [dirname(pkg("../"))] });
  let componentsSrc: string;
  let themeSrc: string;
  let spinnaretSrc: string;
  let primitivesSrc: string;
  try {
    componentsSrc = tryDir("@spinjs/components") ?? dirname(published("@spinjs/components/package.json", missing));
  } catch {
    componentsSrc = missing;
  }
  try {
    themeSrc = tryDir("@spinjs/theme") ?? published("@spinjs/dev/theme", missing);
  } catch {
    themeSrc = missing;
  }
  // Published spinnaret rides inside @spinjs/components/styles (the
  // runtime surface re-export); remember the entry FILE, not its dir —
  // subpath mapping appends to a directory, and a file is not one.
  let spinnaretFile: string | undefined;
  let spinnaretPublished = false;
  try {
    const dir = tryDir("@spinjs/spinnaret");
    if (dir !== undefined) {
      spinnaretSrc = dir;
    } else {
      spinnaretFile = published("@spinjs/components/styles", missing);
      spinnaretSrc = dirname(spinnaretFile);
      spinnaretPublished = spinnaretFile !== missing;
    }
  } catch {
    spinnaretSrc = missing;
  }
  try {
    primitivesSrc = tryDir("@spinjs/primitives") ?? published("@spinjs/components/primitives", missing);
  } catch {
    primitivesSrc = missing;
  }
  const serverSrc = tryDir("@spinjs/server") ?? missing;
  const diagnosticsSrc = tryDir("@spinjs/diagnostics") ?? missing;
  const buildSrc = tryDir("@spinjs/build") ?? missing;
  const source = {
    spinSrc: pkg("../"),
    themeSrc: `${themeSrc}/`,
    themeIndex: themeSrc.endsWith("package.json") ? themeSrc : join(themeSrc, "index.ts"),
    themeBaseIndex: join(themeSrc, "base/index.ts"),
    apiIndex: pkg("../api/index.ts"),
    projectIndex: join(serverSrc, "project/index.ts"),
    componentsSrc,
    componentsIndex: join(componentsSrc, "index.ts"),
    diagnosticsIndex: join(diagnosticsSrc, "index.ts"),
    buildIndex: join(buildSrc, "index.ts"),
    spinnaretSrc: `${spinnaretSrc}/`,
    spinnaretIndex: spinnaretPublished
      ? (spinnaretFile as string)
      : spinnaretSrc.endsWith("package.json")
        ? spinnaretSrc
        : join(spinnaretSrc, "index.ts"),
    spinnaretRuntime: spinnaretPublished
      ? (spinnaretFile as string)
      : join(spinnaretSrc, "runtime.ts"),
    primitivesIndex: primitivesSrc.endsWith("package.json") ? primitivesSrc : join(primitivesSrc, "index.ts"),
  };
  // Subpaths must precede their parent prefix; Vite applies aliases in order.
  const generatedEntries = [
    ...(await exportsSubpathEntries(source.componentsIndex, "@spinjs/components")),
    ...(await exportsSubpathEntries(source.themeIndex, "@spinjs/theme")),
    ...(await exportsSubpathEntries(source.primitivesIndex, "@spinjs/primitives")),
  ].sort((a, b) =>
    (b.find instanceof RegExp ? b.find.source.length : b.find.length) -
    (a.find instanceof RegExp ? a.find.source.length : a.find.length)
  );
  const table: readonly Specifier[] = [
    ...generatedEntries,
    {
      find: "@spinjs/dev/vite",
      replacement: pkg("./plugin.ts"),
      targets: [pkg("./plugin.ts")],
    },
    {
      find: "@spinjs/dev/examples",
      replacement: pkg("../examples/index.ts"),
      targets: [pkg("../examples/index.ts")],
    },
    {
      find: "@spinjs/dev/eslint",
      replacement: join(diagnosticsSrc, "eslint.ts"),
      targets: [source.diagnosticsIndex],
    },
    {
      find: "@spinjs/dev/diagnostics",
      replacement: source.diagnosticsIndex,
      targets: [source.diagnosticsIndex],
    },
    {
      find: "@spinjs/dev/theme/base",
      replacement: source.themeBaseIndex,
      targets: [source.themeIndex],
    },
    {
      find: "@spinjs/dev/theme",
      replacement: source.themeIndex,
      targets: [source.themeIndex],
    },
    {
      find: "@spinjs/dev/cli",
      replacement: pkg("../cli/main.ts"),
      targets: [pkg("../cli/main.ts")],
    },
    {
      find: "@spinjs/dev/mcp",
      replacement: pkg("../mcp/main.ts"),
      targets: [source.apiIndex],
    },
    {
      find: "@spinjs/dev/api/procedures",
      replacement: pkg("../api/components-procedures.ts"),
      targets: [source.apiIndex],
    },
    {
      find: "@spinjs/dev/skill/authoring",
      replacement: pkg("../skill/authoring.ts"),
      targets: [pkg("../skill/authoring.ts")],
    },
    {
      find: "@spinjs/dev/skill",
      replacement: pkg("../skill/index.ts"),
      targets: [pkg("../skill/index.ts")],
    },
    {
      find: "@spinjs/dev/design-system",
      replacement: pkg("../design-system.ts"),
      targets: [pkg("../design-system.ts")],
    },
    {
      find: /^@spinjs\/dev\/(.+)$/,
      replacement: `${source.spinSrc}$1`,
      targets: [pkg("./plugin.ts")],
    },
    {
      find: "@spinjs/dev",
      replacement: pkg("./plugin.ts"),
      targets: [pkg("./plugin.ts")],
    },
    // Legacy: the pre-merge package names. Entries die with their last
    // importer — `@spinjs/api/client` and `@spinjs/project/sync` died in
    // Phase 2, when the apps were rewritten to real subpaths.
    {
      find: "@spinjs/theme/base",
      replacement: source.themeBaseIndex,
      targets: [source.themeIndex],
    },
    {
      find: /^@spinjs\/theme\/(.+)$/,
      replacement: `${source.themeSrc}$1`,
      targets: [source.themeIndex],
    },
    {
      find: "@spinjs/theme",
      replacement: source.themeIndex,
      targets: [source.themeIndex],
    },
    {
      find: "@spinjs/spinnaret/runtime",
      replacement: source.spinnaretRuntime,
      targets: [source.spinnaretRuntime],
    },
    {
      find: /^@spinjs\/spinnaret\/(.+)$/,
      replacement: `${source.spinnaretSrc}$1`,
      targets: [source.spinnaretIndex],
    },
    {
      find: "@spinjs/spinnaret",
      replacement: source.spinnaretIndex,
      targets: [source.spinnaretIndex],
    },
    {
      find: "@spinjs/primitives",
      replacement: source.primitivesIndex,
      targets: [source.primitivesIndex],
    },
    {
      find: "@spinjs/api",
      replacement: source.apiIndex,
      targets: [source.apiIndex],
    },
    {
      // The project: where a project's files are. The daemon's procedures
      // read them, and a client that wants to know what a project holds
      // asks the package that owns them.
      find: "@spinjs/project",
      replacement: source.projectIndex,
      targets: [source.projectIndex],
    },
    {
      find: "@spinjs/mcp",
      replacement: pkg("../mcp/index.ts"),
      targets: [source.apiIndex],
    },
    {
      find: "@spinjs/components/procedures",
      replacement: pkg("../api/components-procedures.ts"),
      targets: [source.apiIndex],
    },
    {
      find: "@spinjs/components/controller",
      replacement: join(source.componentsSrc, "controller.ts"),
      targets: [source.componentsIndex],
    },
    {
      find: "@spinjs/components/solid",
      replacement: join(source.componentsSrc, "solid/solid.ts"),
      targets: [source.componentsIndex],
    },
    {
      find: "@spinjs/components/react",
      replacement: join(source.componentsSrc, "react/react.ts"),
      targets: [source.componentsIndex],
    },
    {
      find: "@spinjs/components/vue",
      replacement: join(source.componentsSrc, "vue/vue.ts"),
      targets: [source.componentsIndex],
    },
    {
      find: "@spinjs/components/svelte",
      replacement: join(source.componentsSrc, "svelte/svelte.ts"),
      targets: [source.componentsIndex],
    },
    {
      find: /^@spinjs\/components\/(.+)$/,
      replacement: `${source.componentsSrc}/$1`,
      targets: [source.componentsIndex],
    },
    {
      find: "@spinjs/components",
      replacement: source.componentsIndex,
      targets: [source.componentsIndex],
    },
    {
      find: "@spinjs/diagnostics",
      replacement: source.diagnosticsIndex,
      targets: [source.diagnosticsIndex],
    },
    {
      find: "@spinjs/build",
      replacement: source.buildIndex,
      targets: [source.buildIndex],
    },
  ];
  const alive = await Promise.all(
    table.map(async (entry) => {
      for (const target of entry.targets) {
        try {
          await stat(target);
        } catch {
          return null;
        }
      }
      return entry;
    }),
  );
  return alive
    .filter((entry): entry is Specifier => entry !== null)
    .map(({ find, replacement }) => ({ find, replacement }));
}
