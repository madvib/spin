import { createGenerator, type Preset } from "@unocss/core";
import { type UnpluginOptions } from "unplugin";
import { defaultIconsPreset } from "./icons-preset.ts";
import { compileRecipesSheet, throwOrReportRecipes } from "./recipes-sheet.ts";
import { createProjectCache } from "@spinjs/spinnaret";
import { spinAliases, spinWorkspaceRoot } from "./workspace-aliases.ts";
import { basename, dirname, isAbsolute, join, relative, resolve } from "node:path";
import { readdir } from "node:fs/promises";
import { type ContentMap, checkStrictClasses, joinContent, scanContent } from "@spinjs/build";
import {
  PRIMITIVE_SHEETS,
  spinPreset,
  transformSheetToClassMode,
  validatePrimitiveOwnership,
  type PrimitiveStyleSource,
} from "@spinjs/preset";
import { extractStyle } from "@spinjs/components/runtime";
import {
  cachedIntegration,
  clearIntegrationCache,
  PROJECT_DIR,
  PRIMITIVES_DIR,
  expandBraces,
  globToRegExp,
  isProjectSource,
  isSpinScopedPath,
  loadProjectBrand,
  noteDiskDocuments,
  onOverlayChange,
  parseStylesEntry,
  readPrimitiveSheet,
  readStylesEntry,
  resolveThemes,
  splitIncludeGlobs,
} from "@spinjs/server/project";
import {
  catalogUtilities,
  type SpinPluginOptions,
  projectShortcuts,
  projectThemes,
  warnForeignFiles,
} from "./project-sources.ts";

/**
 * The slice of a dev server the overlay lifecycle touches. Structural, so
 * `@spinjs/preset` keeps no bundler dependency and the hook stays portable
 * across unplugin's targets.
 */
export interface DevServer {
  moduleGraph: {
    urlToModuleMap: Map<string, unknown>;
    invalidateModule: (mod: object) => void;
  };
  ws: { send: (payload: object) => void };
  httpServer?: { once: (event: string, fn: () => void) => void } | null;
}

/**
 * The id `load` answers to.
 *
 * A path, not unplugin's `\0` marker: the framework wrapper strips the
 * marker off whatever `resolveId` returns, so a marker here comes back out
 * as the id the app wrote and `load` never sees the string it checks for.
 * A path also keeps the `.css` extension that tells vite to serve the
 * result as a stylesheet rather than a script.
 */
const VIRTUAL_ID = "/__uno.css";

function studioPaths(apiBase: string | undefined): {
  readonly sideRoot: string;
  readonly rpcBase: `/${string}`;
} {
  const raw = (apiBase ?? "/__spin").replace(/\/rpc$/, "").replace(/\/$/, "") || "/__spin";
  const sideRoot = raw.startsWith("/") ? raw : `/${raw}`;
  return { sideRoot, rpcBase: `${sideRoot}/rpc` as `/${string}` };
}

/**
 * The plugin that replaces `@unocss/vite` in a spin app.
 *
 * It owns the whole chain — globs, generation, and later the dev server —
 * so there is no `uno.config.ts` in a spin app and nothing to keep in sync.
 * `spin()` composes the preset itself; a consumer only names themes,
 * content, and any extra presets such as icons.
 */

type StylesheetStage = UnpluginOptions & {
  /** Vite dev-server lifecycle: unplugin forwards this root hook to vite untouched. Async so the mount's dynamic import settles before serving. */
  configureServer?: (server: DevServer) => void | Promise<void>;
};

export function spinStylesheetStage(options: SpinPluginOptions = {}): StylesheetStage {
  // `configResolved` sets this before anything generates; the default only
  // covers non-vite hosts.
  let root = process.cwd();
  let envMode: "dev" | "build" = "build";
  // The walk is the expensive half and content changes rarely, so the scan
  // is cached and the stylesheet regenerates from it. An overlay change
  // regenerates from the same scan — the content is unchanged, the theme
  // documents behind the rules are not. Watched disk edits clear it first.
  let cachedFiles: ContentMap | null = null;
  let cachedSources: string | null = null;
  // The recipes compile memory, held across generates: an HMR recompile
  // rescans what changed and reuses the rest.
  const recipesCache = createProjectCache();
  // The default icons preset, built once and shared across generates: the
  // collections are parsed lazily per glyph, so holding one instance costs
  // a handful of file lookups rather than five parsed datasets.
  let cachedIcons: Preset | null | undefined;
  let watchedDsRoot: string | undefined;

  // The dev server exists only while vite serves; both overlay writes and
  // disk changes funnel through it to refresh the generated module.
  let devServer: DevServer | undefined;

  async function generate(): Promise<string> {
    if ("classless" in options) {
      throw new Error(
        "spin.vite: `classless` was removed — use `spin/styles.css` and import `@spinjs/dev/primitives/class.css` for class-based opt-in.",
      );
    }
    // The project's integration: an explicit object or module path, an
    // auto-discovered `spin.ts`, or the embedded `spin/` conventions. It is
    // the one source of the design system's directories and documents;
    // explicit `themes` and `shortcuts` options win when provided.
    const { loadSpinIntegration, cachedIntegration } = await import("@spinjs/server/project");
    await loadSpinIntegration(root, options.config);
    const loaded = cachedIntegration(root);
    const moduleIntegration =
      loaded !== undefined && (loaded.source === "module" || loaded.source === "explicit")
        ? loaded.integration
        : undefined;
    watchedDsRoot = moduleIntegration?.dsRoot;
    // No `themes` option means the project's own: the design system layer,
    // forked by the brand directory at its root. Reading disk on every
    // generate is cheap — a handful of small files — and means a theme
    // forked while the server is running is live on the next generate
    // rather than needing a restart.
    const disk =
      options.themes === undefined
        ? await loadProjectBrand(root)
        : { themes: {}, palettes: {}, spacings: {} };
    await warnForeignFiles(root);
    const shortcuts = await projectShortcuts(root, options.shortcuts, moduleIntegration?.shortcuts);
    const themes = options.themes ?? projectThemes({ ...moduleIntegration?.themes }, disk.themes);
    const palettes =
      options.themes === undefined ? { ...moduleIntegration?.palettes, ...disk.palettes } : {};
    const spacings =
      options.themes === undefined ? { ...moduleIntegration?.spacings, ...disk.spacings } : {};
    noteDiskDocuments(themes);
    // The walk is expensive and content changes rarely, so the scan is
    // cached and the stylesheet regenerates from it. An overlay change
    // regenerates from the same scan — the content is unchanged, the
    // theme documents behind the rules do not change.
    const include = moduleIntegration?.include;
    const scopeConfig = { include };
    const declaredComponentsDir = moduleIntegration?.componentsDir ?? "spin/components";
    const componentsDir = (
      isAbsolute(declaredComponentsDir)
        ? relative(root, declaredComponentsDir)
        : declaredComponentsDir
    ).replace(/\\/g, "/");
    const localPrimitivesDir =
      moduleIntegration?.primitivesDir ?? join(PROJECT_DIR, PRIMITIVES_DIR);
    const content = options.content ?? {};
    // Machine example templates and the component catalog name glyphs and
    // utilities no app markup spends, so they are content only for gallery
    // apps (`examples: true`). Project copies and app sources carry the
    // vocabulary everywhere else.
    let machines: string | undefined;
    let preset: string | undefined;
    if (import.meta.url.startsWith("file:")) {
      const { createRequire } = await import("node:module");
      const { dirname } = await import("node:path");
      const { fileURLToPath } = await import("node:url");
      const req = createRequire(import.meta.url);
      const tryResolveDir = (spec: string): string | undefined => {
        try {
          return dirname(req.resolve(spec));
        } catch {
          return undefined;
        }
      };
      machines = tryResolveDir("@spinjs/components");
      preset =
        tryResolveDir("@spinjs/preset") ??
        fileURLToPath(new URL("../_internal/preset", import.meta.url));
    }
    const gallery = options.examples === true;
    const internal = [
      ...(preset !== undefined && gallery
        ? [
            `${preset}/rules/primitives/*.examples.{ts,js}`,
            `${preset}/rules/primitives/categories.{ts,js}`,
          ]
        : []),
      ...(machines !== undefined && gallery
        ? [`${machines}/*/examples/*.spin`, `${machines}/index.{ts,js}`]
        : []),
    ];
    const governedDirs = [
      ...new Set(
        [
          ...(moduleIntegration?.componentsDirs ?? [componentsDir]),
          ...(moduleIntegration?.primitivesDirs ?? []),
          localPrimitivesDir,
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
    const scanExclude = [...(content.pipeline?.exclude ?? []), ...configExclude];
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
    const primitiveSources = new Map<string, PrimitiveStyleSource>();
    const primitiveStyles: PrimitiveStyleSource[] = [];
    const localPrimitiveRoots = new Set<string>();
    const addPrimitive = (name: string, css: string): void => {
      primitiveSources.set(name, { root: name, css });
    };
    const loadedSheets = new Map<string, string>();
    async function addLocalSheet(dir: string, file: string): Promise<void> {
      const path = join(dir, file);
      const name = basename(file, ".css");
      let css = loadedSheets.get(path);
      if (css === undefined) {
        const label = relative(root, path).replace(/\\/g, "/");
        try {
          css = await readPrimitiveSheet(dir, file);
        } catch (error) {
          throw new Error(`${label}: ${error instanceof Error ? error.message : String(error)}`, {
            cause: error,
          });
        }
        const [issue] = validatePrimitiveOwnership(name, css, PRIMITIVE_SHEETS);
        if (issue !== undefined) throw new Error(`${label}: ${issue.message}`);
        loadedSheets.set(path, css);
      }
      if (css.trim().length === 0) return;
      addPrimitive(name, css);
      localPrimitiveRoots.add(name);
    }
    const files = cachedFiles;
    for (const [path, text] of files) {
      const rel = relative(root, path).replace(/\\/g, "/");
      if (!governed(rel)) continue;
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
    let presetPrimitives: string[] | boolean | undefined;
    let presetPrimitiveMode: "tag" | "class" | undefined;
    let omitLayers: readonly ("reset" | "theme")[] | undefined;
    let emitUtilities = true;
    const entryDir = PROJECT_DIR;
    const localStylesEntry = await readStylesEntry(root, undefined, entryDir);
    const stylesEntry =
      localStylesEntry ?? (await readStylesEntry(root, moduleIntegration?.stylesFile, entryDir));
    const stylesLabel =
      stylesEntry === null
        ? `${entryDir}/styles.css`
        : relative(root, stylesEntry.path).replace(/\\/g, "/");
    const primitiveDirs = [
      ...(moduleIntegration?.primitivesDirs ?? []),
      ...(moduleIntegration?.primitivesDir === undefined ? [] : [moduleIntegration.primitivesDir]),
      localPrimitivesDir,
    ];
    const seenPrimitiveDirs = new Set<string>();
    for (const raw of primitiveDirs) {
      const dir = isAbsolute(raw) ? raw : join(root, raw);
      const key = resolve(dir);
      if (seenPrimitiveDirs.has(key)) continue;
      seenPrimitiveDirs.add(key);
      const primitiveFiles = (await readdir(dir).catch(() => [] as string[]))
        .filter((file) => file.endsWith(".css"))
        .sort();
      for (const file of primitiveFiles) {
        await addLocalSheet(key, file);
      }
    }

    if (stylesEntry !== null) {
      const parsedEntry = parseStylesEntry(stylesEntry.css);
      const omitted: ("reset" | "theme")[] = [];
      if (!parsedEntry.reset) omitted.push("reset");
      if (!parsedEntry.theme) omitted.push("theme");
      omitLayers = omitted;
      emitUtilities = parsedEntry.utilities;
      if (parsedEntry.unknownImports.length > 0) {
        throw new Error(
          `${stylesLabel}: unsupported @import "${parsedEntry.unknownImports[0]}" — only @spinjs/dev/* stylesheets and local ./primitives/*.css sheets are allowed`,
        );
      }
      if (parsedEntry.extraCss.length > 0) {
        throw new Error(
          `${stylesLabel} is the import manifest — move CSS rules into ${entryDir}/primitives/<name>.css and @import it`,
        );
      }

      const primitivesDir = join(dirname(stylesEntry.path), PRIMITIVES_DIR);
      for (const spec of parsedEntry.localImports) {
        await addLocalSheet(primitivesDir, basename(spec));
      }

      if (
        parsedEntry.primitivesBarrel !== null &&
        (parsedEntry.shippedTag.length > 0 || parsedEntry.shippedClass.length > 0)
      ) {
        throw new Error(
          `${stylesLabel}: a barrel primitives import cannot be combined with per-primitive imports — use either the barrel or named primitive sheets`,
        );
      }
      if (parsedEntry.primitivesBarrel !== null) {
        presetPrimitiveMode = parsedEntry.primitivesBarrel;
      } else if (parsedEntry.shippedTag.length === 0 && parsedEntry.shippedClass.length === 0) {
        presetPrimitives = false;
      } else if (parsedEntry.shippedClass.length === 0) {
        presetPrimitives = [...new Set(parsedEntry.shippedTag)];
      } else if (parsedEntry.shippedTag.length === 0) {
        presetPrimitives = [...new Set(parsedEntry.shippedClass)];
        presetPrimitiveMode = "class";
      } else {
        presetPrimitives = [...new Set(parsedEntry.shippedTag)];
        for (const name of parsedEntry.shippedClass) {
          const shipped = PRIMITIVE_SHEETS[name];
          if (shipped === undefined) {
            throw new Error(`${stylesLabel}: unknown primitive "${name}"`);
          }
          addPrimitive(name, transformSheetToClassMode(shipped.css, name));
        }
      }
    }
    primitiveStyles.push(...primitiveSources.values());
    cachedSources ??= joinContent(governedFiles);
    const safelist = [
      ...(options.safelist === true && emitUtilities
        ? catalogUtilities(resolveThemes(themes))
        : []),
      ...localPrimitiveRoots,
    ];
    // the browser graph stays clean because index.ts carries no `node:`.
    const iconsPreset = defaultIconsPreset(options, cachedIcons);
    cachedIcons = iconsPreset;
    const generator = await createGenerator({
      envMode,
      outputToCssLayers: {
        cssLayerName: (layer) => (layer === "default" ? "utilities" : layer),
      },
      presets: [
        ...(iconsPreset !== null ? [iconsPreset] : []),
        ...(options.presets ?? []),
        spinPreset({
          themes,
          palettes,
          spacings,
          shortcuts,
          primitives: presetPrimitives,
          omitLayers,
          emitUtilities,
          ...(presetPrimitiveMode !== undefined ? { primitiveMode: presetPrimitiveMode } : {}),
          ...(primitiveStyles.length > 0 ? { primitiveStyles } : {}),
          resolveDocuments: resolveThemes,
        }),
      ],
      safelist: safelist.length > 0 ? safelist : undefined,
    });
    const scanned = await generator.generate(cachedSources);
    const shortcutIcons = new Set<string>();
    for (const value of Object.values(shortcuts ?? {})) {
      const parts = typeof value === "string" ? value.split(/\s+/) : Array.isArray(value) ? value : [];
      for (const part of parts) {
        if (typeof part === "string" && part.split(":").at(-1)?.startsWith("i-")) {
          shortcutIcons.add(part);
        }
      }
    }
    const shortcutMatches = shortcutIcons.size === 0
      ? new Set<string>()
      : (await generator.generate(shortcutIcons)).matched;
    const strictFiles: ContentMap = new Map();
    for (const [path, text] of cachedFiles) {
      const rel = relative(root, path).replace(/\\/g, "/");
      if (!governed(rel)) continue;
      strictFiles.set(path, text);
    }
    await checkStrictClasses({
      files: strictFiles,
      matched: new Set([...scanned.matched, ...shortcutMatches]),
      themes,
      shortcuts,
      strict: options.strictClasses,
      envMode,
      root,
      report: (message) => console.warn(message),
    });
    const recipesFiles: Record<string, string> = {};
    for (const [path, text] of cachedFiles) {
      const rel = relative(root, path).replace(/\\/g, "/");
      if (!governed(rel)) continue;
      recipesFiles[rel] = text;
    }
    const recipes = compileRecipesSheet({
      files: recipesFiles,
      themes,
      emitReset: !(omitLayers ?? []).includes("reset"),
      cache: recipesCache,
    });
    throwOrReportRecipes(recipes.diagnostics, {
      strict: options.strictClasses,
      envMode,
      report: (message) => console.warn(message),
    });
    if (options.track === "recipes") return recipes.css;
    if (options.track === "preset") return scanned.css;
    return scanned.css + recipes.css;
  }

  /** The JSON the generator reads: the configured themes tree. */
  function isProjectJson(path: string): boolean {
    const rel = relative(root, path).replace(/\\/g, "/");
    if (rel === ".." || rel.startsWith("../") || isAbsolute(rel)) return false;
    const themesDir = PROJECT_DIR;
    return rel === themesDir || rel.startsWith(`${themesDir}/`);
  }

  /** Make the browser re-import the regenerated sheet. */
  function invalidateStylesheet(): void {
    const server = devServer;
    if (server === undefined) return;
    const modules = [...server.moduleGraph.urlToModuleMap.values()]
      .flatMap((entry) => (entry instanceof Set ? [...entry] : [entry]))
      .filter((node) => node.url.split("?")[0] === VIRTUAL_ID);
    for (const node of modules) server.moduleGraph.invalidateModule(node);
    if (modules.some((node) => node.url === VIRTUAL_ID)) {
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
    buildStart() {
      cachedFiles = null;
      cachedSources = null;
    },
    watchChange(id: string) {
      const path = (id.split("?")[0] ?? id).replace(/\\/g, "/");
      if (path.includes("/node_modules/")) return;
      const roots = [join(root, PROJECT_DIR).replace(/\\/g, "/")];
      const dsRoot = watchedDsRoot ?? cachedIntegration(root)?.integration.dsRoot;
      if (dsRoot !== undefined) {
        const dir = (isAbsolute(dsRoot) ? dsRoot : resolve(root, dsRoot)).replace(/\\/g, "/");
        if (!dir.includes("/node_modules/")) roots.push(dir);
      }
      const integrationChange =
        roots.some((dir) => path.startsWith(`${dir}/`)) ||
        /(^|\/)spin\.(ts|mts|js|mjs)$/.test(path);
      if (
        path.endsWith(".css") ||
        isProjectSource(path) ||
        cachedFiles?.has(path) ||
        integrationChange ||
        (path.endsWith(".json") && isProjectJson(path))
      ) {
        cachedFiles = null;
        cachedSources = null;
        if (integrationChange) clearIntegrationCache(root);
        invalidateStylesheet();
      }
    },
    resolveId(id: string, importer?: string) {
      if (id === "uno.css" || id === "spin/styles.css" || id === "spin.css") {
        return VIRTUAL_ID;
      }
      const cleanId = id.split("?")[0] ?? id;
      if (cleanId.endsWith("/styles.css") || cleanId === "styles.css") {
        const baseDir =
          importer !== undefined && !importer.startsWith("\0") ? dirname(importer) : root;
        const entryFile = resolve(root, PROJECT_DIR, "styles.css");
        if (resolve(baseDir, cleanId) === entryFile) return VIRTUAL_ID;
      }
      return null;
    },
    load(id: string) {
      const cleanId = id.split("?")[0] ?? id;
      if (id === VIRTUAL_ID || cleanId === VIRTUAL_ID) return generate();
      if (
        cleanId.endsWith(".css") &&
        !cleanId.includes("/node_modules/") &&
        !cleanId.startsWith("\0") &&
        options.strictClasses !== false
      ) {
        const rel = relative(root, cleanId).replace(/\\/g, "/");
        const entryDir = PROJECT_DIR.replace(/\\/g, "/").replace(/\/+$/, "");
        if (!rel.startsWith("..") && rel !== `${entryDir}/styles.css`) {
          const scope = { include: cachedIntegration(root)?.integration.include };
          if (isSpinScopedPath(rel, scope)) {
            throw new Error(
              `[spin] raw CSS file "${rel}" cannot be imported directly — compose primitives through ${entryDir}/styles.css or narrow "include" in spin.ts`,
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
        // Recipes resolve through the components stage, not the table: an
        // exact-machine entry would otherwise steer an example recipe
        // beneath the presentation module. `$1` is the identity the stage
        // claims — aliases ride ahead of plugin hooks. (The examples
        // registration deliberately shares the gallery module's specifier:
        // importing it for its side effect registers, importing names
        // reads data — one specifier, no second virtual id to keep in
        // step.)
        const stage = {
          find: /^(@spinjs\/components\/.+\.spin|spin\/components\/.+\.spin|lib\/components\/.+\.spin)$/,
          replacement: "$1",
        };
        return {
          resolve: { alias: [stage, ...aliases] },
          optimizeDeps: {
            exclude: ["spin/components", "@spinjs/components/examples"],
            entries: ["index.html", "src/**/*.{ts,tsx}"],
          },
          server: {
            fs: {
              allow: [await spinWorkspaceRoot(), "/__uno.css", "/__uno.css?inline", "/@unocss"],
            },
          },
        };
      },
      configResolved(config: { root: string; command: string }) {
        root = config.root;
        envMode = config.command === "serve" ? "dev" : "build";
      },
      // Dev-only chrome: a badge in the user's app while the overlay
      // differs from disk. `transformIndexHtml` runs in build too, so the
      // tag is emitted only while serving — a production build carries no
      // trace of the editing session.
      transformIndexHtml(html) {
        if (envMode !== "dev") return html;
        if (options.studio === false || options.launcher === false) return html;
        const { sideRoot, rpcBase } = studioPaths(options.apiBase);
        return html.replace(
          "</body>",
          // The launcher tells you as much while you work elsewhere: an
          // expanded style tag blinking on in another document is a thing
          // you learn to ignore.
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
    // A rollup-shaped hook: unplugin forwards unknown root hooks to vite
    // untouched, so the dev-server lifecycle lives here rather than
    // nested under `vite:`, where the rollup conversion drops it.
    async configureServer(server: DevServer) {
      devServer = server;
      // Overlay writes and disk edits regenerate the sheet from the same
      // scan — only the rules behind the theme documents change. The
      // module is a CSS module, so the client swaps the stylesheet in
      // place rather than reloading the page.
      const stop = onOverlayChange(invalidateStylesheet);
      server.httpServer?.once("close", () => {
        stop();
        devServer = undefined;
      });
      // The mount is automatic: the plugin serves its own API at the
      // resolved root, and the app names no mount to get the studio. The
      // import is dynamic so the preset keeps no static edge to the api —
      // dependencies point the other way — and `options.mount` stays as
      // the override for a custom root or studio directory.
      if (options.studio !== false) {
        const { mountSpinApp } = await import("@spinjs/dev/api");
        const { rpcBase } = studioPaths(options.apiBase);
        (options.mount ?? mountSpinApp(root, { base: rpcBase }))({ server, root });
      }
    },
  };
}
