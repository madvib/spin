/**
 * Design systems: named token documents composed into a SpinIntegration.
 */

import { readFile, readdir, rename, rm, stat, writeFile } from "node:fs/promises";
import { isAbsolute, join, resolve } from "node:path";
import { isDesignLanguage, mergeThemeDocuments } from "@spinjs/theme";
import type { ThemeDocument } from "@spinjs/theme";
import { MANIFEST_GEN_FILENAME, MANIFEST_GEN_JS_FILENAME, PRIMITIVES_DIR, STYLES_FILENAME } from "./facts.ts";
import { isSpecifierPrefix, type SpinIntegration } from "./integration.ts";

export type DesignSystemStrictness = "strict" | "balanced" | "lenient";

export interface DesignSystemManifest<
  Brands extends Record<string, ThemeDocument> = Record<string, ThemeDocument>,
  Palettes extends Record<string, ThemeDocument> = Record<string, ThemeDocument>,
  Spacings extends Record<string, ThemeDocument> = Record<string, ThemeDocument>,
> {
  readonly root: string;
  readonly brands: Brands;
  readonly palettes?: Palettes;
  readonly spacings?: Spacings;
  readonly prefix?: string;
  readonly specifierPrefix?: string;
  readonly icons?: { readonly collection?: string };
  readonly componentsDir?: string;
  readonly componentsDirs?: readonly string[];
  readonly primitivesDir?: string;
  readonly primitivesDirs?: readonly string[];
  readonly stylesFile?: string;
  readonly utilities?: readonly string[] | "*";
  readonly strictness?: DesignSystemStrictness;
  readonly include?: readonly string[];
}

export interface DesignSystemCallOptions<BrandName extends string = string> {
  readonly brand?: BrandName | "*";
  readonly utilities?: readonly string[] | "*";
  readonly strictness?: DesignSystemStrictness;
  readonly include?: readonly string[];
}

export interface DesignSystemOptions {
  readonly extends?: DesignSystem;
  readonly prefix?: string;
  readonly specifierPrefix?: string;
  readonly icons?: { readonly collection?: string };
  readonly componentsDir?: string;
  readonly componentsDirs?: readonly string[];
  readonly primitivesDir?: string;
  readonly primitivesDirs?: readonly string[];
  readonly stylesFile?: string;
  readonly utilities?: readonly string[] | "*";
  readonly strictness?: DesignSystemStrictness;
  readonly include?: readonly string[];
}

export interface DesignSystem<
  Brands extends Record<string, ThemeDocument> = Record<string, ThemeDocument>,
  Palettes extends Record<string, ThemeDocument> = Record<string, ThemeDocument>,
  Spacings extends Record<string, ThemeDocument> = Record<string, ThemeDocument>,
> {
  (options?: DesignSystemCallOptions<Extract<keyof Brands, string>>): SpinIntegration;
  readonly kind: "spin-design-system";
  readonly root: string;
  readonly prefix?: string;
  readonly specifierPrefix?: string;
  readonly brands: Brands;
  readonly palettes: Palettes;
  readonly spacings: Spacings;
  readonly icons: { readonly collection?: string };
  readonly componentsDirs: readonly string[];
  readonly primitivesDirs: readonly string[];
  readonly stylesFile?: string;
}

interface StateLayer {
  readonly brands?: Record<string, ThemeDocument>;
  readonly palettes?: Record<string, ThemeDocument>;
  readonly spacings?: Record<string, ThemeDocument>;
  readonly prefix?: string;
  readonly specifierPrefix?: string;
  readonly icons?: { readonly collection?: string };
  readonly componentsDir?: string;
  readonly componentsDirs?: readonly string[];
  readonly primitivesDir?: string;
  readonly primitivesDirs?: readonly string[];
  readonly stylesFile?: string;
  readonly utilities?: readonly string[] | "*";
  readonly strictness?: DesignSystemStrictness;
  readonly include?: readonly string[];
}

interface MutableState {
  brands: Record<string, ThemeDocument>;
  palettes: Record<string, ThemeDocument>;
  spacings: Record<string, ThemeDocument>;
  prefix: string | undefined;
  specifierPrefix: string | undefined;
  icons: { collection?: string };
  componentsDirs: readonly string[];
  primitivesDirs: readonly string[];
  stylesFile: string | undefined;
  utilities: readonly string[] | "*" | undefined;
  strictness: DesignSystemStrictness | undefined;
  include: readonly string[] | undefined;
}

const parents = new WeakMap<DesignSystem, DesignSystem | undefined>();

function assertSpecifierPrefix(value: string): void {
  if (!isSpecifierPrefix(value)) {
    throw new Error(
      `[spin] design system: "specifierPrefix" must be a package name ("@scope/name" or "name"), got ${JSON.stringify(value)}`,
    );
  }
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

async function readTextOrUndefined(path: string): Promise<string | undefined> {
  try {
    return await readFile(path, "utf8");
  } catch {
    return undefined;
  }
}

let writeCounter = 0;

/** Write only on change, via a same-directory temp so a crash cannot leave a truncated file. */
async function writeTextIfChanged(target: string, text: string): Promise<void> {
  if ((await readTextOrUndefined(target)) === text) return;
  const temp = `${target}.tmp-${process.pid}-${++writeCounter}`;
  try {
    await writeFile(temp, text, "utf8");
    await rename(temp, target);
  } catch (error) {
    await rm(temp, { force: true });
    throw error;
  }
}

function uniqueDirs(...groups: (readonly string[] | string | undefined)[]): readonly string[] {
  const out: string[] = [];
  for (const group of groups) {
    if (group === undefined) continue;
    const values = typeof group === "string" ? [group] : group;
    for (const value of values) {
      if (!out.includes(value)) out.push(value);
    }
  }
  return out;
}

function rootedPath(root: string, value: string): string {
  if (root === "" || isAbsolute(value)) return value;
  return resolve(root, value);
}

function rootedDirs(
  root: string,
  ...groups: (readonly string[] | string | undefined)[]
): readonly string[] {
  return uniqueDirs(
    ...groups.map((group) => {
      if (group === undefined) return undefined;
      const values = typeof group === "string" ? [group] : group;
      return values.map((value) => rootedPath(root, value));
    }),
  );
}

function rootedLayer(layer: StateLayer, root: string): StateLayer {
  return {
    ...layer,
    componentsDir: undefined,
    componentsDirs: rootedDirs(root, layer.componentsDirs, layer.componentsDir),
    primitivesDir: undefined,
    primitivesDirs: rootedDirs(root, layer.primitivesDirs, layer.primitivesDir),
    stylesFile: layer.stylesFile === undefined ? undefined : rootedPath(root, layer.stylesFile),
  };
}

function mergeLayer(state: MutableState, layer: StateLayer): void {
  for (const key of ["brands", "palettes", "spacings"] as const) {
    if (layer[key] !== undefined) Object.assign(state[key], layer[key]);
  }
  if (layer.icons !== undefined) Object.assign(state.icons, layer.icons);
  state.componentsDirs = uniqueDirs(
    state.componentsDirs,
    layer.componentsDirs,
    layer.componentsDir,
  );
  state.primitivesDirs = uniqueDirs(
    state.primitivesDirs,
    layer.primitivesDirs,
    layer.primitivesDir,
  );
  if (layer.prefix !== undefined) state.prefix = layer.prefix;
  if (layer.specifierPrefix !== undefined) {
    assertSpecifierPrefix(layer.specifierPrefix);
    state.specifierPrefix = layer.specifierPrefix;
  }
  if (layer.stylesFile !== undefined) state.stylesFile = layer.stylesFile;
  if (layer.utilities !== undefined) state.utilities = layer.utilities;
  if (layer.strictness !== undefined) state.strictness = layer.strictness;
  if (layer.include !== undefined) state.include = layer.include;
}

function isBuiltinLanguage(name: string): boolean {
  return name === "base" || isDesignLanguage(name);
}

function assertBrandDocument(name: string, document: unknown): asserts document is ThemeDocument {
  if (!isPlainRecord(document)) {
    throw new Error(`[spin] design system: brand "${name}" must be a token document object`);
  }
}

function customParents(name: string, brands: Record<string, ThemeDocument>): readonly string[] {
  const found: string[] = [];
  const visited = new Set<string>([name]);
  let document: unknown = brands[name];
  assertBrandDocument(name, document);
  while (document !== undefined) {
    const parent = document["$extends"];
    if (typeof parent !== "string" || isBuiltinLanguage(parent)) break;
    if (visited.has(parent)) {
      throw new Error(`[spin] design system: circular $extends chain at "${parent}"`);
    }
    if (!Object.hasOwn(brands, parent)) {
      throw new Error(`[spin] design system: brand "${name}" extends unknown brand "${parent}"`);
    }
    visited.add(parent);
    found.push(parent);
    document = brands[parent];
    assertBrandDocument(parent, document);
  }
  return found;
}

function resolveBrand(
  document: ThemeDocument,
  brands: Record<string, ThemeDocument>,
  visited: ReadonlySet<string> = new Set(),
  name = "brand",
): ThemeDocument {
  assertBrandDocument(name, document);
  const parent = document["$extends"];
  if (typeof parent !== "string" || isBuiltinLanguage(parent)) return document;
  if (visited.has(parent)) {
    throw new Error(`[spin] design system: circular $extends chain at "${parent}"`);
  }
  const base = brands[parent];
  if (base === undefined) {
    throw new Error(
      `[spin] design system: unknown $extends brand "${parent}" — expected a design system brand or a design language`,
    );
  }
  const next = new Set(visited);
  next.add(parent);
  return mergeThemeDocuments(resolveBrand(base, brands, next, parent), document);
}

export function createDesignSystem<
  Brands extends Record<string, ThemeDocument> = Record<string, ThemeDocument>,
  Palettes extends Record<string, ThemeDocument> = Record<string, ThemeDocument>,
  Spacings extends Record<string, ThemeDocument> = Record<string, ThemeDocument>,
>(
  manifest: DesignSystemManifest<Brands, Palettes, Spacings>,
  options: DesignSystemOptions = {},
): DesignSystem<Brands, Palettes, Spacings> {
  if (!isPlainRecord(manifest)) {
    throw new Error("[spin] design system: manifest must be an object");
  }
  if (typeof manifest.root !== "string") {
    throw new Error(`[spin] design system: manifest "root" must be a string`);
  }
  const root = manifest.root === "" ? "" : resolve(manifest.root);
  const ancestors: DesignSystem[] = [];
  const visited = new Set<DesignSystem>();
  for (let cursor = options.extends; cursor !== undefined;) {
    if (visited.has(cursor)) {
      throw new Error("[spin] design system: circular extends chain");
    }
    visited.add(cursor);
    ancestors.unshift(cursor);
    cursor = parents.get(cursor);
  }

  const state: MutableState = {
    brands: {},
    palettes: {},
    spacings: {},
    prefix: undefined,
    specifierPrefix: undefined,
    icons: {},
    componentsDirs: [],
    primitivesDirs: [],
    stylesFile: undefined,
    utilities: undefined,
    strictness: undefined,
    include: undefined,
  };
  for (const ancestor of ancestors) mergeLayer(state, ancestor);
  mergeLayer(state, rootedLayer(manifest, root));
  mergeLayer(state, rootedLayer(options, root));

  const available = Object.keys(state.brands).sort();

  function invoke(
    call: DesignSystemCallOptions<Extract<keyof Brands, string>> = {},
  ): SpinIntegration {
    const requested = call.brand;
    const selected =
      requested === undefined && available.length === 1
        ? [available[0]!]
        : requested === undefined || requested === "*"
          ? available
          : [requested];
    if (requested !== undefined && requested !== "*" && !Object.hasOwn(state.brands, requested)) {
      throw new Error(
        `[spin] design system: unknown brand "${requested}" — available brands: ${available.join(", ")}`,
      );
    }

    const parentNames = new Set<string>();
    for (const name of selected) {
      for (const parent of customParents(name, state.brands)) parentNames.add(parent);
    }
    const themes: Record<string, ThemeDocument> = {};
    for (const name of selected) {
      themes[name] = resolveBrand(state.brands[name]!, state.brands, undefined, name);
    }
    for (const name of parentNames) {
      themes[name] = resolveBrand(state.brands[name]!, state.brands, undefined, name);
    }

    const brand = selected.length === 1 ? selected[0] : undefined;
    const integration = {
      themes,
      ...(root !== "" ? { dsRoot: root } : {}),
      componentsDir: state.componentsDirs.at(-1),
      componentsDirs: state.componentsDirs,
      primitivesDir: state.primitivesDirs.at(-1),
      primitivesDirs: state.primitivesDirs,
      icons: state.icons,
      utilities: call.utilities ?? state.utilities,
      strictness: call.strictness ?? state.strictness,
      include: call.include ?? state.include,
      stylesFile: state.stylesFile,
      prefix: state.prefix,
      specifierPrefix: state.specifierPrefix,
      brand,
      palettes: Object.keys(state.palettes).length > 0 ? state.palettes : undefined,
      spacings: Object.keys(state.spacings).length > 0 ? state.spacings : undefined,
    };
    return integration;
  }

  const designSystem: DesignSystem<Brands, Palettes, Spacings> = Object.assign(invoke, {
    kind: "spin-design-system" as const,
    root,
    prefix: state.prefix,
    specifierPrefix: state.specifierPrefix,
    brands: state.brands as Brands,
    palettes: state.palettes as Palettes,
    spacings: state.spacings as Spacings,
    icons: { ...state.icons },
    componentsDirs: [...state.componentsDirs],
    primitivesDirs: [...state.primitivesDirs],
    stylesFile: state.stylesFile,
  });
  parents.set(designSystem, options.extends);
  return designSystem;
}

interface GeneratedImport {
  readonly name: string;
  readonly specifier: string;
}

async function statOrUndefined(path: string) {
  try {
    return await stat(path);
  } catch {
    return undefined;
  }
}

function isFile(path: string): Promise<boolean> {
  return statOrUndefined(path).then((entry) => entry?.isFile() ?? false);
}

function isDirectory(path: string): Promise<boolean> {
  return statOrUndefined(path).then((entry) => entry?.isDirectory() ?? false);
}

async function readJsonOrUndefined(path: string): Promise<unknown> {
  const text = await readTextOrUndefined(path);
  if (text === undefined) return undefined;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return undefined;
  }
}

async function filesIn(dir: string): Promise<readonly string[]> {
  try {
    return (await readdir(dir, { withFileTypes: true }))
      .filter((entry) => entry.isFile())
      .map((entry) => entry.name)
      .sort();
  } catch {
    return [];
  }
}

function iconCollection(value: unknown): string | undefined {
  if (!isPlainRecord(value) || !isPlainRecord(value.icons)) return undefined;
  return typeof value.icons.collection === "string" ? value.icons.collection : undefined;
}

function variableName(parts: readonly string[]): string {
  const raw = parts.map((part) => part.replace(/[^A-Za-z0-9_$]/g, "_")).join("_");
  return /^[A-Za-z_$]/.test(raw) ? raw : `_${raw}`;
}

export interface ManifestBrandLayout {
  readonly tokens: boolean;
  readonly collection?: string;
  readonly palettes: readonly string[];
  readonly spacings: readonly string[];
}

export interface ManifestLayout {
  readonly brands: Readonly<Record<string, ManifestBrandLayout>>;
  readonly styles: boolean;
  readonly components: boolean;
  readonly primitives: boolean;
  readonly specifierPrefix?: string;
  readonly javascript?: boolean;
}

/** The manifest text for a layout without touching disk. */
export function renderDesignSystemManifest(layout: ManifestLayout): string {
  if (layout.specifierPrefix !== undefined) assertSpecifierPrefix(layout.specifierPrefix);
  const imports: GeneratedImport[] = [];
  const used = new Set<string>();
  const addImport = (specifier: string, parts: readonly string[]): string => {
    const base = variableName(parts);
    let name = base;
    let suffix = 2;
    while (used.has(name)) name = `${base}${suffix++}`;
    used.add(name);
    imports.push({ name, specifier });
    return name;
  };

  const brands: string[] = [];
  const palettes: string[] = [];
  const spacings: string[] = [];
  let collection: string | undefined;

  for (const brand of Object.keys(layout.brands).sort()) {
    const entry = layout.brands[brand]!;
    if (!entry.tokens) continue;
    const tokens = addImport(`./${brand}/tokens.json`, [brand, "tokens"]);
    brands.push(`    ${JSON.stringify(brand)}: ${tokens},`);
    if (collection === undefined && entry.collection !== undefined) collection = entry.collection;
    for (const name of entry.palettes) {
      const token = addImport(`./${brand}/themes/${name}.palette.json`, [brand, name, "palette"]);
      palettes.push(`    ${JSON.stringify(name)}: ${token},`);
    }
    for (const name of entry.spacings) {
      const token = addImport(`./${brand}/themes/${name}.spacing.json`, [brand, name, "spacing"]);
      spacings.push(`    ${JSON.stringify(name)}: ${token},`);
    }
  }

  const suffix = layout.javascript === true ? "" : " as const";
  const lines = ["// Generated by Spin. Do not edit."];
  for (const item of imports) {
    lines.push(`import ${item.name} from ${JSON.stringify(item.specifier)} with { type: "json" };`);
  }
  lines.push("", "export default {", "  root: import.meta.dirname,");
  lines.push("  brands: {", ...brands, `  }${suffix},`);
  if (palettes.length > 0) {
    lines.push("  palettes: {", ...palettes.sort(), `  }${suffix},`);
  }
  if (spacings.length > 0) {
    lines.push("  spacings: {", ...spacings.sort(), `  }${suffix},`);
  }
  if (collection !== undefined) {
    lines.push(`  icons: { collection: ${JSON.stringify(collection)} }${suffix},`);
  }
  if (layout.specifierPrefix !== undefined) {
    lines.push(`  specifierPrefix: ${JSON.stringify(layout.specifierPrefix)},`);
  }
  if (layout.styles) lines.push(`  stylesFile: ${JSON.stringify(`./${STYLES_FILENAME}`)},`);
  if (layout.components) lines.push(`  componentsDirs: ["./components"]${suffix},`);
  if (layout.primitives) {
    lines.push(`  primitivesDirs: [${JSON.stringify(`./${PRIMITIVES_DIR}`)}]${suffix},`);
  }
  lines.push(`}${suffix};`);
  return `${lines.join("\n")}\n`;
}

async function designSystemManifestLayout(
  spinDir: string,
  specifierPrefix?: string,
): Promise<ManifestLayout> {
  if (specifierPrefix !== undefined) assertSpecifierPrefix(specifierPrefix);
  // Regeneration without a prefix keeps the declared one; brand edits rewrite this file.
  if (specifierPrefix === undefined) {
    for (const manifestFile of [MANIFEST_GEN_FILENAME, MANIFEST_GEN_JS_FILENAME]) {
      const previous = await readTextOrUndefined(join(spinDir, manifestFile));
      const held = previous === undefined ? undefined : /specifierPrefix:\s*"([^"]+)"/.exec(previous)?.[1];
      if (held !== undefined && isSpecifierPrefix(held)) {
        specifierPrefix = held;
        break;
      }
    }
  }
  const brandDirs = (await readdir(spinDir, { withFileTypes: true }))
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
  const brands: Record<string, ManifestBrandLayout> = {};
  for (const brand of brandDirs) {
    const dir = join(spinDir, brand);
    if (!(await isFile(join(dir, "tokens.json")))) continue;
    let collection: string | undefined;
    if (await isFile(join(dir, "brand.json"))) {
      collection = iconCollection(await readJsonOrUndefined(join(dir, "brand.json")));
    }
    const palettes: string[] = [];
    const spacings: string[] = [];
    for (const file of await filesIn(join(dir, "themes"))) {
      if (file.endsWith(".palette.json")) palettes.push(file.slice(0, -".palette.json".length));
      else if (file.endsWith(".spacing.json")) spacings.push(file.slice(0, -".spacing.json".length));
    }
    brands[brand] = {
      tokens: true,
      ...(collection === undefined ? {} : { collection }),
      palettes,
      spacings,
    };
  }
  return {
    brands,
    styles: await isFile(join(spinDir, STYLES_FILENAME)),
    components: await isDirectory(join(spinDir, "components")),
    primitives: await isDirectory(join(spinDir, PRIMITIVES_DIR)),
    ...(specifierPrefix === undefined ? {} : { specifierPrefix }),
  };
}

export async function generateDesignSystemManifest(
  spinDir: string,
  specifierPrefix?: string,
): Promise<string> {
  return renderDesignSystemManifest(await designSystemManifestLayout(spinDir, specifierPrefix));
}

/**
 * Package mode: write `spin/package.json` naming the specifier prefix, with
 * exports only for files that exist; regeneration keeps the declared name.
 */
export async function writeDesignSystemPackage(
  spinDir: string,
  specifierPrefix?: string,
): Promise<string | undefined> {
  if (specifierPrefix !== undefined) assertSpecifierPrefix(specifierPrefix);
  const target = join(spinDir, "package.json");
  if (specifierPrefix === undefined) {
    const held = await readJsonOrUndefined(target);
    if (isPlainRecord(held) && typeof held.name === "string" && isSpecifierPrefix(held.name)) {
      specifierPrefix = held.name;
    }
  }
  if (specifierPrefix === undefined) return undefined;
  const exportsMap: Record<string, string> = { ".": "./index.ts" };
  if (await isFile(join(spinDir, PRIMITIVES_DIR, "index.ts"))) {
    exportsMap[`./${PRIMITIVES_DIR}`] = `./${PRIMITIVES_DIR}/index.ts`;
  }
  if (await isFile(join(spinDir, STYLES_FILENAME))) {
    exportsMap[`./${STYLES_FILENAME}`] = `./${STYLES_FILENAME}`;
  }
  const text = `${JSON.stringify({ name: specifierPrefix, type: "module", exports: exportsMap }, null, 2)}\n`;
  await writeTextIfChanged(target, text);
  return target;
}

export async function writeDesignSystemManifest(
  spinDir: string,
  specifierPrefix?: string,
): Promise<string> {
  const layout = await designSystemManifestLayout(spinDir, specifierPrefix);
  const target = join(spinDir, MANIFEST_GEN_FILENAME);
  await writeTextIfChanged(target, renderDesignSystemManifest(layout));
  const jsTarget = join(spinDir, MANIFEST_GEN_JS_FILENAME);
  if (await isFile(jsTarget)) {
    await writeTextIfChanged(jsTarget, renderDesignSystemManifest({ ...layout, javascript: true }));
  }
  return target;
}
