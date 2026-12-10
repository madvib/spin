import { type UnpluginOptions } from "unplugin";
import { compileRecipesSheet, throwOrReportRecipes } from "./recipes-sheet.ts";
import { createProjectCache } from "@spinjs/spinnaret";
import { spinAliases, spinWorkspaceRoot } from "./workspace-aliases.ts";
import { existsSync } from "node:fs";
import { dirname, isAbsolute, join, relative, resolve } from "node:path";
import { type ContentMap, checkStrictClasses, scanContent } from "@spinjs/build";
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
  splitIncludeGlobs,
  type SpinIntegration,
} from "@spinjs/server/project";
import type { ThemeDocument, TokenTree } from "@spinjs/theme";
import type { BrandIconMap } from "@spinjs/server/project";
import type { LibraryMapping } from "./brand-icons.ts";
import {
  type SpinPluginOptions,
  projectThemes,
  warnForeignFiles,
} from "./project-sources.ts";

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

/**
 * The ids the brand modules answer to: nul-prefixed virtuals, so the
 * pre-bundler leaves them to the load hook instead of reading them as
 * files. The `.ts` tail still tells vite to serve the result as a script.
 */
const VIRTUAL_TOKENS = "\0/__spin_tokens.ts";
const VIRTUAL_ICONS = "\0/__spin_icons.ts";
const VIRTUAL_PRIMITIVES = "\0/__spin_primitives.ts";

/**
 * The document margin floor, restored at the stage: `documentDefaults`
 * zeroes h1/p margins inside the theme layer, but primitives-layer element
 * rules (the prose `margin-block-end` on h1/p) outrank that layer, so the
 * UA 16px margins survived — every docs header grew by 32px. Emitting the
 * floor in the utilities layer puts it above primitives/patterns, while a
 * margin utility class on the element itself still wins on specificity
 * within the layer. Matches main, where the floor computed to 0.
 */
const DOCUMENT_MARGIN_RESET =
  "@layer utilities{body,h1,h2,h3,h4,h5,h6,p,figure,blockquote{margin:0}:focus-visible{outline:var(--focus-width) solid var(--color-focus-ring);outline-offset:var(--focus-offset)}}";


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
  // The recipes compile memory, held across generates: an HMR recompile
  // rescans what changed and reuses the rest.
  const recipesCache = createProjectCache();
  let watchedDsRoot: string | undefined;

  // The dev server exists only while vite serves; both overlay writes and
  // disk changes funnel through it to refresh the generated module.
  let devServer: DevServer | undefined;
  // The generated brand tokens, held across generates: rebuilt on start
  // and on theme-file changes, served to `spin/tokens` imports in between.
  let cachedBrandTokens: { js: string; dts: string } | null | undefined;
  let cachedBrandIcons: import("./brand-icons.ts").BrandIcons | null | undefined;

  /**
   * The project's theme inputs: integration documents over the disk brand,
   * explicit `themes` winning when provided. Both the stylesheet and the
   * brand-types generator read through here, so the tokens module and the
   * stylesheet never disagree about what the project serves.
   */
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

  /**
   * The project's merged token tree: every project theme expanded over its
   * parent and unioned, first brand winning — the same inputs and order
   * the stylesheet uses, so `spin/tokens` and the CSS never disagree.
   * Absent when the project serves no themes of its own.
   */
  /** Icon size steps the merged tree states (the `icon` group's leaves). */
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
    return parsed.ok ? parsed.tree : undefined;
  }

  /**
   * The browser copy of the generated tokens module: type declarations and
   * annotations stripped, because plugin `load` results reach the browser
   * untransformed in dev (the build pipeline transpiles them either way).
   */
  function stripTokenTypes(js: string): string {
    let out = "";
    let i = 0;
    while (i < js.length) {
      const at = js.indexOf("export interface", i);
      if (at === -1) {
        out += js.slice(i);
        break;
      }
      out += js.slice(i, at);
      const open = js.indexOf("{", at);
      let depth = 0;
      let j = open;
      for (; j < js.length; j += 1) {
        if (js[j] === "{") depth += 1;
        else if (js[j] === "}") {
          depth -= 1;
          if (depth === 0) {
            j += 1;
            break;
          }
        }
      }
      i = j;
    }
    return out.replace("export const tokens: Tokens", "export const tokens");
  }

  /**
   * The design-system primitives module (`spin/primitives`): the shipped
   * definitions, re-exported under the project's own specifier. App code
   * imports primitives here; direct `@spinjs/primitives` imports from app
   * code are rejected by the boundary above. Vendored definitions under
   * `spin/primitives/` shadow shipped ones by name at compile time; this
   * module follows the same override for the runtime surface.
   */
  async function primitivesVirtualModule(): Promise<string> {
    const names = [
      "alert", "badge", "breadcrumbs", "button", "card", "checkbox", "details",
      "dialog", "field", "fieldset", "hide", "hr", "join", "kbd", "label",
      "meter", "panel", "progress", "prose", "radio", "range", "skeleton",
      "stat", "swatch", "switchInput", "table", "tooltip",
    ] as const;
    const lines = names.map(
      (n) => `export { ${n} } from "@spinjs/components/primitives";`,
    );
    return lines.join("\n") + "\n";
  }

  /**
   * Rebuild the brand tokens and icons modules and persist their editor
   * copies. The virtual modules serve authors at runtime; `spin/*.d.ts`
   * serves editors at rest. All derive from the project's themes and
   * icon maps in one pass.
   */
  async function refreshBrandTokens(): Promise<void> {
    const { generateTokens } = await import("../theme.ts");
    const { writeBrandFile } = await import("@spinjs/server/project");
    const { resolveBrandIcons, parseLibraryMapping } = await import("./brand-icons.ts");
    const { MINIMAL_ICONS: starterDoc, TABLER_ICONS: tablerDoc } = await import("./icon-maps.ts");
    const { themes } = await loadThemes();
    const tree = await mergedProjectTree();
    if (tree === undefined) {
      cachedBrandTokens = null;
      cachedBrandIcons = null;
      return;
    }
    const generated = generateTokens(tree);
    const head = generated.split("export const tokens")[0] ?? generated;
    const dts = `declare module "spin/tokens" {\n${head}export const tokens: Tokens;\n}\n`;
    cachedBrandTokens = { js: stripTokenTypes(generated), dts };
    await writeBrandFile(root, "tokens.d.ts", dts);
    const starter = starterDoc as BrandIconMap;
    const mappings: Record<string, LibraryMapping> = {};
    const tabler = parseLibraryMapping(tablerDoc);
    mappings[tabler.set] = tabler;
    const sizes = iconSizesOf(tree);
    const icons = await resolveBrandIcons({
      root,
      brands: Object.keys(themes),
      starter,
      mappings,
      sizes,
    });
    cachedBrandIcons = icons;
    await writeBrandFile(root, "icons.d.ts", icons.dts);
  }

  /** Make importers re-read the regenerated tokens module. */
  function invalidateBrandTokens(): void {
    const server = devServer;
    if (server === undefined) return;
    const modules = [...server.moduleGraph.urlToModuleMap.values()]
      .flatMap((entry) => (entry instanceof Set ? [...entry] : [entry]))
      .filter((node) => {
        const url = (node as { url?: string }).url?.split("?")[0];
        const clean = url?.startsWith("\0") === true ? url.slice(1) : url;
        return clean === "/__spin_tokens.ts" || clean === "/__spin_icons.ts";
      });
    for (const node of modules) server.moduleGraph.invalidateModule(node as object);
  }

  async function generate(): Promise<string> {
    const { themes, palettes, spacings, moduleIntegration } = await loadThemes();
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
    // Primitive fixture templates ride along unconditionally: the studio
    // preview renders their specimens outside gallery apps, and their typed
    // calls are toolchain-owned strings. The shipped definition files ride
    // along too — compileProject seeds their definitions, and call matching
    // keys off the bindings those files declare, so a fixture call only
    // proves a selection when its definition file is in the compile set.
    // Machine example templates and the component catalog name glyphs and
    // utilities no app markup spends, so they are content only for gallery
    // apps (`examples: true`). Project copies and app sources carry the
    // vocabulary everywhere else.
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
      machines = tryResolveDir("@spinjs/components");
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
          ...(moduleIntegration?.primitivesDirs ?? []),
          localPrimitivesDir,
          // Convention: app-unique primitives/components in lib/ (no spin/
          // namespace in a consuming app), scanned after the DS dirs.
          ...(existsSync(join(root, "lib", "primitives")) ? ["lib/primitives"] : []),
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
    // Snapshot: awaits below yield to watch events that null the cache;
    // every iteration in this generate reads this binding, never the live one.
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
    const strictFiles: ContentMap = new Map();
    for (const [path, text] of files) {
      const rel = relative(root, path).replace(/\\/g, "/");
      if (!governed(rel)) continue;
      strictFiles.set(path, text);
    }
    await checkStrictClasses({
      files: strictFiles,
      themes,
      strict: options.strictClasses,
      envMode,
      root,
      report: (message) => console.warn(message),
    });
    const recipesFiles: Record<string, string> = {};
    for (const [path, text] of files) {
      const rel = relative(root, path).replace(/\\/g, "/");
      const posix = path.replace(/\\/g, "/");
      if (
        !governed(rel) &&
        !primitiveRoots.some((dir) => posix.startsWith(`${dir}/`))
      )
        continue;
      recipesFiles[rel] = text;
    }
    if (cachedBrandIcons === undefined) await refreshBrandTokens();
    const recipes = compileRecipesSheet({
      files: recipesFiles,
      themes,
      emitReset: true,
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
    return recipes.css + facetCss + DOCUMENT_MARGIN_RESET;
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
          void refreshBrandTokens().then(() => invalidateBrandTokens());
        }
        invalidateStylesheet();
      }
    },
    resolveId(id: string, importer?: string) {
      // Boundary: Spin's shipped primitives are design-system-facing. App
      // code imports primitives from its design system, never from Spin —
      // a direct import here is a design-ownership error, caught at build
      // with the remedy in the message, never silently bundled.
      if (
        (id === "@spinjs/components/primitives" ||
          id.startsWith("@spinjs/components/primitives?") ||
          id === "@spinjs/primitives" ||
          id.startsWith("@spinjs/primitives/")) &&
        importer !== undefined &&
        !importer.startsWith("\0")
      ) {
        const importerPath = importer.split("?")[0]!;
        const rootAbs = resolve(root).replace(/\\/g, "/");
        const inApp =
          importerPath.startsWith(`${rootAbs}/`) && !importerPath.includes("/node_modules/");
        const declaredDs = watchedDsRoot ?? cachedIntegration(root)?.integration.dsRoot;
        const inDeclaredDs =
          declaredDs !== undefined &&
          (importerPath.startsWith(
            `${(isAbsolute(declaredDs) ? declaredDs : resolve(rootAbs, declaredDs)).replace(/\\/g, "/")}/`,
          ) ||
            !importerPath.includes("/node_modules/"));
        const inDs =
          importerPath.startsWith(`${rootAbs}/${PROJECT_DIR}/`) ||
          importerPath.startsWith(`${rootAbs}/lib/primitives/`);
        const declaredPrimitiveDirs = [
          cachedIntegration(root)?.integration.primitivesDir,
          ...(cachedIntegration(root)?.integration.primitivesDirs ?? []),
        ].filter((d): d is string => d !== undefined);
        const inDeclaredPrimitives = declaredPrimitiveDirs.some((d) =>
          importerPath.startsWith(
            `${(isAbsolute(d) ? d : resolve(rootAbs, d)).replace(/\\/g, "/")}/`,
          ),
        );
        if (inApp && !inDs && !inDeclaredDs && !inDeclaredPrimitives) {
          throw new Error(
            `[spin] ${importerPath} imports Spin's primitives directly. Primitives are owned by your design system: import them from "spin/primitives" (your design system), or declare them in spin/primitives/ (co-located) or lib/primitives/ (app) instead.`,
          );
        }
      }
      if (id === "spin/tokens") return VIRTUAL_TOKENS;
      if (id === "spin/icons") return VIRTUAL_ICONS;
      if (id === "spin/primitives") return VIRTUAL_PRIMITIVES;
      if (id === "uno.css" || id === "spin/styles.css" || id === "spin.css") {
        return VIRTUAL_ID;
      }
      // A stale client may still ask for the bare URL: claim both shapes.
      const cleanId = (id.startsWith("\0") ? id.slice(1) : id).split("?")[0] ?? id;
      if (cleanId === "/__spin_tokens.ts") return VIRTUAL_TOKENS;
      if (cleanId === "/__spin_icons.ts") return VIRTUAL_ICONS;
      if (cleanId === "/__spin_primitives.ts") return VIRTUAL_PRIMITIVES;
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
