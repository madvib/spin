/**
 * Project brands: layered theme documents under the themes directory.
 * A brand directory serves a theme only when it holds `tokens.json`;
 * facets (`*.palette.json` / `*.spacing.json`) serve under their own
 * axes, flat or inside a brand.
 */
import { compose } from "@spinjs/theme";
import type { ThemeDocument } from "@spinjs/theme";
import {
  brandParentDocument,
  brandParentNames,
  validatePaletteFacet,
  validateSpacingFacet,
} from "@spinjs/theme";
import { PROJECT_DIR } from "./facts.ts";
import { resolveProjectDir } from "./resolve-dir.ts";

const REFERENCE_FILE = "reference.json";
const TOKENS_FILE = "tokens.json";
const THEMES_DIR = "themes";
const JSON_SUFFIX = ".json";
const PALETTE_SUFFIX = ".palette";
const SPACING_SUFFIX = ".spacing";

/** The three axes a project serves, classified by suffix. */
export interface ThemeFacets {
  themes: Record<string, ThemeDocument>;
  palettes: Record<string, ThemeDocument>;
  spacings: Record<string, ThemeDocument>;
}

/** Plain-object test for parsed JSON boundaries. */
export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** A brand icon map as authored: library, default style, and name refs. */
export interface BrandIconMap {
  readonly library: string;
  readonly style: string;
  readonly icons: Readonly<Record<string, string>>;
}

/** Merge brand-map layers (root first) over the starter map, per key. Non-object layers/entries are skipped. */
export function mergeBrandIconMaps(
  layers: readonly Record<string, unknown>[],
  starter: BrandIconMap,
): BrandIconMap {
  let library = starter.library;
  let style = starter.style;
  const icons: Record<string, string> = { ...starter.icons };
  for (const layer of layers) {
    if (!isRecord(layer)) continue;
    if (typeof layer["library"] === "string") library = layer["library"] as string;
    if (typeof layer["style"] === "string") style = layer["style"] as string;
    const entries = layer["icons"];
    if (isRecord(entries)) {
      for (const [name, ref] of Object.entries(entries)) {
        if (typeof ref === "string") icons[name] = ref;
      }
    }
  }
  return { library, style, icons };
}

export function brandIconDeclarations(
  prefixes: readonly string[],
  names: ReadonlySet<string>,
  styles: readonly string[],
): string {
  const union = (keys: ReadonlySet<string>): string =>
    [...keys].sort().map((key) => JSON.stringify(key)).join(" | ") || "never";
  const body = [
    `  export type IconName = ${union(names)};`,
    `  export type IconStyle = ${union(new Set(styles))};`,
    "  export function icon(name: IconName, opts?: { style?: IconStyle; size?: string }): string;",
  ];
  return prefixes.flatMap((prefix) => [`declare module "${prefix}/icons" {`, ...body, "}", ""]).join("\n");
}

/**
 * Read a theme JSON document, or undefined when the file is missing,
 * unparseable, or not a plain object. Dynamic import keeps node: out
 * of browser bundles that include this module graph.
 */
export async function readThemeJson(file: string): Promise<ThemeDocument | undefined> {
  const { readFile } = await import("node:fs/promises");
  try {
    const parsed: unknown = JSON.parse(await readFile(file, "utf8"));
    return isRecord(parsed) ? (parsed as ThemeDocument) : undefined;
  } catch {
    return undefined;
  }
}

/** Layers in composition order: global reference first, then the brand's tokens. */
export async function readBrandLayers(
  brandDir: string,
  themesRoot: string,
): Promise<{ file: string; layer: ThemeDocument }[]> {
  const { join } = await import("node:path");
  const tagged: { file: string; layer: ThemeDocument }[] = [];
  const reference = await readThemeJson(join(themesRoot, REFERENCE_FILE));
  if (reference !== undefined) {
    tagged.push({ file: join(themesRoot, REFERENCE_FILE), layer: reference });
  }
  const tokens = await readThemeJson(join(brandDir, TOKENS_FILE));
  if (tokens !== undefined) tagged.push({ file: join(brandDir, TOKENS_FILE), layer: tokens });
  return tagged;
}

/**
 * The design language the layers name, tokens winning over reference.
 * A string name with no known language returns it with no document so
 * callers can refuse it by name.
 */
export function parentOfLayers(
  tagged: readonly { file: string; layer: ThemeDocument }[],
): { name: string; document: ThemeDocument | undefined } | { name: undefined; document: undefined } {
  for (let i = tagged.length - 1; i >= 0; i--) {
    const name = tagged[i]!.layer["$extends"];
    if (typeof name !== "string") continue;
    return { name, document: brandParentDocument(name) };
  }
  return { name: undefined, document: undefined };
}

/** One brand directory, composed to the document the build serves. */
export async function composeBrand(dir: string, themesRoot: string): Promise<ThemeDocument | undefined> {
  const tagged = await readBrandLayers(dir, themesRoot);
  if (tagged.length === 0) return undefined;
  const parent = parentOfLayers(tagged);
  if (parent.name !== undefined && parent.document === undefined) {
    throw new Error(
      `spin: brand "${dir}" is invalid: unknown design language "${parent.name}" in $extends — expected one of ${
        brandParentNames().join(", ")
      }`,
    );
  }
  const result = compose(
    tagged.map((entry) => entry.layer),
    parent.document,
  );
  if (!result.valid) {
    const details = result.issues
      .map((issue) => {
        const file = issue.layer === "parent"
          ? `design language "${parent.name}"`
          : issue.layer === "composed"
          ? "composed"
          : tagged[Number(issue.layer.slice("layer[".length, -1))]?.file ??
            issue.layer;
        return `${file}: ${issue.path ? `${issue.path}: ` : ""}${issue.message}`;
      })
      .join("; ");
    throw new Error(`spin: brand "${dir}" is invalid: ${details}`);
  }
  if (parent.name !== undefined) result.document["$extends"] = parent.name;
  return result.document;
}

/** A facet file that fails its shape check is refused naming the file. */
function assertFacet(
  file: string,
  kind: "palette" | "spacing",
  document: ThemeDocument,
  owner?: { name: string; theme: ThemeDocument },
): void {
  const report = kind === "palette"
    ? validatePaletteFacet(document, owner?.theme)
    : validateSpacingFacet(document, owner?.theme);
  if (!report.valid) {
    const details = report.issues
      .map((issue) => `${issue.path}: ${issue.message}`)
      .join("; ");
    const scope = owner ? ` for brand "${owner.name}"` : "";
    throw new Error(`spin: facet "${file}"${scope} is invalid: ${report.error ?? details}`);
  }
}

/** File one facet document under its axis, shape-checked. */
function fileFacet(
  facets: ThemeFacets,
  full: string,
  stem: string,
  document: ThemeDocument,
  owner?: string,
): void {
  const axis = stem.endsWith(PALETTE_SUFFIX)
    ? "palette"
    : stem.endsWith(SPACING_SUFFIX)
    ? "spacing"
    : undefined;
  if (axis === undefined) return;
  const name = stem.slice(0, -(axis.length + 1));
  const brands = owner === undefined ? Object.keys(facets.themes) : [owner];
  if (brands.length === 0) assertFacet(full, axis, document);
  for (const brand of brands) {
    assertFacet(full, axis, document, { name: brand, theme: facets.themes[brand]! });
  }
  (axis === "palette" ? facets.palettes : facets.spacings)[name] = document;
}

/**
 * The themes a project's directory holds: one composed brand each.
 * Unparseable files are skipped; facets are shape-checked on load.
 */
export async function loadProjectBrand(
  root: string,
  themesDir = PROJECT_DIR,
): Promise<ThemeFacets> {
  const { readdir, stat } = await import("node:fs/promises");
  const { basename, join } = await import("node:path");
  const resolved = await resolveProjectDir(root, themesDir, "themes");
  const facets: ThemeFacets = { themes: {}, palettes: {}, spacings: {} };
  if (resolved.file) {
    if (!resolved.path.endsWith(JSON_SUFFIX)) return facets;
    const document = await readThemeJson(resolved.path);
    if (document === undefined) return facets;
    facets.themes[basename(resolved.path, JSON_SUFFIX)] = document;
    return facets;
  }
  let entries: string[];
  try {
    entries = await readdir(resolved.path);
  } catch {
    return facets;
  }
  // Sorted so a later brand's facet of the same name wins deterministically.
  const brands: string[] = [];
  const shared: string[] = [];
  for (const entry of entries.sort()) {
    if (entry === REFERENCE_FILE) continue;
    const full = join(resolved.path, entry);
    if (entry.endsWith(JSON_SUFFIX)) {
      const stem = entry.slice(0, -JSON_SUFFIX.length);
      if (!stem.endsWith(PALETTE_SUFFIX) && !stem.endsWith(SPACING_SUFFIX)) continue;
      shared.push(entry);
      continue;
    }
    try {
      if (!(await stat(full)).isDirectory()) continue;
    } catch {
      continue;
    }
    try {
      if (!(await stat(join(full, TOKENS_FILE))).isFile()) continue;
    } catch {
      continue;
    }
    const composed = await composeBrand(full, resolved.path);
    if (composed === undefined) continue;
    brands.push(entry);
    facets.themes[entry] = composed;
  }
  for (const file of shared) {
    const full = join(resolved.path, file);
    const document = await readThemeJson(full);
    if (document !== undefined) fileFacet(facets, full, file.slice(0, -JSON_SUFFIX.length), document);
  }
  for (const brand of brands) {
    const dir = join(resolved.path, brand);
    let files: string[];
    try {
      files = (await readdir(join(dir, THEMES_DIR))).filter((name) =>
        name.endsWith(JSON_SUFFIX)
      ).sort();
    } catch {
      continue;
    }
    for (const file of files) {
      const full = join(dir, THEMES_DIR, file);
      const stem = file.slice(0, -JSON_SUFFIX.length);
      const document = await readThemeJson(full);
      if (document === undefined) continue;
      fileFacet(facets, full, stem, document, brand);
    }
  }
  return facets;
}
