/**
 * Auto-discovered project integration (`spin.ts` or embedded `spin/`).
 * Loaded integrations are cached per root so synchronous consumers read
 * the exact same object the async loader produced.
 */

import { existsSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { isAbsolute, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import type { ThemeDocument } from "@spinjs/theme";
import { loadProjectBrand } from "./brand.ts";
import {
  COMPONENTS_DIR,
  DESIGN_SYSTEM_ENTRY_FILES,
  INTEGRATION_FILES,
  PRIMITIVES_DIR,
  PROJECT_DIR,
  STYLES_FILENAME,
} from "./facts.ts";

const NODE_MODULES_SEGMENT = "/node_modules/";
const STRICTNESS_VALUES = ["strict", "balanced", "lenient"] as const;

function posix(path: string): string {
  return path.replace(/\\/g, "/");
}

/** A bare or scoped package name: the only shape an import prefix may take. */
const SPECIFIER_PREFIX_RE = /^(@[A-Za-z0-9][\w.-]*\/)?[A-Za-z0-9][\w.-]*$/;

export function isSpecifierPrefix(value: string): boolean {
  return SPECIFIER_PREFIX_RE.test(value) && !value.endsWith(".") && !value.includes("..");
}

export interface SpinIntegration {
  readonly themes: Record<string, ThemeDocument>;
  readonly palettes?: Record<string, ThemeDocument>;
  readonly spacings?: Record<string, ThemeDocument>;
  readonly brand?: string;
  readonly prefix?: string;
  /**
   * Import prefix of the generated design-system modules (`tokens`,
   * `icons`, `primitives`, `styles.css`, `components`), overriding the
   * per-brand `<brand>-ui` default (see `designSystemPrefixes`). A DS
   * shipped as a package declares its package name here (e.g. `"@acme/ds"`).
   */
  readonly specifierPrefix?: string;
  readonly dsRoot?: string;
  readonly componentsDir?: string;
  readonly componentsDirs?: readonly string[];
  readonly primitivesDir?: string;
  readonly primitivesDirs?: readonly string[];
  readonly stylesFile?: string;
  readonly icons?: { readonly collection?: string };
  readonly utilities?: readonly string[] | "*";
  readonly strictness?: "strict" | "balanced" | "lenient";
  readonly include?: readonly string[];
}

/**
 * Import prefixes of the generated design-system modules. An explicit
 * `specifierPrefix` wins as the single prefix; otherwise every brand
 * generates a `<brand>-ui` namespace (the selected brand first), because
 * the brand owns the tokens — an app consuming several brands simply
 * reaches the other namespaces.
 */
export function designSystemPrefixes(integration: SpinIntegration): readonly string[] {
  if (integration.specifierPrefix !== undefined) return [integration.specifierPrefix];
  const brands = Object.keys(integration.themes);
  const ordered =
    integration.brand !== undefined && brands.includes(integration.brand)
      ? [integration.brand, ...brands.filter((name) => name !== integration.brand)]
      : brands;
  return ordered.map((brand) => `${brand}-ui`).filter(isSpecifierPrefix);
}

/**
 * Rewrite a shipped example's brand-agnostic imports to this project's
 * brand namespace, so a vendored copy reads like project code: base-theme
 * tokens and shipped primitives become `<brand>-ui/tokens` and
 * `<brand>-ui/primitives`. No prefixes (no brands) leaves the text verbatim.
 */
export function rewriteShippedSpecifiers(
  content: string,
  prefixes: readonly string[],
): string {
  const prefix = prefixes[0];
  if (prefix === undefined) return content;
  return content
    .replaceAll('"@spinjs/theme/tokens"', `"${prefix}/tokens"`)
    .replaceAll('"@spinjs/runtime/primitives"', `"${prefix}/primitives"`)
    .replace(
      /(import\s*\{\s*icon\s*\}\s*from\s*)"@spinjs\/spinnaret(?:\/runtime)?"/g,
      `$1"${prefix}/icons"`,
    );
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

function optionalString(
  value: Record<string, unknown>,
  label: string,
  field: string,
  displayField: string = field,
): string | undefined {
  const fieldValue = value[field];
  if (fieldValue === undefined) return undefined;
  if (typeof fieldValue !== "string") {
    throw new Error(`[spin] ${label}: "${displayField}" must be a string`);
  }
  return fieldValue;
}

function optionalStringArray(
  value: Record<string, unknown>,
  label: string,
  field: string,
  expectation: string,
): string[] | undefined {
  const fieldValue = value[field];
  if (fieldValue === undefined) return undefined;
  if (!isStringArray(fieldValue)) {
    throw new Error(`[spin] ${label}: "${field}" must be ${expectation}`);
  }
  return fieldValue;
}

function optionalThemeMap(
  value: Record<string, unknown>,
  label: string,
  field: string,
): Record<string, ThemeDocument> | undefined {
  const fieldValue = value[field];
  if (fieldValue === undefined) return undefined;
  if (!isThemeDocumentMap(fieldValue)) {
    throw new Error(`[spin] ${label}: "${field}" must be a record of theme documents`);
  }
  return fieldValue;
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
  const palettes = optionalThemeMap(value, label, "palettes");
  const spacings = optionalThemeMap(value, label, "spacings");
  const prefix = optionalString(value, label, "prefix");
  const specifierPrefix = value["specifierPrefix"];
  if (specifierPrefix !== undefined) {
    if (typeof specifierPrefix !== "string" || !isSpecifierPrefix(specifierPrefix)) {
      throw new Error(
        `[spin] ${label}: "specifierPrefix" must be a package name ("@scope/name" or "name"), got ${JSON.stringify(specifierPrefix)}`,
      );
    }
  }
  const dsRoot = optionalString(value, label, "dsRoot");
  const componentsDir = optionalString(value, label, "componentsDir");
  const componentsDirs = optionalStringArray(value, label, "componentsDirs", "an array of strings");
  const primitivesDir = optionalString(value, label, "primitivesDir");
  const primitivesDirs = optionalStringArray(value, label, "primitivesDirs", "an array of strings");
  const stylesFile = optionalString(value, label, "stylesFile");
  const icons = value["icons"];
  if (icons !== undefined) {
    if (!isPlainRecord(icons)) {
      throw new Error(`[spin] ${label}: "icons" must be an object`);
    }
    optionalString(icons, label, "collection", "icons.collection");
  }
  const utilities = value["utilities"];
  if (utilities !== undefined && utilities !== "*" && !isStringArray(utilities)) {
    throw new Error(`[spin] ${label}: "utilities" must be "*" or an array of utility tier names`);
  }
  const strictnessRaw = value["strictness"];
  let strictness: (typeof STRICTNESS_VALUES)[number] | undefined;
  if (strictnessRaw !== undefined) {
    if (
      typeof strictnessRaw !== "string" ||
      !(STRICTNESS_VALUES as readonly string[]).includes(strictnessRaw)
    ) {
      throw new Error(
        `[spin] ${label}: "strictness" must be ${STRICTNESS_VALUES.map((v) => `"${v}"`).join(", ")}`,
      );
    }
    strictness = strictnessRaw as (typeof STRICTNESS_VALUES)[number];
  }
  const include = optionalStringArray(value, label, "include", "an array of glob strings");

  return {
    themes,
    ...(palettes === undefined ? {} : { palettes }),
    ...(spacings === undefined ? {} : { spacings }),
    ...(brand === undefined ? {} : { brand }),
    ...(prefix === undefined ? {} : { prefix }),
    ...(specifierPrefix === undefined ? {} : { specifierPrefix }),
    ...(dsRoot === undefined ? {} : { dsRoot }),
    ...(componentsDir === undefined ? {} : { componentsDir }),
    ...(componentsDirs === undefined ? {} : { componentsDirs }),
    ...(primitivesDir === undefined ? {} : { primitivesDir }),
    ...(primitivesDirs === undefined ? {} : { primitivesDirs }),
    ...(stylesFile === undefined ? {} : { stylesFile }),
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
  const dirs = [posix(join(absRoot, PROJECT_DIR))];
  if (dsRoot !== undefined) {
    const dir = posix(isAbsolute(dsRoot) ? dsRoot : resolve(absRoot, dsRoot));
    if (!dir.includes(NODE_MODULES_SEGMENT)) dirs.push(dir);
  }
  return [...new Set(dirs)];
}

function moduleStamp(absRoot: string, moduleFile: string, dsRoot: string | undefined): string {
  const files = [moduleFile];
  for (const dir of localDsDirs(absRoot, dsRoot)) {
    for (const entry of DESIGN_SYSTEM_ENTRY_FILES) files.push(join(dir, entry));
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
  const target = posix(moduleFile);
  for (const key of Object.keys(cache)) {
    const file = posix(key.split("?")[0] ?? key);
    if (file === target || (dirs.some((dir) => inDir(dir, file)) && !file.includes(NODE_MODULES_SEGMENT))) {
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

/** Load and cache a project's `SpinIntegration` (explicit, module, or embedded). */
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
  const spinRoot = join(absRoot, PROJECT_DIR);
  // Embedded `spin/` themes may be invalid while being linted or analyzed;
  // only an explicit or `spin.ts` module fails loudly here.
  const brandFacets = await loadProjectBrand(absRoot, PROJECT_DIR).catch(() => ({
    themes: {},
    palettes: {},
    spacings: {},
  }));
  const brand = Object.keys(brandFacets.themes).sort()[0];
  const stylesCandidate = join(spinRoot, STYLES_FILENAME);

  const integration: SpinIntegration = {
    themes: brandFacets.themes,
    ...(Object.keys(brandFacets.palettes).length > 0 ? { palettes: brandFacets.palettes } : {}),
    ...(Object.keys(brandFacets.spacings).length > 0 ? { spacings: brandFacets.spacings } : {}),
    ...(brand === undefined ? {} : { brand }),
    componentsDir: join(absRoot, COMPONENTS_DIR),
    primitivesDir: join(absRoot, PROJECT_DIR, PRIMITIVES_DIR),
    ...(existsSync(stylesCandidate) ? { stylesFile: stylesCandidate } : {}),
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
