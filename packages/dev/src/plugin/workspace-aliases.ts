/**
 * Specifier aliases the plugin's `config` hook hands the bundler: rolldown
 * does not read the Deno import maps the packages live in, so this table
 * is the bridge. Entries whose targets do not exist fall away.
 *
 * `node:` builtins are imported lazily: this module must also evaluate in
 * realms without them, where only the `file:` guard paths run.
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

/** Nearest ancestor directory (inclusive) holding a parseable package.json. */
async function findManifest(
  startDir: string,
): Promise<{ dir: string; manifest: { exports?: Record<string, { default?: unknown }>; workspaces?: unknown } } | undefined> {
  const { readFile } = await import("node:fs/promises");
  const { dirname, join } = await import("node:path");
  let dir = startDir;
  for (;;) {
    try {
      const manifest = JSON.parse(await readFile(join(dir, "package.json"), "utf8")) as {
        exports?: Record<string, { default?: unknown }>;
        workspaces?: unknown;
      };
      return { dir, manifest };
    } catch {
      const parent = dirname(dir);
      if (parent === dir) return undefined;
      dir = parent;
    }
  }
}

/**
 * One alias per subpath in a package's exports map. A generic prefix entry
 * cannot load (subpath to directory; filename not derivable), so entries
 * are generated from the map, which names every file.
 */
async function exportsSubpathEntries(
  packageIndex: string,
  specifier: string,
): Promise<Specifier[]> {
  const { dirname, join } = await import("node:path");
  try {
    const found = await findManifest(dirname(packageIndex));
    if (found === undefined) return [];
    const { dir: packageDir, manifest } = found;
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

/** The manifest with a non-empty `workspaces` array above this package. */
export async function spinWorkspaceRoot(): Promise<string> {
  if (!import.meta.url.startsWith("file:")) return "/";
  const { dirname } = await import("node:path");
  const { fileURLToPath } = await import("node:url");
  let dir = dirname(dirname(dirname(fileURLToPath(import.meta.url))));
  const fallback = dir;
  let projectFallback: string | undefined;
  for (;;) {
    const found = await findManifest(dir);
    if (found === undefined) return projectFallback ?? fallback;
    const { dir: foundDir, manifest } = found;
    if (Array.isArray(manifest.workspaces) && manifest.workspaces.length > 0) {
      return foundDir;
    }
    if (projectFallback === undefined && !foundDir.includes("node_modules")) {
      projectFallback = foundDir;
    }
    dir = dirname(foundDir);
    if (dir === foundDir) return projectFallback ?? fallback;
  }
}

/** The public half of an entry: specifier in, id out. */
interface SpecTableEntry {
  /** What an import may spell: an exact id or a prefix pattern. */
  find: string | RegExp;
  /** What it becomes. */
  replacement: string;
}

/** The specifier table, minus entries whose targets do not exist. */
export async function spinAliases(): Promise<SpecTableEntry[]> {
  if (!import.meta.url.startsWith("file:")) return [];
  const { stat } = await import("node:fs/promises");
  const { fileURLToPath } = await import("node:url");
  const { dirname, join } = await import("node:path");
  const { createRequire } = await import("node:module");
  const pkg = (rel: string): string =>
    fileURLToPath(new URL(rel, import.meta.url));
  const req = createRequire(import.meta.url);
  const tryDir = (spec: string): string | undefined => {
    try {
      return dirname(req.resolve(spec));
    } catch {
      return undefined;
    }
  };
  const missing = "/__spin_workspace_absent__";
  // Published consumption: sibling packages are bundled inside @spinjs/dev
  // and @spinjs/runtime, so specifiers resolve to the published subpaths.
  const published = (spec: string): string =>
    req.resolve(spec, { paths: [dirname(pkg("../"))] });
  /** Workspace dir for `spec`, else its published file resolved as `pick`, else `missing`. */
  const srcDir = (spec: string, publishedSpec: string, pick: (file: string) => string): string => {
    try {
      return tryDir(spec) ?? pick(published(spec));
    } catch {
      return missing;
    }
  };
  const componentsSrc = srcDir("@spinjs/runtime", "@spinjs/runtime/package.json", dirname);
  const themeSrc = srcDir("@spinjs/theme", "@spinjs/dev/theme", (file) => file);
  // Published spinnaret rides inside @spinjs/runtime; remember the entry
  // FILE, not its dir — subpath mapping appends to a directory.
  let spinnaretFile: string | undefined;
  let spinnaretPublished = false;
  let spinnaretSrc: string;
  try {
    const dir = tryDir("@spinjs/spinnaret");
    if (dir !== undefined) {
      spinnaretSrc = dir;
    } else {
      spinnaretFile = published("@spinjs/runtime");
      spinnaretSrc = dirname(spinnaretFile);
      spinnaretPublished = true;
    }
  } catch {
    spinnaretSrc = missing;
  }
  const primitivesSrc = srcDir("@spinjs/primitives", "@spinjs/runtime/primitives", (file) => file);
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
  // Subpaths must precede their parent prefix and literals must precede
  // catch-all patterns; Vite applies aliases in order, so a regex sorting
  // above a literal silently shadows it.
  const findRank = (find: Specifier["find"]): [number, number] =>
    find instanceof RegExp ? [0, find.source.length] : [1, find.length];
  const generatedEntries = [
    ...(await exportsSubpathEntries(source.componentsIndex, "@spinjs/runtime")),
    ...(await exportsSubpathEntries(source.themeIndex, "@spinjs/theme")),
    ...(await exportsSubpathEntries(source.primitivesIndex, "@spinjs/primitives")),
  ].sort((a, b) => {
    const [ak, al] = findRank(a.find);
    const [bk, bl] = findRank(b.find);
    return ak !== bk ? bk - ak : bl - al;
  });
  const table: readonly Specifier[] = [
    ...generatedEntries,
    {
      find: "@spinjs/dev/plugin",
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
    // Pre-merge package names, kept for existing importers.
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
      find: "@spinjs/runtime/procedures",
      replacement: pkg("../api/components-procedures.ts"),
      targets: [source.apiIndex],
    },
    {
      find: /^@spinjs\/runtime\/(.+)$/,
      replacement: `${source.componentsSrc}/$1`,
      targets: [source.componentsIndex],
    },
    {
      find: "@spinjs/runtime",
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
