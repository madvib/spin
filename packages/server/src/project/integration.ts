/**
 * Auto-discovered project integration (`spin.ts` or embedded `spin/`).
 *
 * A project's semantic contract comes from one place:
 * 1. An explicit integration object or module path passed by the caller.
 * 2. Auto-discovered `spin.{ts,mts,js,mjs}` at the project root.
 * 3. Embedded `spin/` conventions when no integration module is present.
 *
 * Loaded integrations are cached per root in memory so synchronous consumers
 * (oxlint/ESLint visitors warmed at plugin load) read the exact same object
 * without disk snapshots or bundler-config regex parsing.
 */

import { existsSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { isAbsolute, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import type { ThemeDocument } from "@spinjs/theme";
import { loadProjectBrand } from "./brand.ts";
import {
  COMPONENTS_DIR,
  INTEGRATION_FILES,
  PRIMITIVES_DIR,
  MANIFEST_GEN_FILENAME,
  PROJECT_DIR,
  STYLES_FILENAME,
} from "./facts.ts";
import { configIn, readProjectShortcutsFile } from "./sync.ts";

export interface SpinIntegration {
  readonly themes: Record<string, ThemeDocument>;
  readonly palettes?: Record<string, ThemeDocument>;
  readonly spacings?: Record<string, ThemeDocument>;
  readonly brand?: string;
  readonly prefix?: string;
  readonly dsRoot?: string;
  readonly componentsDir?: string;
  readonly componentsDirs?: readonly string[];
  readonly primitivesDir?: string;
  readonly primitivesDirs?: readonly string[];
  readonly stylesFile?: string;
  readonly shortcuts?: Record<string, string>;
  readonly appShortcuts?: Record<string, string>;
  readonly icons?: { readonly collection?: string };
  readonly utilities?: readonly string[] | "*";
  readonly strictness?: "strict" | "balanced" | "lenient";
  readonly include?: readonly string[];
}

export interface LoadedSpinIntegration {
  readonly root: string;
  /** Absolute path to `spin.ts` when loaded from a module, or null for embedded `spin/`. */
  readonly file: string | null;
  readonly source: "explicit" | "module" | "embedded";
  readonly integration: SpinIntegration;
}

interface CacheEntry {
  readonly stamp: string;
  readonly loaded: LoadedSpinIntegration;
}

const integrationCache = new Map<string, CacheEntry>();

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isThemeDocumentMap(value: unknown): value is Record<string, ThemeDocument> {
  if (!isPlainRecord(value)) return false;
  for (const entry of Object.values(value)) {
    if (!isPlainRecord(entry)) return false;
  }
  return true;
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

/** Validate a loaded integration value, throwing a clear error on malformed shape. */
export function validateSpinIntegration(value: unknown, label: string): SpinIntegration {
  if (!isPlainRecord(value)) {
    throw new Error(`[spin] ${label}: expected default export to be an integration object`);
  }
  if (!isThemeDocumentMap(value["themes"])) {
    throw new Error(`[spin] ${label}: integration must provide a "themes" record of theme documents`);
  }
  const themes = value["themes"];
  const brand = value["brand"];
  if (brand !== undefined) {
    if (typeof brand !== "string" || brand.trim() === "") {
      throw new Error(`[spin] ${label}: "brand" must be a non-empty string`);
    }
    if (Object.keys(themes).length > 0 && !(brand in themes)) {
      const available = Object.keys(themes).sort().join(", ");
      throw new Error(
        `[spin] ${label}: brand "${brand}" is not in themes (${available})`,
      );
    }
  }
  const palettes = value["palettes"];
  if (palettes !== undefined && !isThemeDocumentMap(palettes)) {
    throw new Error(`[spin] ${label}: "palettes" must be a record of theme documents`);
  }
  const spacings = value["spacings"];
  if (spacings !== undefined && !isThemeDocumentMap(spacings)) {
    throw new Error(`[spin] ${label}: "spacings" must be a record of theme documents`);
  }
  const prefix = value["prefix"];
  if (prefix !== undefined && typeof prefix !== "string") {
    throw new Error(`[spin] ${label}: "prefix" must be a string`);
  }
  const dsRoot = value["dsRoot"];
  if (dsRoot !== undefined && typeof dsRoot !== "string") {
    throw new Error(`[spin] ${label}: "dsRoot" must be a string`);
  }
  const componentsDir = value["componentsDir"];
  if (componentsDir !== undefined && typeof componentsDir !== "string") {
    throw new Error(`[spin] ${label}: "componentsDir" must be a string`);
  }
  const componentsDirs = value["componentsDirs"];
  if (componentsDirs !== undefined && !isStringArray(componentsDirs)) {
    throw new Error(`[spin] ${label}: "componentsDirs" must be an array of strings`);
  }
  const primitivesDir = value["primitivesDir"];
  if (primitivesDir !== undefined && typeof primitivesDir !== "string") {
    throw new Error(`[spin] ${label}: "primitivesDir" must be a string`);
  }
  const primitivesDirs = value["primitivesDirs"];
  if (primitivesDirs !== undefined && !isStringArray(primitivesDirs)) {
    throw new Error(`[spin] ${label}: "primitivesDirs" must be an array of strings`);
  }
  const stylesFile = value["stylesFile"];
  if (stylesFile !== undefined && typeof stylesFile !== "string") {
    throw new Error(`[spin] ${label}: "stylesFile" must be a string`);
  }
  const shortcuts = value["shortcuts"];
  if (shortcuts !== undefined) {
    if (!isPlainRecord(shortcuts)) {
      throw new Error(`[spin] ${label}: "shortcuts" must be a record of strings`);
    }
    for (const [key, expansion] of Object.entries(shortcuts)) {
      if (typeof expansion !== "string" || expansion.trim() === "") {
        throw new Error(`[spin] ${label}: shortcut "${key}" must map to a non-empty string`);
      }
    }
  }
  const icons = value["icons"];
  if (icons !== undefined) {
    if (!isPlainRecord(icons)) {
      throw new Error(`[spin] ${label}: "icons" must be an object`);
    }
    if (icons["collection"] !== undefined && typeof icons["collection"] !== "string") {
      throw new Error(`[spin] ${label}: "icons.collection" must be a string`);
    }
  }
  const utilities = value["utilities"];
  if (utilities !== undefined && utilities !== "*" && !isStringArray(utilities)) {
    throw new Error(`[spin] ${label}: "utilities" must be "*" or an array of utility tier names`);
  }
  const appShortcuts = value["appShortcuts"];
  if (appShortcuts !== undefined) {
    if (!isPlainRecord(appShortcuts) || !Object.values(appShortcuts).every((v) => typeof v === "string")) {
      throw new Error(`[spin] ${label}: "appShortcuts" must be a record of strings`);
    }
  }
  const strictness = value["strictness"];
  if (
    strictness !== undefined &&
    strictness !== "strict" &&
    strictness !== "balanced" &&
    strictness !== "lenient"
  ) {
    throw new Error(
      `[spin] ${label}: "strictness" must be "strict", "balanced", or "lenient"`,
    );
  }
  const include = value["include"];
  if (include !== undefined && !isStringArray(include)) {
    throw new Error(`[spin] ${label}: "include" must be an array of glob strings`);
  }

  return {
    themes,
    ...(palettes === undefined ? {} : { palettes }),
    ...(spacings === undefined ? {} : { spacings }),
    ...(brand === undefined ? {} : { brand }),
    ...(prefix === undefined ? {} : { prefix }),
    ...(dsRoot === undefined ? {} : { dsRoot }),
    ...(componentsDir === undefined ? {} : { componentsDir }),
    ...(componentsDirs === undefined ? {} : { componentsDirs }),
    ...(primitivesDir === undefined ? {} : { primitivesDir }),
    ...(primitivesDirs === undefined ? {} : { primitivesDirs }),
    ...(stylesFile === undefined ? {} : { stylesFile }),
    ...(shortcuts === undefined ? {} : { shortcuts: shortcuts as Record<string, string> }),
    ...(appShortcuts === undefined ? {} : { appShortcuts: appShortcuts as Record<string, string> }),
    ...(icons === undefined ? {} : { icons: icons as { readonly collection?: string } }),
    ...(utilities === undefined ? {} : { utilities }),
    ...(strictness === undefined ? {} : { strictness }),
    ...(include === undefined ? {} : { include }),
  };
}

/** Absolute path to the root-level `spin.{ts,mts,js,mjs}` file, or null when absent. */
export function findIntegrationFile(root: string): string | null {
  for (const name of INTEGRATION_FILES) {
    const candidate = join(root, name);
    if (existsSync(candidate)) return candidate;
  }
  return null;
}

function mtimeOf(file: string): number {
  try {
    return statSync(file).mtimeMs;
  } catch {
    return -1;
  }
}
function inDir(dir: string, file: string): boolean {
  return file === dir || file.startsWith(`${dir}/`);
}

function localDsDirs(absRoot: string, dsRoot: string | undefined): string[] {
  const dirs = [join(absRoot, PROJECT_DIR).replace(/\\/g, "/")];
  if (dsRoot !== undefined) {
    const dir = (isAbsolute(dsRoot) ? dsRoot : resolve(absRoot, dsRoot)).replace(/\\/g, "/");
    if (!dir.includes("/node_modules/")) dirs.push(dir);
  }
  return [...new Set(dirs)];
}

function moduleStamp(absRoot: string, moduleFile: string, dsRoot: string | undefined): string {
  const files = [moduleFile];
  for (const dir of localDsDirs(absRoot, dsRoot)) {
    files.push(join(dir, MANIFEST_GEN_FILENAME), join(dir, "index.ts"));
  }
  return `module:${files.map((file) => `${file}:${mtimeOf(file)}`).join("|")}`;
}

function clearTransitiveModuleCache(
  absRoot: string,
  moduleFile: string,
  dsRoot: string | undefined,
): void {
  const cache = createRequire(import.meta.url).cache;
  if (cache === undefined) return;
  const dirs = localDsDirs(absRoot, dsRoot);
  const target = moduleFile.replace(/\\/g, "/");
  for (const key of Object.keys(cache)) {
    const file = (key.split("?")[0] ?? key).replace(/\\/g, "/");
    if (file === target || (dirs.some((dir) => inDir(dir, file)) && !file.includes("/node_modules/"))) {
      delete cache[key];
    }
  }
}

/**
 * Synchronous read of the last integration loaded for `root`.
 * Returns undefined until `loadSpinIntegration(root)` has warmed the cache.
 */
export function cachedIntegration(root: string): LoadedSpinIntegration | undefined {
  return integrationCache.get(resolve(root))?.loaded;
}

/** Clear cached integrations (for tests or full reload). */
export function clearIntegrationCache(root?: string): void {
  if (root === undefined) {
    integrationCache.clear();
  } else {
    integrationCache.delete(resolve(root));
  }
}

function normalizeUtilities(
  mode: "layout" | "all" | undefined,
): readonly string[] | "*" | undefined {
  if (mode === "layout") return ["layout", "spacing"];
  if (mode === "all") return "*";
  return undefined;
}

/**
 * Load and cache a project's `SpinIntegration`:
 * 1. Explicit object or module path (bundler escape hatch).
 * 2. Auto-discovered `spin.{ts,mts,js,mjs}` at `root`.
 * 3. Embedded `spin/` directory conventions.
 */
export async function loadSpinIntegration(
  root: string,
  explicit?: string | SpinIntegration,
): Promise<LoadedSpinIntegration> {
  const absRoot = resolve(root);

  if (explicit !== undefined && typeof explicit !== "string") {
    const integration = validateSpinIntegration(explicit, "explicit spin integration");
    const loaded: LoadedSpinIntegration = {
      root: absRoot,
      file: null,
      source: "explicit",
      integration,
    };
    integrationCache.set(absRoot, { stamp: "explicit", loaded });
    return loaded;
  }

  const moduleFile = explicit !== undefined
    ? (isAbsolute(explicit) ? explicit : resolve(absRoot, explicit))
    : findIntegrationFile(absRoot);

  if (moduleFile !== null) {
    const hit = integrationCache.get(absRoot);
    const dsRoot = hit?.loaded.integration.dsRoot;
    const stamp = moduleStamp(absRoot, moduleFile, dsRoot);
    if (hit !== undefined && hit.stamp === stamp) return hit.loaded;

    if (!existsSync(moduleFile)) {
      throw new Error(`[spin] integration file not found: ${moduleFile}`);
    }
    clearTransitiveModuleCache(absRoot, moduleFile, dsRoot);
    const url = `${pathToFileURL(moduleFile).href}?t=${mtimeOf(moduleFile)}`;
    let mod: Record<string, unknown> | null = null;
    try {
      mod = await import(url) as Record<string, unknown>;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      const uninstalledSelf =
        explicit === undefined &&
        existsSync(join(absRoot, PROJECT_DIR)) &&
        (message.includes("'@spinjs/dev/design-system'") ||
          message.includes('"@spinjs/dev/design-system"') ||
          message.includes("'@spinjs/dev'"));
      if (!uninstalledSelf) throw error;
    }
    if (mod !== null) {
      const raw = mod["default"];
      if (raw === undefined) {
        throw new Error(`[spin] ${moduleFile}: missing default export`);
      }
      const integration = validateSpinIntegration(raw, moduleFile);
      const loaded: LoadedSpinIntegration = {
        root: absRoot,
        file: moduleFile,
        source: "module",
        integration,
      };
      integrationCache.set(absRoot, { stamp, loaded });
      return loaded;
    }
  }

  // Embedded `spin/` conventions fallback.
  const cfg = configIn(absRoot);
  const spinRoot = join(absRoot, PROJECT_DIR);
  // Embedded `spin/` themes may be invalid while being linted or analyzed;
  // only an explicit or `spin.ts` module fails loudly here.
  const brandFacets = await loadProjectBrand(absRoot, PROJECT_DIR).catch(() => ({
    themes: {},
    palettes: {},
    spacings: {},
  }));
  const shortcutsDecl = readProjectShortcutsFile(spinRoot);
  const shortcuts: Record<string, string> = {};
  for (const [name, tokens] of Object.entries(shortcutsDecl.shortcuts)) {
    shortcuts[name] = tokens.join(" ");
  }
  const utilities = normalizeUtilities(cfg.utilities);
  const componentsDir = cfg.componentsDir ?? COMPONENTS_DIR;
  const primitivesDir = cfg.primitivesDir ?? join(PROJECT_DIR, PRIMITIVES_DIR);
  const stylesCandidate = join(spinRoot, STYLES_FILENAME);

  const integration: SpinIntegration = {
    themes: brandFacets.themes,
    ...(Object.keys(brandFacets.palettes).length > 0 ? { palettes: brandFacets.palettes } : {}),
    ...(Object.keys(brandFacets.spacings).length > 0 ? { spacings: brandFacets.spacings } : {}),
    ...(cfg.brand === undefined ? {} : { brand: cfg.brand }),
    componentsDir: isAbsolute(componentsDir) ? componentsDir : join(absRoot, componentsDir),
    primitivesDir: isAbsolute(primitivesDir) ? primitivesDir : join(absRoot, primitivesDir),
    ...(existsSync(stylesCandidate) ? { stylesFile: stylesCandidate } : {}),
    ...(Object.keys(shortcuts).length > 0 ? { shortcuts } : {}),
    ...(cfg.icons === undefined ? {} : { icons: cfg.icons }),
    ...(utilities === undefined ? {} : { utilities }),
    ...(cfg.strictness === undefined ? {} : { strictness: cfg.strictness }),
    ...(cfg.include === undefined ? {} : { include: cfg.include }),
  };

  const loaded: LoadedSpinIntegration = {
    root: absRoot,
    file: null,
    source: "embedded",
    integration,
  };
  integrationCache.set(absRoot, { stamp: `embedded:${mtimeOf(spinRoot)}`, loaded });
  return loaded;
}
