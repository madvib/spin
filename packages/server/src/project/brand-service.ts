/**
 * Brand mutations: create, rename, copy, and per-facet writes under the
 * themes directory. Refusals name brand + file + issue; nothing partial
 * is written when validation fails.
 */
import {
  brandParentDocument,
  brandParentNames,
  compose,
  designLanguages,
  isDesignLanguage,
  mergeThemeDocuments,
  seedPalette,
  suggestionFaces,
  typeSuggestions,
  validateTheme,
  type PaletteSeed,
  type ThemeDocument,
} from "@spinjs/theme";
import { parentOfLayers, readBrandLayers, readThemeJson, isRecord } from "./brand.ts";
import { MANIFEST_GEN_FILENAME, PROJECT_DIR } from "./facts.ts";
import { isSpecifierPrefix } from "./integration.ts";
import { authoringWriteError } from "./ownership.ts";
import { resolveProjectDir } from "./resolve-dir.ts";
import type { BrandCreateOptions, BrandReport, BrandWriteResult, WriteResult } from "./schema.ts";

/** Brand mutations keep the generated manifest in step with the brands on disk. */
async function refreshBrandManifest(
  spinDir: string,
  projectRoot: string,
  specifierPrefix?: string,
): Promise<void> {
  // Disk-bound modules: static imports would pull node: into the browser bundle.
  const { existsSync } = await import("node:fs");
  const { join } = await import("node:path");
  if (
    specifierPrefix === undefined &&
    !existsSync(join(spinDir, "index.ts")) &&
    !existsSync(join(spinDir, MANIFEST_GEN_FILENAME))
  ) return;
  const { writeDesignSystemManifest } = await import("./design-system.ts");
  await writeDesignSystemManifest(spinDir, specifierPrefix);
  if (existsSync(join(spinDir, MANIFEST_GEN_FILENAME))) {
    const { writeProjectBrandTypes } = await import("./brand-types.ts");
    await writeProjectBrandTypes(projectRoot);
  }
}

/** What `setPalette` seeds from: one primary, and the ramp behind it. */
export interface BrandPaletteSeed {
  readonly primary: string;
  readonly neutral?: string;
}

/** What `setType` states: faces, and the icon stroke beside them. */
export interface BrandTypeChoice {
  readonly display?: string;
  readonly body?: string;
  readonly mono?: string;
  readonly suggestion?: string;
  readonly icons?: string;
  readonly stroke?: string;
}

const BRAND_NAME = /^[a-z0-9][a-z0-9-]*$/i;
const BRAND_FILE = "brand.json";
const TOKENS_FILE = "tokens.json";
const LANGUAGE_NAMES = brandParentNames().join(", ");

function brandError(brand: string, file: string, issue: string): string {
  return `spin: brand "${brand}" in "${file}" is invalid: ${issue}`;
}

function tokensError(brand: string, issue: string): string {
  return brandError(brand, `${brand}/${TOKENS_FILE}`, issue);
}

function invalidName(name: string): BrandWriteResult {
  return { error: `a brand name is a file stem, and "${name}" is not one` };
}

function errorOf(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

async function writeGuard(root: string): Promise<string | null> {
  try {
    return await authoringWriteError(root);
  } catch (err) {
    return errorOf(err);
  }
}

/** The themes directory on the filesystem. */
async function themesDirOf(root: string, themesDir?: string): Promise<string> {
  const value = themesDir ?? PROJECT_DIR;
  const resolved = await resolveProjectDir(root, value, "themes");
  if (resolved.file) {
    throw new Error(`cannot seat a brand in '${value}': it names one file`);
  }
  return resolved.path;
}

function themeJson(document: unknown): string {
  return JSON.stringify(document, null, 2) + "\n";
}

/** First of `names` readable as a file under `dir`, or null. */
async function firstPresentFile(dir: string, names: readonly string[]): Promise<string | null> {
  const { readFile } = await import("node:fs/promises");
  const { join } = await import("node:path");
  for (const name of names) {
    try {
      await readFile(join(dir, name), "utf8");
      return name;
    } catch {
      // Not this file.
    }
  }
  return null;
}

/** Makes a brand: its directory and its definition. Never overwrites an existing brand. */
export async function createBrand(options: BrandCreateOptions): Promise<BrandWriteResult> {
  const { mkdir, writeFile } = await import("node:fs/promises");
  const { join } = await import("node:path");
  if (!BRAND_NAME.test(options.name)) return invalidName(options.name);
  if (options.specifierPrefix !== undefined && !isSpecifierPrefix(options.specifierPrefix)) {
    return {
      error: `"specifierPrefix" must be a package name ("@scope/name" or "name"), got ${JSON.stringify(options.specifierPrefix)}`,
    };
  }
  const blocked = await writeGuard(options.root);
  if (blocked !== null) return { error: blocked };
  try {
    const dir = await themesDirOf(options.root, options.themesDir);
    const brandDir = join(dir, options.name);
    await mkdir(brandDir, { recursive: true });
    const definitionFile = join(brandDir, BRAND_FILE);
    if ((await firstPresentFile(brandDir, [BRAND_FILE, TOKENS_FILE])) !== null) {
      return { error: `a brand named ${options.name} already exists` };
    }
    const definition: Record<string, unknown> = { name: options.name };
    if (options.description !== undefined && options.description !== "") {
      definition["description"] = options.description;
    }
    await writeFile(definitionFile, themeJson(definition), "utf8");
    await refreshBrandManifest(dir, options.root, options.specifierPrefix);
    return { error: null };
  } catch (err) {
    return { error: errorOf(err) };
  }
}

/** Renames a brand: its directory, the `name` inside, and any layer `$extends` naming it. */
export async function renameBrand(
  root: string,
  brand: string,
  to: string,
  themesDir?: string,
): Promise<BrandWriteResult> {
  const { rename, writeFile } = await import("node:fs/promises");
  const { join } = await import("node:path");
  if (!BRAND_NAME.test(to)) return invalidName(to);
  const blocked = await writeGuard(root);
  if (blocked !== null) return { error: blocked };
  try {
    const dir = await themesDirOf(root, themesDir);
    const fromDir = join(dir, brand);
    const toDir = join(dir, to);
    if ((await firstPresentFile(fromDir, [BRAND_FILE, TOKENS_FILE])) === null) {
      return { error: `no brand named ${brand}` };
    }
    if ((await firstPresentFile(toDir, [BRAND_FILE, TOKENS_FILE])) !== null) {
      return { error: `a brand named ${to} already exists` };
    }
    await rename(fromDir, toDir);
    const definitionFile = join(toDir, BRAND_FILE);
    const definition = await readThemeJson(definitionFile);
    if (definition?.["name"] === brand) {
      await writeFile(definitionFile, themeJson({ ...definition, name: to }), "utf8");
    }
    for (const entry of await readBrandLayers(toDir, dir)) {
      if (entry.layer["$extends"] === brand) {
        await writeFile(entry.file, themeJson({ ...entry.layer, $extends: to }), "utf8");
      }
    }
    await refreshBrandManifest(dir, root);
    return { error: null };
  } catch (err) {
    return { error: errorOf(err) };
  }
}

/** Names the brand's design language: writes `$extends` in `tokens.json`. */
export async function setBrandDesignLanguage(
  root: string,
  brand: string,
  language: string,
  themesDir?: string,
): Promise<BrandWriteResult> {
  const { writeFile } = await import("node:fs/promises");
  const { join } = await import("node:path");
  if (brandParentDocument(language) === undefined) {
    return {
      error: tokensError(brand, `unknown design language "${language}" — expected one of ${LANGUAGE_NAMES}`),
    };
  }
  const blocked = await writeGuard(root);
  if (blocked !== null) return { error: blocked };
  try {
    const dir = await themesDirOf(root, themesDir);
    const tokensFile = join(dir, brand, TOKENS_FILE);
    const tokens = (await readThemeJson(tokensFile)) ?? {};
    const next: ThemeDocument = { ...tokens, $extends: language };
    if (!next["modes"]) next["modes"] = ["light", "dark"];
    const text = themeJson(next);
    await writeFile(tokensFile, text, "utf8");
    return { error: null, tokensJson: text };
  } catch (err) {
    return { error: errorOf(err) };
  }
}

/** Copies one brand directory to seed another. Refuses missing source and existing target. */
export async function copyBrandDirectory(
  root: string,
  from: string,
  name: string,
  themesDir?: string,
): Promise<WriteResult> {
  const { cp, mkdir, stat } = await import("node:fs/promises");
  const { join } = await import("node:path");
  if (!BRAND_NAME.test(name)) return invalidName(name);
  const blocked = await writeGuard(root);
  if (blocked !== null) return { error: blocked };
  try {
    const dir = await themesDirOf(root, themesDir);
    const source = join(dir, from);
    const target = join(dir, name);
    let isBrand = false;
    try {
      isBrand = (await stat(source)).isDirectory() && (await stat(join(source, TOKENS_FILE))).isFile();
    } catch {
      isBrand = false;
    }
    if (!isBrand) {
      return { error: `no brand named ${from} — expected a brand directory in '${dir}'` };
    }
    try {
      await stat(target);
      return { error: `a brand named ${name} already exists` };
    } catch {
      // No target: the copy lands.
    }
    await mkdir(target, { recursive: true });
    await cp(source, target, { recursive: true });
    await refreshBrandManifest(dir, root);
    return { error: null };
  } catch (err) {
    return { error: errorOf(err) };
  }
}

/** Seeds the brand's palette from one primary. Nothing is written when the seed fails validation. */
export async function setBrandPalette(
  root: string,
  brand: string,
  seed: BrandPaletteSeed,
  themesDir?: string,
): Promise<BrandWriteResult> {
  const { mkdir, writeFile } = await import("node:fs/promises");
  const { join } = await import("node:path");
  const blocked = await writeGuard(root);
  if (blocked !== null) return { error: blocked };
  try {
    const dir = await themesDirOf(root, themesDir);
    const brandDir = join(dir, brand);
    const tokensFile = join(brandDir, TOKENS_FILE);
    const tokens = await readThemeJson(tokensFile);
    if (tokens === undefined) {
      if ((await readThemeJson(join(brandDir, BRAND_FILE))) === undefined) {
        return { error: tokensError(brand, `no brand named ${brand} — create it first`) };
      }
      return { error: tokensError(brand, `no design language set — set one before seeding a palette`) };
    }
    const parentName = tokens["$extends"];
    if (typeof parentName !== "string" || brandParentDocument(parentName) === undefined) {
      return {
        error: tokensError(
          brand,
          typeof parentName === "string"
            ? `unknown design language "${parentName}" — expected one of ${LANGUAGE_NAMES}`
            : `no design language set — set one before seeding a palette`,
        ),
      };
    }
    const paletteSeed: PaletteSeed = {
      primary: seed.primary,
      ...(seed.neutral === undefined ? {} : { neutral: seed.neutral }),
    };
    const seeded = seedPalette(parentName, paletteSeed);
    if (seeded.layer === undefined) {
      return {
        error: tokensError(brand, seeded.issues.join("; ") || "the seeded palette is invalid"),
      };
    }
    const layer = seeded.layer["color"] as ThemeDocument;
    const next = mergeThemeDocuments(tokens, { color: layer, modes: seeded.layer["modes"] } as ThemeDocument);
    const report = validateTheme(mergeThemeDocuments(next, { $extends: parentName }) as ThemeDocument);
    if (!report.valid) {
      const details = report.issues
        .map((issue) => `${issue.path ? `${issue.path}: ` : ""}${issue.message}`)
        .join("; ");
      return { error: tokensError(brand, details || "the seeded palette is invalid") };
    }
    await mkdir(brandDir, { recursive: true });
    const text = themeJson(next);
    await writeFile(tokensFile, text, "utf8");
    return { error: null, tokensJson: text };
  } catch (err) {
    return { error: errorOf(err) };
  }
}

/** Sets the brand's type: faces per suggestion or explicit choice, plus icon metadata on `brand.json`. */
export async function setBrandType(
  root: string,
  brand: string,
  choice: BrandTypeChoice,
  themesDir?: string,
): Promise<BrandWriteResult> {
  const { mkdir, writeFile } = await import("node:fs/promises");
  const { join } = await import("node:path");
  const blocked = await writeGuard(root);
  if (blocked !== null) return { error: blocked };
  try {
    const dir = await themesDirOf(root, themesDir);
    const brandDir = join(dir, brand);
    const tokensFile = join(brandDir, TOKENS_FILE);
    const definitionFile = join(brandDir, BRAND_FILE);
    const tokens = await readThemeJson(tokensFile);
    if (tokens === undefined) {
      return { error: tokensError(brand, `no brand named ${brand} — create it first`) };
    }
    const suggestions = typeSuggestions();
    if (choice.suggestion !== undefined && !suggestions.some((entry) => entry.language === choice.suggestion)) {
      return {
        error: tokensError(
          brand,
          `unknown type suggestion "${choice.suggestion}" — expected one of ${suggestions.map((entry) => entry.language).join(", ")}`,
        ),
      };
    }
    const parentName = tokens["$extends"];
    const parent = typeof parentName === "string" && isDesignLanguage(parentName) ? designLanguages[parentName] : undefined;
    const pairing = choice.suggestion !== undefined
      ? suggestions.find((entry) => entry.language === choice.suggestion)
      : parent !== undefined && typeof parentName === "string"
      ? suggestions.find((entry) => entry.language === parentName)
      : undefined;
    const faces: Record<string, { $value: string }> = {
      ...(pairing === undefined ? {} : suggestionFaces(pairing)),
      ...(choice.display === undefined ? {} : {
        heading: { $value: choice.display },
        display: { $value: choice.display },
      }),
      ...(choice.body === undefined ? {} : {
        sans: { $value: choice.body },
        body: { $value: choice.body },
      }),
      ...(choice.mono === undefined ? {} : { mono: { $value: choice.mono } }),
    };
    if (Object.keys(faces).length === 0) {
      return {
        error: tokensError(brand, `no faces named — suggest a language or state display, body, or mono`),
      };
    }
    const font = { family: faces };
    const next = mergeThemeDocuments(tokens, { font } as ThemeDocument);
    await mkdir(brandDir, { recursive: true });
    const text = themeJson(next);
    await writeFile(tokensFile, text, "utf8");
    if (choice.icons !== undefined || choice.stroke !== undefined) {
      const definition: Record<string, unknown> =
        (await readThemeJson(definitionFile)) ?? { name: brand };
      const priorIcons = definition["icons"];
      const icons = { ...(isRecord(priorIcons) ? priorIcons : {}) };
      if (choice.icons !== undefined) icons["collection"] = choice.icons;
      if (choice.stroke !== undefined) icons["stroke"] = choice.stroke;
      await writeFile(definitionFile, themeJson({ ...definition, icons }), "utf8");
    }
    return { error: null, tokensJson: text };
  } catch (err) {
    return { error: errorOf(err) };
  }
}

/** Reads of a brand follow the integration's owning themes root without granting writes. */
async function brandReadLocation(
  root: string,
  themesDir?: string,
): Promise<{ root: string; themesDir?: string }> {
  if (themesDir !== undefined) return { root, themesDir };
  const { loadSpinIntegration, cachedIntegration } = await import("./integration.ts");
  await loadSpinIntegration(root);
  const loaded = cachedIntegration(root);
  const dsRoot = loaded?.integration.dsRoot;
  if (loaded === undefined || loaded.source === "embedded" || dsRoot === undefined || dsRoot === "") {
    return { root };
  }
  return { root, themesDir: dsRoot };
}

/** Reads a brand: its definition, its layers, and the composition's judgment. */
export async function getBrand(
  root: string,
  brand: string,
  themesDir?: string,
): Promise<BrandReport> {
  const { join, relative } = await import("node:path");
  const location = await brandReadLocation(root, themesDir);
  const dir = await themesDirOf(location.root, location.themesDir);
  const brandDir = join(dir, brand);
  const definition = await readThemeJson(join(brandDir, BRAND_FILE));
  if (definition === undefined) {
    return {
      name: brand,
      definition: {},
      layers: {},
      composed: undefined,
      valid: false,
      issues: [{ layer: "definition", path: "", message: `no brand named ${brand}` }],
    };
  }
  const tagged = await readBrandLayers(brandDir, dir);
  const layers: Record<string, ThemeDocument> = {};
  for (const entry of tagged) {
    layers[relative(brandDir, entry.file)] = entry.layer;
  }
  if (tagged.length === 0) {
    return {
      name: brand,
      definition,
      layers,
      composed: undefined,
      valid: false,
      issues: [{ layer: "tokens", path: "", message: `brand "${brand}" holds no token layers` }],
    };
  }
  const parent = parentOfLayers(tagged);
  if (parent.name !== undefined && parent.document === undefined) {
    return {
      name: brand,
      definition,
      layers,
      composed: undefined,
      valid: false,
      issues: [{
        layer: "layer[0]",
        path: "$extends",
        message: `unknown design language "${parent.name}" — expected one of ${LANGUAGE_NAMES}`,
      }],
    };
  }
  const result = compose(
    tagged.map((entry) => entry.layer),
    parent.document,
  );
  if (parent.name !== undefined && result.document !== undefined) {
    result.document["$extends"] = parent.name;
  }
  return {
    name: brand,
    definition,
    layers,
    composed: result.document,
    valid: result.valid,
    issues: [...result.issues],
  };
}
