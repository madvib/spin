import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { basename, join, relative, resolve } from "node:path";
import {
  expandExtends,
  generateTokens,
  mergeThemeDocuments,
  MINIMAL_ICONS,
  parseTokens,
  PH_ICONS,
  TABLER_ICONS,
  type ThemeDocument,
  type TokenTree,
} from "@spinjs/theme";
import { loadProjectBrand } from "./brand.ts";
import { loadBrandMap } from "./brand-icons.ts";
import { PROJECT_DIR } from "./facts.ts";
import { designSystemPrefixes, loadSpinIntegration, type LoadedSpinIntegration } from "./integration.ts";

export function brandSourceThemesDir(root: string, dsRoot?: string): string {
  const dir = resolve(root, dsRoot ?? PROJECT_DIR);
  return basename(dir) === PROJECT_DIR ? dir : join(dir, PROJECT_DIR);
}

export function brandThemesDir(root: string, dsRoot?: string): string {
  const source = brandSourceThemesDir(root, dsRoot);
  const rel = relative(resolve(root), source).replace(/\\/g, "/");
  const external =
    rel === ".." ||
    rel.startsWith("../") ||
    source.replace(/\\/g, "/").includes("/node_modules/");
  return external ? join(resolve(root), PROJECT_DIR) : source;
}

export function brandTokenModule(
  themes: Record<string, ThemeDocument>,
  prefixes: readonly string[],
): { source: string; dts: string; tree: TokenTree } | undefined {
  const names = Object.keys(themes);
  if (names.length === 0) return undefined;
  // Earlier brands own shared paths. Later brands can add paths of their own.
  let merged: ThemeDocument = {};
  for (const name of names.reverse()) {
    merged = mergeThemeDocuments(merged, expandExtends(themes[name]!));
  }
  const parsed = parseTokens(merged);
  if (!parsed.ok) throw new Error(`[spin] failed to parse merged project tokens: ${parsed.error}`);
  const source = generateTokens(parsed.tree);
  const head = source.slice(0, source.indexOf("export const tokens"));
  const dts = prefixes.map((prefix) =>
    `declare module "${prefix}/tokens" {\n${head}export const tokens: Tokens;\n}\n`,
  ).join("");
  return { source, dts, tree: parsed.tree };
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

/** Editors and tsc can run before the first bundler invocation. */
export async function writeProjectBrandTypes(root: string, project?: LoadedSpinIntegration): Promise<void> {
  const { integration, source } = project ?? await loadSpinIntegration(root);
  const prefixes = designSystemPrefixes(integration);
  if (prefixes.length === 0) return;
  const themes = source === "embedded"
    ? integration.themes
    : { ...integration.themes, ...(await loadProjectBrand(root)).themes };
  const tokens = brandTokenModule(themes, prefixes);
  if (tokens === undefined) return;
  const dir = brandThemesDir(root, integration.dsRoot);
  const sourceDir = brandSourceThemesDir(root, integration.dsRoot);
  const names = new Set(Object.keys(MINIMAL_ICONS.icons));
  for (const brand of Object.keys(themes)) {
    const map = await loadBrandMap(sourceDir, brand, MINIMAL_ICONS);
    for (const name of Object.keys(map.icons)) names.add(name);
  }
  const icons = brandIconDeclarations(prefixes, names, [...TABLER_ICONS.styles, ...PH_ICONS.styles]);
  await Promise.all([writeBrandTypes(dir, tokens.dts), writeBrandFile(dir, "icons.d.ts", icons)]);
}

let sequence = 0;

/** Atomic replacement keeps concurrent editors from reading partial declarations. */
export async function writeBrandFile(themesDir: string, file: string, content: string): Promise<string> {
  const path = join(themesDir, file);
  try {
    if (await readFile(path, "utf8") === content) return path;
  } catch (err) {
    if (!(err instanceof Error && "code" in err && err.code === "ENOENT")) throw err;
    await mkdir(themesDir, { recursive: true });
  }
  const tmp = join(themesDir, `.${file}.tmp-${process.pid}-${++sequence}`);
  try {
    await writeFile(tmp, content, "utf8");
    await rename(tmp, path);
  } catch (err) {
    await rm(tmp, { force: true }).catch(() => undefined);
    throw err;
  }
  return path;
}

export async function writeBrandTypes(themesDir: string, dts: string): Promise<string> {
  return writeBrandFile(themesDir, "tokens.d.ts", dts);
}
