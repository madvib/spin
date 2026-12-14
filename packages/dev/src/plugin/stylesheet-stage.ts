import { type UnpluginOptions } from "unplugin";
import { compileRecipesSheet, throwOrReportRecipes } from "./recipes-sheet.ts";
import { createProjectCache } from "@spinjs/spinnaret";
import { spinAliases, spinWorkspaceRoot } from "./workspace-aliases.ts";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, statSync, unlinkSync, writeFileSync } from "node:fs";
import { basename, dirname, isAbsolute, join, relative, resolve } from "node:path";
import { type ContentMap, checkStrictClasses, scanContent } from "@spinjs/build";
import { extractStyle } from "@spinjs/runtime/runtime";
import {
  COMPONENTS_DIR,
  cachedIntegration,
  clearIntegrationCache,
  designSystemPrefixes,
  PROJECT_DIR,
  expandBraces,
  globToRegExp,
  isProjectSource,
  isSpinScopedPath,
  loadProjectBrand,
  noteDiskDocuments,
  onOverlayChange,
  projectPrimitiveExports,
  resolveProjectPrimitiveDirs,
  splitIncludeGlobs,
  type SpinIntegration,
} from "@spinjs/server/project";
import { stripTokenTypes, type ThemeDocument, type TokenTree } from "@spinjs/theme";
import type { BrandIconMap } from "@spinjs/server/project";
import type { LibraryMapping } from "./brand-icons.ts";
import { type SpinPluginOptions, projectThemes, warnForeignFiles } from "./project-sources.ts";

/**
 * The slice of a dev server the overlay lifecycle touches. Structural, so
 * the stage keeps no bundler dependency and the hook stays portable
 * across unplugin's targets.
 */
export interface DevServer {
  moduleGraph: {
    urlToModuleMap: Map<string, unknown>;
    invalidateModule: (mod: object) => void;
  };
  ws: { send: (payload: object) => void };
  httpServer?: { once: (event: string, fn: () => void) => void } | null;
  middlewares?: {
    use: (
      handler: (
        req: { readonly url?: string },
        res: {
          statusCode: number;
          setHeader: (name: string, value: string) => void;
          end: (chunk?: unknown) => void;
        },
        next: () => void,
      ) => void,
    ) => void;
  };
}

// Invariant: a path, not `\0` — the wrapper strips `\0` off `resolveId` results, and the `.css` tail makes vite serve it as a stylesheet.
const VIRTUAL_ID = "/__spin.css";

const toPosix = (path: string): string => path.replace(/\\/g, "/");

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Add missing exports entries to a package manifest, preserving every
 * existing entry and the file byte-for-byte when nothing is missing.
 */
export function mergePackageExports(
  manifestText: string,
  additions: Record<string, string>,
): string {
  let manifest: unknown;
  try {
    manifest = JSON.parse(manifestText) as unknown;
  } catch {
    return manifestText;
  }
  if (!isPlainObject(manifest)) return manifestText;
  const existing = isPlainObject(manifest["exports"]) ? manifest["exports"] : {};
  let changed = false;
  const stem = (path: string): string => path.replace(/\.(ts|tsx|js|mjs)$/, "");
  for (const [key, value] of Object.entries(additions)) {
    const held = existing[key];
    if (held === undefined) {
      existing[key] = value;
      changed = true;
    } else if (typeof held === "string" && held !== value && stem(held) === stem(value)) {
      // Writer-owned entry moved extensions (e.g. .ts -> .js): follow it.
      existing[key] = value;
      changed = true;
    }
  }
  if (!changed) return manifestText;
  manifest["exports"] = existing;
  return `${JSON.stringify(manifest, null, 2)}\n`;
}
const relPosix = (root: string, path: string): string => toPosix(relative(root, path));

/**
 * The ids the brand modules answer to: nul-prefixed virtuals, so the
 * pre-bundler leaves them to the load hook instead of reading them as
 * files. The `.ts` tail still tells vite to serve the result as a script.
 */
const VIRTUAL_TOKENS = "\0/__spin_tokens.ts";
const VIRTUAL_ICONS = "\0/__spin_icons.ts";
const VIRTUAL_PRIMITIVES = "\0/__spin_primitives.ts";
const VIRTUAL_PREVIEW = "\0/__spin_preview_entry.ts";

// Served at `/__spin/preview`: renders posted specimens through the host pipeline.
const PREVIEW_HTML = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Project component</title>
</head>
<body>
<main id="stage"></main>
<script type="module" src="/@vite/client"></script>
<script type="module" src="/@id/__x00__/__spin_preview_entry.ts"></script>
</body>
</html>
`;

/** The stage entry: real project modules in, posted specimens rendered. */
function previewEntrySource(withComponents: boolean, specifierPrefix: string): string {
  return [
    ...(withComponents ? [`import "${specifierPrefix}/components";`] : []),
    `import "${specifierPrefix}/styles.css";`,
    `const stage = document.getElementById("stage");`,
    `const root = document.documentElement;`,
    `const params = new URLSearchParams(location.search);`,
    `const seat = ({ theme, mode }) => {`,
    `  if (typeof theme === "string" && theme) root.dataset.theme = theme;`,
    `  if (typeof mode === "string" && mode) root.dataset.mode = mode;`,
    `};`,
    `seat({ theme: params.get("theme"), mode: params.get("mode") });`,
    `const tag = params.get("tag");`,
    `if (tag !== null && customElements.get(tag)) {`,
    `  stage.append(document.createElement(tag));`,
    `} else {`,
    `  stage.textContent = "This component is not registered by the project.";`,
    `}`,
    `addEventListener("message", (event) => {`,
    `  if (event.source !== parent || event.data?.type !== "spin-preview-theme") return;`,
    `  seat(event.data);`,
    `});`,
    ``,
  ].join("\n");
}

function studioPaths(apiBase: string | undefined): {
  readonly sideRoot: string;
  readonly rpcBase: `/${string}`;
} {
  const raw = (apiBase ?? "/__spin").replace(/\/rpc$/, "").replace(/\/$/, "") || "/__spin";
  const sideRoot = raw.startsWith("/") ? raw : `/${raw}`;
  return { sideRoot, rpcBase: `${sideRoot}/rpc` as `/${string}` };
}

/** The stylesheet plugin: owns globs and generation for a spin app. */

type StylesheetStage = UnpluginOptions & {
  /** Vite dev-server lifecycle: unplugin forwards this root hook to vite untouched. Async so the mount's dynamic import settles before serving. */
  configureServer?: (server: DevServer) => void | Promise<void>;
};

export function spinStylesheetStage(options: SpinPluginOptions = {}): StylesheetStage {
  let root = process.cwd(); // `configResolved` overwrites; default covers non-vite hosts.
  let envMode: "dev" | "build" = "build";
  // Whether the overlay's iframe has a studio bundle to load; set in `configureServer`.
  let studioServable = false;
  // Scan cache: cleared by watched disk edits; overlay changes regenerate from it.
  let cachedFiles: ContentMap | null = null;
  const recipesCache = createProjectCache();
  let watchedDsRoot: string | undefined;

  /**
   * The import prefixes of this project's generated DS modules: an explicit
   * declaration (plugin option, then spin.ts config, then the integration's)
   * wins as the single prefix; otherwise every brand generates its
   * `<brand>-ui` namespace. There is no `spin/*` alias.
   */
  const configIntegration = (): SpinIntegration | undefined =>
    options.config !== null && options.config !== undefined && typeof options.config === "object"
      ? options.config
      : undefined;
  const explicitPrefix = (): string | undefined =>
    options.specifierPrefix ??
    configIntegration()?.specifierPrefix ??
    cachedIntegration(root)?.integration.specifierPrefix;
  const dsPrefixes = (): readonly string[] => {
    const explicit = explicitPrefix();
    if (explicit !== undefined) return [explicit];
    const integration =
      configIntegration() ??
      (options.themes !== undefined ? { themes: options.themes } : undefined) ??
      cachedIntegration(root)?.integration;
    return integration !== undefined ? designSystemPrefixes(integration) : [];
  };
  /** The selected brand's prefix (first derived), for messages and the preview entry. */
  const primaryPrefix = (): string => dsPrefixes()[0] ?? PROJECT_DIR;

  // `ds`: declared DS root/dirs, `spin/`, `lib/primitives/` (+ components dirs when asked). Outside the root: never guarded.
  const zoneOf = (importerPath: string, includeComponents: boolean): "host" | "ds" | "outside" => {
    const integration = cachedIntegration(root)?.integration;
    const rootAbs = resolve(root).replace(/\\/g, "/");
    const absOf = (dir: string): string =>
      (isAbsolute(dir) ? dir : resolve(rootAbs, dir)).replace(/\\/g, "/");
    const declaredDs = watchedDsRoot ?? integration?.dsRoot;
    if (declaredDs !== undefined && importerPath.startsWith(`${absOf(declaredDs)}/`)) {
      return "ds";
    }
    if (!importerPath.startsWith(`${rootAbs}/`) || importerPath.includes("/node_modules/")) {
      return "outside";
    }
    if (
      importerPath.startsWith(`${rootAbs}/${PROJECT_DIR}/`) ||
      importerPath.startsWith(`${rootAbs}/lib/primitives/`) ||
      (includeComponents && importerPath.startsWith(`${rootAbs}/lib/components/`))
    ) {
      return "ds";
    }
    const declaredDirs = [
      integration?.primitivesDir,
      ...(integration?.primitivesDirs ?? []),
      ...(includeComponents
        ? [integration?.componentsDir, ...(integration?.componentsDirs ?? [])]
        : []),
    ].filter((d): d is string => d !== undefined);
    if (declaredDirs.some((d) => importerPath.startsWith(`${absOf(d)}/`))) return "ds";
    return "host";
  };

  /** The authorship helpers the runtime root re-exports for DS authors. */
  const AUTHORSHIP_NAMES: ReadonlySet<string> = new Set([
    "definePrimitive",
    "defineSlotPrimitive",
    "compilePrimitive",
    "compileSlotPrimitive",
  ]);

  /**
   * The authorship name a host file imports from the runtime root, if any.
   * Named imports only — the root is both-zone for style helpers, so the
   * boundary keys on the imported names.
   */
  const authorshipImportIn = (importerPath: string): string | undefined => {
    let raw: string;
    try {
      raw = readFileSync(importerPath, "utf8");
    } catch {
      return undefined;
    }
    // Snippets and prose quote imports inside templates and comments;
    // only real import statements count.
    const text = raw
      .replace(/`(?:\\.|[^`\\])*`/g, "``")
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/\/\/.*$/gm, "");
    for (const match of text.matchAll(
      /import\s+(?:type\s+)?\{([^}]*)\}\s*from\s*["']@spinjs\/runtime["']/g,
    )) {
      for (const part of match[1]!.split(",")) {
        const spec = part.trim().replace(/^type\s+/, "");
        const imported = /^([A-Za-z_$][\w$]*)(?:\s+as\s+[A-Za-z_$][\w$]*)?$/.exec(spec)?.[1];
        if (imported !== undefined && AUTHORSHIP_NAMES.has(imported)) return imported;
      }
    }
    return undefined;
  };

  let devServer: DevServer | undefined;

  function moduleNodes(): readonly object[] {
    const server = devServer;
    if (server === undefined) return [];
    return [...server.moduleGraph.urlToModuleMap.values()].flatMap((entry) =>
      entry instanceof Set ? [...entry] : [entry],
    ) as object[];
  }
  const moduleUrl = (node: object): string | undefined => (node as { url?: string }).url;
  // The generated brand tokens, held across generates: rebuilt on start
  // and on theme-file changes, served to `spin/tokens` imports in between.
  let cachedBrandTokens: { js: string; dts: string } | null | undefined;
  let cachedBrandIcons: import("./brand-icons.ts").BrandIcons | null | undefined;

  // Single theme-input read for stylesheet and brand generators, so they never disagree.
  async function loadThemes(): Promise<{
    themes: Record<string, ThemeDocument>;
    palettes: Record<string, ThemeDocument>;
    spacings: Record<string, ThemeDocument>;
    moduleIntegration: SpinIntegration | undefined;
  }> {
    const { loadSpinIntegration, cachedIntegration } = await import("@spinjs/server/project");
    await loadSpinIntegration(root, options.config);
    const loaded = cachedIntegration(root);
    const moduleIntegration =
      loaded !== undefined && (loaded.source === "module" || loaded.source === "explicit")
        ? loaded.integration
        : undefined;
    watchedDsRoot = moduleIntegration?.dsRoot;
    const disk =
      options.themes === undefined
        ? await loadProjectBrand(root)
        : { themes: {}, palettes: {}, spacings: {} };
    await warnForeignFiles(root);
    return {
      themes: options.themes ?? projectThemes({ ...moduleIntegration?.themes }, disk.themes),
      palettes:
        options.themes === undefined ? { ...moduleIntegration?.palettes, ...disk.palettes } : {},
      spacings:
        options.themes === undefined ? { ...moduleIntegration?.spacings, ...disk.spacings } : {},
      moduleIntegration,
    };
  }

  /** Icon size steps: names of the `icon` group's children. */
  function iconSizesOf(tree: TokenTree): readonly string[] {
    const group = (tree as readonly unknown[]).find(
      (node): node is { kind: string; name: string; children?: readonly unknown[] } =>
        typeof node === "object" && node !== null && (node as { name?: unknown }).name === "icon",
    );
    const children = group?.children ?? [];
    return children
      .map((child) => (child as { name?: unknown }).name)
      .filter((name): name is string => typeof name === "string");
  }

  /** Every project theme expanded over its parent and unioned, first brand winning — same inputs/order as the stylesheet. */
  async function mergedProjectTree(): Promise<TokenTree | undefined> {
    const { expandExtends, mergeThemeDocuments, parseTokens } = await import("@spinjs/theme");
    const { themes } = await loadThemes();
    const names = Object.keys(themes);
    if (names.length === 0) return undefined;
    let merged: ThemeDocument = {};
    for (const name of [...names].reverse()) {
      merged = mergeThemeDocuments(merged, expandExtends(themes[name] as ThemeDocument));
    }
    const parsed = parseTokens(merged);
    if (!parsed.ok) {
      console.warn(`[spin] failed to parse merged project tokens: ${parsed.error}`);
      return undefined;
    }
    return parsed.tree;
  }

  /**
   * The browser copy of the generated tokens module: type declarations and
   * annotations stripped, because plugin `load` results reach the browser
   * untransformed in dev (the build pipeline transpiles them either way).
   */
  async function primitivesVirtualModule(): Promise<string> {
    const entries = await projectPrimitiveExports(root);
    return (
      entries
        .map(({ binding, exported, file }) => {
          const specifier =
            file === undefined
              ? "@spinjs/runtime/primitives"
              : resolve(root, file).replace(/\\/g, "/");
          const named = binding === exported ? binding : `${exported} as ${binding}`;
          return `export { ${named} } from ${JSON.stringify(specifier)};`;
        })
        .join("\n") || "export {};"
    );
  }

  // Rebuilds brand token/icon modules and their spin declaration copies in one pass.
  async function refreshBrandTokens(): Promise<void> {
    const { generateTokens } = await import("../theme.ts");
    const { writeBrandFile } = await import("@spinjs/server/project");
    const { resolveBrandIcons, parseLibraryMapping } = await import("./brand-icons.ts");
    const {
      MINIMAL_ICONS: starterDoc,
      PH_ICONS: phDoc,
      TABLER_ICONS: tablerDoc,
    } = await import("./icon-maps.ts");
    const { themes, moduleIntegration } = await loadThemes();
    const tree = await mergedProjectTree();
    if (tree === undefined) {
      cachedBrandTokens = null;
      cachedBrandIcons = null;
      return;
    }
    // dsRoot may be the themes dir itself or the package root containing it.
    const dsRootAbs =
      moduleIntegration?.dsRoot === undefined
        ? undefined
        : isAbsolute(moduleIntegration.dsRoot)
          ? moduleIntegration.dsRoot
          : resolve(root, moduleIntegration.dsRoot);
    const themesDirAbs =
      dsRootAbs === undefined
        ? resolve(root, PROJECT_DIR)
        : basename(dsRootAbs) === PROJECT_DIR
          ? dsRootAbs
          : join(dsRootAbs, PROJECT_DIR);
    const generated = generateTokens(tree);
    const head = generated.split("export const tokens")[0] ?? generated;
    const prefixes = dsPrefixes();
    const tokenModules = prefixes.map((prefix) => `${prefix}/tokens`);
    const dts = tokenModules
      .map((id) => `declare module "${id}" {\n${head}export const tokens: Tokens;\n}\n`)
      .join("");
    cachedBrandTokens = { js: stripTokenTypes(generated), dts };
    await writeBrandFile(themesDirAbs, "tokens.d.ts", dts);
    const starter = starterDoc as BrandIconMap;
    const mappings: Record<string, LibraryMapping> = {};
    const tabler = parseLibraryMapping(tablerDoc);
    mappings[tabler.set] = tabler;
    const ph = parseLibraryMapping(phDoc);
    mappings[ph.set] = ph;
    const sizes = iconSizesOf(tree);
    const icons = await resolveBrandIcons({
      // Brand maps live with the design system (its `<brand>/` dirs under
      // the themes dir); a package DS has no brand dir under the app root.
      themesDir: themesDirAbs,
      brands: Object.keys(themes),
      starter,
      mappings,
      sizes,
      specifierPrefixes: prefixes,
    });
    cachedBrandIcons = icons;
    await writeBrandFile(themesDirAbs, "icons.d.ts", icons.dts);
    await writePackageModeEntries();
  }

  /**
   * Package mode (`specifierPrefix` naming the DS package itself): the
   * tokens/icons/primitives specifiers are plugin virtuals, so bundlers
   * and test runners without this plugin cannot resolve them. Write the
   * same generated modules as physical entries in the DS package and
   * declare them in its exports, so `@scope/ds/tokens` resolves anywhere.
   * Dir mode (`spin/` subpackage) already carries real files.
   */
  /** DS package root + physical-entry dir in package mode; undefined otherwise. */
  function packageModeDirs(): { dsRootAbs: string; entryDir: string } | undefined {
    const prefix = explicitPrefix();
    if (prefix === undefined) return undefined;
    const dsRootRaw = cachedIntegration(root)?.integration.dsRoot;
    if (dsRootRaw === undefined) return undefined;
    const dsRootAbs = isAbsolute(dsRootRaw) ? dsRootRaw : resolve(root, dsRootRaw);
    const manifestPath = join(dsRootAbs, "package.json");
    if (!existsSync(manifestPath)) return undefined;
    try {
      const manifest: unknown = JSON.parse(readFileSync(manifestPath, "utf8"));
      if (!isPlainObject(manifest) || manifest["name"] !== prefix) return undefined;
    } catch {
      return undefined;
    }
    const srcDir = join(dsRootAbs, "src");
    const entryDir = existsSync(srcDir) && statSync(srcDir).isDirectory() ? srcDir : dsRootAbs;
    return { dsRootAbs, entryDir };
  }

  async function writePackageModeEntries(): Promise<void> {
    try {
      const dirs = packageModeDirs();
      if (dirs === undefined) return;
      const { dsRootAbs, entryDir } = dirs;
      const manifestPath = join(dsRootAbs, "package.json");
      const manifestText = readFileSync(manifestPath, "utf8");
      const additions: Record<string, string> = {};
      const writeEntry = (file: string, text: string): void => {
        const target = join(entryDir, file);
        const current = existsSync(target) ? readFileSync(target, "utf8") : undefined;
        if (current !== text) {
          mkdirSync(entryDir, { recursive: true });
          writeFileSync(target, text, "utf8");
          // Generated entries must pass the host repo's format gate:
          // format in place when oxfmt is available, silently skip else.
          try {
            spawnSync("bunx", ["oxfmt", target], { stdio: "ignore", timeout: 10_000 });
          } catch {
            // No formatter reachable; the entry still resolves.
          }
        }
        // Entry filenames are writer-owned in package mode: a stale .ts
        // sibling from an older generation must not shadow the .js entry.
        const staleTs = target.replace(/\.js$/, ".ts");
        if (existsSync(staleTs)) unlinkSync(staleTs);
        additions[`./${file.replace(/\.js$/, "")}`] = `./${toPosix(relative(dsRootAbs, target))}`;
      };
      // Entries are .js: types come from the ambient declarations the
      // refresh already writes beside the themes, so generated internals
      // (dynamic icon calls, the full token tree) stay out of typecheck
      // and the file-size lint — hence the disable header.
      if (cachedBrandTokens?.js !== undefined && cachedBrandTokens.js !== null) {
        writeEntry("tokens.js", `/* eslint-disable */\n${cachedBrandTokens.js}`);
      }
      if (cachedBrandIcons?.js !== undefined && cachedBrandIcons.js !== null) {
        writeEntry("icons.js", `/* eslint-disable */\n${cachedBrandIcons.js}`);
      }
      const primEntries = await projectPrimitiveExports(root);
      const primLines: string[] = [];
      let primPortable = true;
      for (const { binding, exported, file } of primEntries) {
        const named = binding === exported ? binding : `${exported} as ${binding}`;
        if (file === undefined) {
          primLines.push(`export { ${named} } from "@spinjs/runtime/primitives";`);
        } else {
          const abs = resolve(root, file);
          if (!abs.startsWith(`${dsRootAbs}/`)) {
            primPortable = false;
            break;
          }
          const rel = `./${toPosix(relative(entryDir, abs))}`;
          primLines.push(`export { ${named} } from ${JSON.stringify(rel)};`);
        }
      }
      if (primPortable && primLines.length > 0) {
        writeEntry(
          "primitives.js",
          `// Generated by spin. Do not edit.\n${primLines.join("\n")}\n`,
        );
      }
      if (Object.keys(additions).length > 0) {
        const merged = mergePackageExports(manifestText, additions);
        if (merged !== manifestText) writeFileSync(manifestPath, merged, "utf8");
      }
    } catch (err) {
      console.warn(
        `[spin] package-mode entries not written: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  }

  /** Make importers re-read the regenerated tokens module. */
  function invalidateBrandTokens(): void {
    const server = devServer;
    if (server === undefined) return;
    for (const node of moduleNodes()) {
      const url = moduleUrl(node)?.split("?")[0];
      const clean = url?.startsWith("\0") === true ? url.slice(1) : url;
      if (clean === "/__spin_tokens.ts" || clean === "/__spin_icons.ts") {
        server.moduleGraph.invalidateModule(node);
      }
    }
  }

  async function generate(): Promise<string> {
    const { themes, palettes, spacings, moduleIntegration } = await loadThemes();
    noteDiskDocuments(themes);
    const include = moduleIntegration?.include;
    const scopeConfig = { include };
    const declaredComponentsDir = moduleIntegration?.componentsDir ?? COMPONENTS_DIR;
    const componentsDir = (
      isAbsolute(declaredComponentsDir)
        ? relative(root, declaredComponentsDir)
        : declaredComponentsDir
    ).replace(/\\/g, "/");
    const primitiveDirs = await resolveProjectPrimitiveDirs(root);
    const content = options.content ?? {};
    // Gallery fixtures spend selections no project markup needs to carry.
    let machines: string | undefined;
    let primitives: string | undefined;
    let primitiveFixturesDir: string | undefined;
    if (import.meta.url.startsWith("file:")) {
      const { createRequire } = await import("node:module");
      const { dirname } = await import("node:path");
      const req = createRequire(import.meta.url);
      const tryResolveDir = (spec: string): string | undefined => {
        try {
          return dirname(req.resolve(spec));
        } catch {
          return undefined;
        }
      };
      machines = tryResolveDir("@spinjs/runtime");
      // The "." entry resolves to src/primitives/index.ts, so its dirname
      // is the definitions dir; fixtures sit beside it under src/fixtures
      // and resolve through their own subpath entry.
      primitives = tryResolveDir("@spinjs/primitives");
      primitiveFixturesDir = tryResolveDir("@spinjs/primitives/fixtures");
    }
    const gallery = options.examples === true;
    // Fixtures/definitions are gallery content: admitting them in every app
    // bloats the sheet and pollutes governed scope (strict budget tests).
    // Gallery apps (reference, docs, studio preview) opt in with examples.
    const primitiveRoots = gallery
      ? [
          ...(primitiveFixturesDir !== undefined
            ? [`${primitiveFixturesDir.replace(/\/+$/, "")}`]
            : []),
          ...(primitives !== undefined ? [`${primitives.replace(/\/+$/, "")}`] : []),
        ]
      : [];
    const internal = [
      ...(gallery && primitiveFixturesDir !== undefined
        ? [`${primitiveFixturesDir}/*.examples.{ts,js}`]
        : []),
      ...(gallery && primitives !== undefined ? [`${primitives}/*.primitive.ts`] : []),
      ...(machines !== undefined && gallery
        ? [`${machines}/*/examples/*.spin`, `${machines}/index.{ts,js}`]
        : []),
    ];
    const governedDirs = [
      ...new Set(
        [
          ...(moduleIntegration?.componentsDirs ?? [componentsDir]),
          ...primitiveDirs,
          ...(existsSync(join(root, "lib", "components")) ? ["lib/components"] : []),
        ]
          .map((raw) => {
            const value = raw.replace(/\\/g, "/").replace(/\/+$/, "");
            return (
              isAbsolute(value) || /^[A-Za-z]:\//.test(value)
                ? relative(root, value)
                : value.replace(/^\.\//, "")
            ).replace(/\\/g, "/");
          })
          .filter((dir) => dir !== "" && dir !== "."),
      ),
    ];
    const filesystem = [
      ...internal,
      ...(content.filesystem ?? []),
      `${componentsDir}/**/*.{spin,ts,tsx}`,
      ...governedDirs.map((dir) => `${dir}/**/*.{spin,ts,tsx}`),
    ];
    const rootPosix = root
      .replace(/\\/g, "/")
      .replace(/\/$/, "")
      .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const dsPrefix = governedDirs
      .filter((dir) => !dir.startsWith(".."))
      .map((dir) => dir.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
      .join("|");
    const configExclude = splitIncludeGlobs(include)
      .negatives.flatMap(expandBraces)
      .map(
        (glob) =>
          new RegExp(
            `^${dsPrefix === "" ? "" : `(?!${rootPosix}/(?:${dsPrefix})(/|$))`}${rootPosix}/${globToRegExp(glob).source.slice(1)}`,
          ),
      );
    const scanInclude =
      content.pipeline?.include && content.pipeline.include.length > 0
        ? [...content.pipeline.include, /\.spin($|\?)/, /\.html($|\?)/]
        : [];
    // Package-mode generated entries are build output, not authored
    // content: scanning them would recipe-proof their dynamic internals.
    const scanExclude = [...(content.pipeline?.exclude ?? []), ...configExclude];
    const pkgDirs = packageModeDirs();
    if (pkgDirs !== undefined) {
      const entryPosix = toPosix(pkgDirs.entryDir).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      scanExclude.push(new RegExp(`^${entryPosix}/(tokens|icons|primitives)\\.(ts|js)$`));
    }
    cachedFiles ??= await scanContent(
      {
        ...content,
        filesystem,
        pipeline: { ...content.pipeline, include: scanInclude, exclude: scanExclude },
      },
      root,
      content.filesystem === undefined,
    );

    // `include` narrows governance to migrated paths; integration component
    // and primitive trees are governed regardless of app scope.
    const governed = (rel: string): boolean => {
      if (rel.startsWith("..")) return true;
      if (isSpinScopedPath(rel, scopeConfig)) return true;
      return governedDirs.some((dir) => rel === dir || rel.startsWith(`${dir}/`));
    };
    const governedFiles: ContentMap = new Map();
    const recipesFiles: Record<string, string> = {};
    const order = new Map(primitiveDirs.map((dir, index) => [dir, index]));
    const definitions: { order: number; file: string; source: string }[] = [];
    // Snapshot: awaits below yield to watch events that null the cache.
    const files = cachedFiles;
    for (const [path, text] of files) {
      const rel = relPosix(root, path);
      const isGoverned = governed(rel);
      if (isGoverned) {
        if (path.endsWith(".spin")) {
          const style = extractStyle(text);
          if (style !== null) {
            throw new Error(
              `${rel}:${style.startLine}: <style> blocks are banned in .spin components — style parts via s.Part({...}) bags instead`,
            );
          }
        }
        governedFiles.set(path, text);
      }
      if (!isGoverned && !primitiveRoots.some((dir) => toPosix(path).startsWith(`${dir}/`))) {
        continue;
      }
      const priority = path.endsWith(".primitive.ts") ? order.get(dirname(path)) : undefined;
      if (priority === undefined) recipesFiles[rel] = text;
      else definitions.push({ order: priority, file: rel, source: text });
    }
    // Alias resolution runs ahead of resolveId, so the specifier guard
    // also scans governed content: base-theme tokens (ds/host) and
    // shipped primitives (host) fail loud here even when aliased.
    const specifierViolations: string[] = [];
    for (const [path, text] of files) {
      const rel = relPosix(root, path);
      if (!governed(rel)) continue;
      const zone = zoneOf(path, true);
      if (zone !== "ds" && zone !== "host") continue;
      for (const match of text.matchAll(
        /(?:from\s*|import\s*)["'](@spinjs\/theme\/tokens|@spinjs\/runtime\/primitives)["']/g,
      )) {
        const specifier = match[1]!;
        if (specifier === "@spinjs/theme/tokens") {
          specifierViolations.push(
            `[spin] ${rel} imports tokens from "@spinjs/theme/tokens" (the base theme). Tokens belong to your brand: import them from "${primaryPrefix()}/tokens" instead.`,
          );
        } else if (zone === "host") {
          specifierViolations.push(
            `[spin] ${rel} imports Spin's primitives directly. Primitives are owned by your design system: import them from "${primaryPrefix()}/primitives" instead.`,
          );
        }
      }
    }
    if (specifierViolations.length > 0) {
      const shown = [...new Set(specifierViolations)].slice(0, 20);
      if (specifierViolations.length > shown.length) {
        shown.push(`…and ${specifierViolations.length - shown.length} more.`);
      }
      throw new Error(shown.join("\n"));
    }
    await checkStrictClasses({
      files: governedFiles,
      themes,
      strict: options.strictClasses,
      envMode,
      root,
      report: (message) => console.warn(message),
    });
    // The last definition wins, regardless of the order the glob walker returned files.
    definitions.sort(
      (a, b) => a.order - b.order || (a.file < b.file ? -1 : a.file > b.file ? 1 : 0),
    );
    for (const { file, source } of definitions) recipesFiles[file] = source;
    if (cachedBrandIcons === undefined) await refreshBrandTokens();
    const recipes = compileRecipesSheet({
      files: recipesFiles,
      themes,
      emitReset: true,
      specifierPrefix: dsPrefixes(),
      cache: recipesCache,
      ...(cachedBrandIcons === null || cachedBrandIcons === undefined
        ? {}
        : { icons: cachedBrandIcons.resolver }),
    });
    throwOrReportRecipes(recipes.diagnostics, {
      strict: options.strictClasses,
      envMode,
      report: (message) => console.warn(message),
    });
    // Facet CSS the recipes engine does not emit: `[data-palette]` and
    // `[data-spacing]` custom properties, appended inside the theme layer
    // after the theme blocks so a palette's ink wins ties over the base
    // theme — the order main's preset kept. Unparseable facets are skipped
    // (shape-checked on load; a half-written file must not cost the app).
    let facetCss = "";
    if (Object.keys(palettes).length > 0 || Object.keys(spacings).length > 0) {
      const { expandExtends, generateThemeCss, parseTokens, themeModes } =
        await import("@spinjs/theme");
      const trees = (docs: Record<string, ThemeDocument>): Record<string, TokenTree> =>
        Object.fromEntries(
          Object.entries(docs).flatMap(([name, doc]) => {
            const parsed = parseTokens(expandExtends(doc));
            return parsed.ok ? [[name, parsed.tree]] : [];
          }),
        );
      const paletteTrees = trees(palettes);
      const spacingTrees = trees(spacings);
      const facetBody = generateThemeCss(
        {},
        {
          palettes: paletteTrees,
          paletteModes: Object.fromEntries(
            Object.keys(paletteTrees).map((name) => [name, themeModes(palettes[name]!)]),
          ),
          spacings: spacingTrees,
        },
      );
      if (facetBody.length > 0) facetCss = `@layer theme{${facetBody}}`;
    }
    return recipes.css + facetCss;
  }

  /** The JSON the generator reads: the configured themes tree. */
  function isProjectJson(path: string): boolean {
    const rel = relPosix(root, path);
    if (rel === ".." || rel.startsWith("../") || isAbsolute(rel)) return false;
    const themesDir = PROJECT_DIR;
    return rel === themesDir || rel.startsWith(`${themesDir}/`);
  }

  /** Make the browser re-import the regenerated sheet. */
  function invalidateStylesheet(): void {
    const server = devServer;
    if (server === undefined) return;
    const modules = moduleNodes().filter((node) => moduleUrl(node)?.split("?")[0] === VIRTUAL_ID);
    for (const node of modules) server.moduleGraph.invalidateModule(node);
    if (modules.some((node) => moduleUrl(node) === VIRTUAL_ID)) {
      server.ws.send({
        type: "update",
        updates: [
          {
            // A `js-update`: vite 8 swaps a `<link>` for anything else,
            // but this module injects its sheet from JS, so only a
            // re-import re-runs `updateStyle` with the regenerated sheet.
            type: "js-update",
            path: VIRTUAL_ID,
            acceptedPath: VIRTUAL_ID,
            timestamp: Date.now(),
          },
        ],
      });
    } else {
      server.ws.send({ type: "full-reload", path: "*" });
    }
  }

  return {
    name: "spin",
    enforce: "pre",
    async buildStart() {
      cachedFiles = null;
      cachedBrandTokens = undefined;
      cachedBrandIcons = undefined;
      await refreshBrandTokens();
    },
    watchChange(id: string) {
      const path = (id.split("?")[0] ?? id).replace(/\\/g, "/");
      if (path.includes("/node_modules/")) return;
      // Generated files never trigger: the brand-types write would
      // otherwise refresh itself in a loop.
      if (path.endsWith("/tokens.d.ts") || path.endsWith("/icons.d.ts")) return;
      const roots = [join(root, PROJECT_DIR).replace(/\\/g, "/")];
      const dsRoot = watchedDsRoot ?? cachedIntegration(root)?.integration.dsRoot;
      if (dsRoot !== undefined) {
        const dir = (isAbsolute(dsRoot) ? dsRoot : resolve(root, dsRoot)).replace(/\\/g, "/");
        if (!dir.includes("/node_modules/")) roots.push(dir);
      }
      const integrationChange =
        roots.some((dir) => path.startsWith(`${dir}/`)) ||
        /(^|\/)spin\.(ts|mts|js|mjs)$/.test(path);
      const themeChange = path.endsWith(".json") && isProjectJson(path);
      if (
        path.endsWith(".css") ||
        isProjectSource(path) ||
        cachedFiles?.has(path) ||
        integrationChange ||
        themeChange
      ) {
        cachedFiles = null;
        if (integrationChange) clearIntegrationCache(root);
        if (themeChange || integrationChange) {
          cachedBrandTokens = undefined;
          cachedBrandIcons = undefined;
          void refreshBrandTokens()
            .then(() => invalidateBrandTokens())
            .catch((err: unknown) => {
              console.error("[spin] failed to refresh brand tokens", err);
            });
        }
        invalidateStylesheet();
        if (path.endsWith(".primitive.ts") || /\/primitives\/index\.[tj]s$/.test(path)) {
          const server = devServer;
          if (server !== undefined) {
            for (const node of moduleNodes()) {
              if (moduleUrl(node)?.includes("/__spin_primitives.ts")) {
                server.moduleGraph.invalidateModule(node);
              }
            }
          }
          devServer?.ws.send({ type: "full-reload", path: "*" });
        }
      }
    },
    resolveId(id: string, importer?: string) {
      // Zone boundary, resolved here so every bundler enforces it the same
      // way: shipped primitives, machine authoring, and primitive
      // authorship are design-system-facing. App (host-zone) code imports
      // the finished DS surface (`<prefix>/primitives`, components,
      // tokens), never Spin's authoring entries directly — a direct
      // import is a design-ownership error, caught at build with the
      // remedy in the message, never silently bundled.
      if (importer !== undefined && !importer.startsWith("\0")) {
        const importerPath = importer.split("?")[0]!.replace(/\\/g, "/");
        const isPrimitivesId =
          id === "@spinjs/runtime/primitives" ||
          id.startsWith("@spinjs/runtime/primitives?") ||
          id === "@spinjs/primitives" ||
          id.startsWith("@spinjs/primitives/");
        if (isPrimitivesId && zoneOf(importerPath, false) === "host") {
          throw new Error(
            `[spin] ${importerPath} imports Spin's primitives directly. Primitives are owned by your design system: import them from "${primaryPrefix()}/primitives" (your design system), or declare them in spin/primitives/ (co-located) or lib/primitives/ (app) instead.`,
          );
        }
        const isFsmId = id === "@spinjs/runtime/fsm" || id.startsWith("@spinjs/runtime/fsm?");
        if (isFsmId && zoneOf(importerPath, true) === "host") {
          throw new Error(
            `[spin] ${importerPath} imports the machine factory directly. Machine authoring is design-system work: author machines in your design system (spin/components/, lib/components/, or your DS package); host code consumes the finished components.`,
          );
        }
        if (id === "@spinjs/runtime" && zoneOf(importerPath, true) === "host") {
          const hit = authorshipImportIn(importerPath);
          if (hit !== undefined) {
            throw new Error(
              `[spin] ${importerPath} imports ${hit} from "@spinjs/runtime". Primitive authorship is design-system work: define primitives in your design system (spin/primitives/ co-located, lib/primitives/ in-app, or your DS package) and import the finished primitives from "${primaryPrefix()}/primitives".`,
            );
          }
        }
        // Base-theme tokens are the compiler's input, not project code:
        // in ds/host zones the brand namespace is the only spelling, so
        // the closed vocabulary actually closes. (Shipped primitives in
        // the ds zone stay legal: the DS index republishes them.)
        const zone = zoneOf(importerPath, true);
        if (id === "@spinjs/theme/tokens" && (zone === "ds" || zone === "host")) {
          throw new Error(
            `[spin] ${importerPath} imports tokens from "@spinjs/theme/tokens" (the base theme). Tokens belong to your brand: import them from "${primaryPrefix()}/tokens" instead.`,
          );
        }
      }
      const prefixes = dsPrefixes();
      if (prefixes.some((prefix) => id === `${prefix}/tokens`)) return VIRTUAL_TOKENS;
      if (prefixes.some((prefix) => id === `${prefix}/icons`)) return VIRTUAL_ICONS;
      if (prefixes.some((prefix) => id === `${prefix}/primitives`)) return VIRTUAL_PRIMITIVES;
      if (id === "/__spin/preview-entry.ts") return VIRTUAL_PREVIEW;
      if (prefixes.some((prefix) => id === `${prefix}/styles.css`)) {
        return VIRTUAL_ID;
      }
      // A stale client may still ask for the bare URL: claim both shapes.
      const cleanId = (id.startsWith("\0") ? id.slice(1) : id).split("?")[0] ?? id;
      if (cleanId === "/__spin_tokens.ts") return VIRTUAL_TOKENS;
      if (cleanId === "/__spin_icons.ts") return VIRTUAL_ICONS;
      if (cleanId === "/__spin_primitives.ts") return VIRTUAL_PRIMITIVES;
      if (cleanId === "/__spin/preview-entry.ts") return VIRTUAL_PREVIEW;
      if (cleanId === VIRTUAL_ID) return VIRTUAL_ID;
      if (cleanId.endsWith("/styles.css") || cleanId === "styles.css") {
        const baseDir =
          importer !== undefined && !importer.startsWith("\0") ? dirname(importer) : root;
        const entryFile = resolve(root, PROJECT_DIR, "styles.css");
        if (resolve(baseDir, cleanId) === entryFile) return VIRTUAL_ID;
      }
      return null;
    },
    async load(id: string) {
      const cleanId =
        (id.startsWith("\0") ? id.slice(1) : id).replace(/^\/@id\/__x00__/, "").split("?")[0] ?? id;
      if (id === VIRTUAL_ID || cleanId === VIRTUAL_ID) return generate();
      if (id === VIRTUAL_TOKENS || cleanId === "/__spin_tokens.ts") {
        if (cachedBrandTokens === undefined) await refreshBrandTokens();
        return cachedBrandTokens?.js ?? null;
      }
      if (id === VIRTUAL_PRIMITIVES || cleanId === "/__spin_primitives.ts") {
        return primitivesVirtualModule();
      }
      if (id === VIRTUAL_PREVIEW || cleanId === "/__spin_preview_entry.ts") {
        return previewEntrySource(options.componentsStage === true, primaryPrefix());
      }
      if (id === VIRTUAL_ICONS || cleanId === "/__spin_icons.ts") {
        if (cachedBrandIcons === undefined) await refreshBrandTokens();
        return cachedBrandIcons?.js ?? null;
      }
      if (
        cleanId.endsWith(".css") &&
        !cleanId.includes("/node_modules/") &&
        !cleanId.startsWith("\0") &&
        options.strictClasses !== false
      ) {
        const rel = relative(root, cleanId).replace(/\\/g, "/");
        if (!rel.startsWith("..")) {
          const scope = { include: cachedIntegration(root)?.integration.include };
          if (isSpinScopedPath(rel, scope)) {
            throw new Error(
              `[spin] raw CSS file "${rel}" cannot be imported directly — style through typed calls, or narrow "include" in spin.ts`,
            );
          }
        }
      }
      return null;
    },
    vite: {
      // The toolchain carries its own specifier table: the app graph is
      // bundled by rolldown, which does not read the Deno import maps the
      // packages live in, and this is the bridge — declared here, so no
      // app maintains a copy that drifts. The `fs.allow` entries keep the
      // dev server able to read the workspace and the two virtual URLs
      // the stylesheet serves under.
      async config() {
        const aliases = await spinAliases();
        // Invariant: identity alias ahead of the table, so recipes resolve through the components stage.
        const stage = {
          find: /^(@spinjs\/runtime\/.+\.spin|spin\/components\/.+\.spin|lib\/components\/.+\.spin)$/,
          replacement: "$1",
        };
        return {
          resolve: { alias: [stage, ...aliases] },
          optimizeDeps: {
            exclude: [
              COMPONENTS_DIR,
              ...dsPrefixes().map((prefix) => `${prefix}/components`),
              "@spinjs/runtime/examples",
            ],
            entries: ["index.html", "src/**/*.{ts,tsx}"],
          },
          server: {
            fs: {
              allow: [await spinWorkspaceRoot(), "/__spin.css"],
            },
          },
        };
      },
      configResolved(config: { root: string; command: string }) {
        root = config.root;
        envMode = config.command === "serve" ? "dev" : "build";
      },
      // Invariant: dev only — `transformIndexHtml` also runs in build.
      transformIndexHtml(html) {
        if (envMode !== "dev") return html;
        if (options.studio === false || options.launcher === false) return html;
        // No studio bundle to load means no launcher: an injected overlay
        // would only frame a 404. configureServer decides before any request.
        if (!studioServable) return html;
        const { sideRoot, rpcBase } = studioPaths(options.apiBase);
        return html.replace(
          "</body>",
          `<script type="module">
import { spinOverlay } from "${sideRoot}/overlay.js";
spinOverlay("${rpcBase}"${
            options.studioUrl === undefined ? "" : `, ${JSON.stringify(options.studioUrl)}`
          });
</script>
</body>`,
        );
      },
    },
    // Root hook: unplugin forwards it to vite untouched (the `vite:` conversion drops it).
    async configureServer(server: DevServer) {
      devServer = server;
      // Invariant: preview middleware registered before the API mount claims `/__spin/*`.
      const { sideRoot, rpcBase } = studioPaths(options.apiBase);
      if (options.studio !== false)
        server.middlewares?.use((req, res, next) => {
          const pathname = (req.url ?? "").split("?")[0];
          if (pathname !== `${sideRoot}/preview` && pathname !== `${sideRoot}/preview/`)
            return next();
          res.statusCode = 200;
          res.setHeader("content-type", "text/html; charset=utf-8");
          res.end(PREVIEW_HTML);
        });
      const stop = onOverlayChange(invalidateStylesheet);
      server.httpServer?.once("close", () => {
        stop();
        devServer = undefined;
      });
      // `options.mount` overrides the automatic mount at the resolved root.
      if (options.studio !== false) {
        const { defaultStudioDir, mountSpinApp } = await import("@spinjs/dev/api");
        studioServable = options.studioUrl !== undefined || defaultStudioDir() !== undefined;
        (options.mount ?? mountSpinApp(root, { base: rpcBase }))({ server, root });
      }
    },
  };
}
