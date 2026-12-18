/** Project primitives: vendored `*.primitive.ts` definitions under the themes dir. */
import { existsSync } from "node:fs";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { basename, join, relative, sep } from "node:path";
import { PRIMITIVES_DIR, PROJECT_DIR, STYLES_FILENAME } from "./facts.ts";
import { designSystemPrefixes, loadSpinIntegration, rewriteShippedSpecifiers } from "./integration.ts";
import { resolveProjectDir } from "./resolve-dir.ts";
import { PRIMITIVE_SOURCES } from "@spinjs/primitives/primitive-sources";

export interface ProjectPrimitiveStatus {
  readonly name: string;
  readonly origin: "shipped" | "copied" | "custom";
  /**
   * Whether the build's effective registry carries this row: an adopted
   * shipped primitive, the winning vendored/custom file, or — with no
   * explicit selection — every shipped primitive, as the compiler seeds
   * them. A shadowed duplicate or an unadopted shipped name is available
   * for install, not active.
   */
  readonly active: boolean;
  /** Typed recipes emit classes; kept for the wire's older shape. */
  readonly mode: "class";
  readonly file?: string;
  /** The resolved primitives dir the file lives in, relative to the root when inside it. */
  readonly dir?: string;
  /** The winning file's path when a later resolved dir defines the same name. */
  readonly shadowedBy?: string;
}

const RUNTIME_PRIMITIVES_SPECIFIER = "@spinjs/spin/primitives";
const LIB_PRIMITIVES_DIR = join("lib", PRIMITIVES_DIR);
const PRIMITIVE_INDEX_FILES = ["index.ts", "index.js"] as const;

/** The primitive name a definition file actually declares, else its stem. */
function definedPrimitiveName(source: string, stem: string): string {
  const defined =
    typeof source === "string" ? /define(?:Slot)?Primitive\(\s*["']([^"']+)["']/.exec(source) : null;
  return defined?.[1] ?? stem;
}

/** The barrel export name a shipped primitive is adopted under. */
export function shippedExportName(name: string, source: string): string {
  const text = typeof source === "string" ? source : "";
  const defined = /export const ([A-Za-z_$][\w$]*) = define(?:Slot)?Primitive\(/.exec(text);
  if (defined !== null) return defined[1]!;
  const anyExport = /export (?:const|function) ([A-Za-z_$][\w$]*)/.exec(text);
  return anyExport?.[1] ?? name;
}

/** Shipped-barrel specifiers an adoption index may re-export from. */
const SHIPPED_BARRELS: Record<string, true> = {
  [RUNTIME_PRIMITIVES_SPECIFIER]: true,
  "@spinjs/primitives": true,
  "@spinjs/spin": true,
};

/**
 * The explicit adoption a primitives `index.ts` states: shipped export
 * names re-exported from the shipped barrel, or every shipped name when
 * the barrel is star re-exported. Local definition files are not part of
 * the selection — their presence in a resolved dir is what adopts them.
 */
export function parsePrimitiveIndex(source: string): { readonly exports: string[]; readonly all: boolean } {
  const exports: string[] = [];
  let all = false;
  for (const match of source.matchAll(/export\s+(?:\{([^}]*)\}|\*)\s*from\s*["']([^"']+)["']/g)) {
    if (SHIPPED_BARRELS[match[2]!] !== true) continue;
    if (match[1] === undefined) {
      all = true;
      continue;
    }
    for (const part of match[1].split(",")) {
      const name = part.trim().replace(/^type\s+/, "").split(/\s+as\s+/)[0]?.trim();
      if (name !== undefined && name !== "") exports.push(name);
    }
  }
  return { exports, all };
}

/** The resolved selection: explicit when any primitives dir carries an index. */
export interface ProjectPrimitiveSelection {
  readonly explicit: boolean;
  readonly all: boolean;
  /** Shipped primitive names the index adopts. */
  readonly adopted: readonly string[];
  /** The resolved primitives dirs, in resolution order. */
  readonly dirs: readonly string[];
}

/**
 * Build resolution order (later dirs win a duplicate name): integration
 * dirs, then themes-dir `primitives/`, then app-local `lib/primitives`.
 */
export async function resolveProjectPrimitiveDirs(
  root: string,
  themesDir: string = PROJECT_DIR,
): Promise<string[]> {
  const declared: string[] = [];
  let dsRoot: string | undefined;
  try {
    const { integration } = await loadSpinIntegration(root);
    const dirs = Array.isArray(integration.primitivesDirs)
      ? integration.primitivesDirs.filter((entry): entry is string => typeof entry === "string")
      : [];
    dsRoot =
      typeof integration.dsRoot === "string" && integration.dsRoot !== ""
        ? integration.dsRoot
        : undefined;
    declared.push(
      ...dirs,
      ...(dirs.length === 0 && typeof integration.primitivesDir === "string" && integration.primitivesDir !== ""
        ? [integration.primitivesDir]
        : []),
    );
  } catch {
    // No readable integration: the local conventions below still resolve.
  }
  if (declared.length === 0 && dsRoot !== undefined) {
    declared.push(join(dsRoot, PRIMITIVES_DIR));
  }
  declared.push(join(themesDir, PRIMITIVES_DIR));
  if (existsSync(join(root, LIB_PRIMITIVES_DIR))) declared.push(LIB_PRIMITIVES_DIR);
  const out: string[] = [];
  for (const dir of declared) {
    const resolved = (await resolveProjectDir(root, dir, "components")).path;
    if (!out.includes(resolved)) out.push(resolved);
  }
  return out;
}

/** Read the adoption selection across the resolved dirs. */
export async function resolveProjectPrimitiveSelection(
  root: string,
  shipped: Readonly<Record<string, string>>,
  themesDir: string = PROJECT_DIR,
): Promise<ProjectPrimitiveSelection> {
  const dirs = await resolveProjectPrimitiveDirs(root, themesDir);
  const byExport = new Map(
    Object.entries(shipped).map(([name, source]) => [shippedExportName(name, source), name]),
  );
  const adopted = new Set<string>();
  let explicit = false;
  let all = false;
  for (const dir of dirs) {
    let source: string | undefined;
    for (const index of PRIMITIVE_INDEX_FILES) {
      try {
        source = await readFile(join(dir, index), "utf8");
        break;
      } catch {}
    }
    if (source === undefined) continue;
    explicit = true;
    const parsed = parsePrimitiveIndex(source);
    if (parsed.all) all = true;
    for (const name of parsed.exports) {
      const primitive = byExport.get(name);
      if (primitive !== undefined) adopted.add(primitive);
    }
  }
  return { explicit, all, adopted: [...adopted].sort(), dirs };
}

/** The seeded user stylesheet: layers and theme variables are generated. */
export function defaultStylesCss(): string {
  return `/* ${PROJECT_DIR}/${STYLES_FILENAME} — your global styles. Theme variables, layers, and\n   primitive styles are generated by the Spin plugin. */\n`;
}

/** One primitive definition file found in a resolved dir. */
export interface ProjectPrimitiveFile {
  readonly name: string;
  readonly file: string;
  readonly dir: string;
  readonly source: string;
}

const relPosix = (root: string, abs: string): string =>
  relative(root, abs).split(sep).join("/");

/** Project-authored primitive definitions in build resolution order. */
export async function readProjectPrimitiveFiles(
  root: string,
  themesDir: string = PROJECT_DIR,
): Promise<ProjectPrimitiveFile[]> {
  const out: ProjectPrimitiveFile[] = [];
  for (const dir of await resolveProjectPrimitiveDirs(root, themesDir)) {
    const files = (await readdir(dir).catch(() => [] as string[]))
      .filter((file) => file.endsWith(".primitive.ts"))
      .sort();
    for (const file of files) {
      try {
        const source = await readFile(join(dir, file), "utf8");
        out.push({
          name: definedPrimitiveName(source, basename(file, ".primitive.ts")),
          file: relPosix(root, join(dir, file)),
          dir: relPosix(root, dir),
          source,
        });
      } catch {
        // Unreadable file ignored here; the compiler reports it when building.
      }
    }
  }
  return out;
}

function vendoredPath(themesDir: string, name: string): string {
  return join(themesDir, PRIMITIVES_DIR, `${name}.primitive.ts`).split(sep).join("/");
}

export async function listProjectPrimitives(
  root: string,
  shipped: Readonly<Record<string, string>>,
  themesDir: string = PROJECT_DIR,
): Promise<ProjectPrimitiveStatus[]> {
  const projectFiles = await readProjectPrimitiveFiles(root, themesDir);
  const selection = await resolveProjectPrimitiveSelection(root, shipped, themesDir);
  const adopted = new Set(selection.adopted);
  const byName = new Map<string, ProjectPrimitiveFile[]>();
  for (const file of projectFiles) {
    const group = byName.get(file.name) ?? [];
    group.push(file);
    byName.set(file.name, group);
  }
  const fileRows = (name: string, origin: "copied" | "custom"): ProjectPrimitiveStatus[] => {
    const group = byName.get(name) ?? [];
    const winner = group.at(-1);
    return group.map((file) => ({
      name,
      origin,
      active: file === winner,
      mode: "class",
      file: file.file,
      dir: file.dir,
      ...(file === winner ? {} : { shadowedBy: winner!.file }),
    }));
  };

  const out: ProjectPrimitiveStatus[] = [];
  for (const name of Object.keys(shipped).sort()) {
    if (byName.has(name)) {
      out.push(...fileRows(name, "copied"));
      continue;
    }
    out.push({
      name,
      origin: "shipped",
      // No explicit selection: every shipped name is active (build seeds all).
      active: selection.explicit ? selection.all || adopted.has(name) : true,
      mode: "class",
    });
  }

  for (const name of byName.keys()) {
    if (name in shipped) continue;
    out.push(...fileRows(name, "custom"));
  }

  return out;
}

/** Copy a shipped definition into the primitives dir, as plain owned source. */
export async function copyProjectPrimitive(
  root: string,
  name: string,
  shippedSource: string,
  options?: { readonly themesDir?: string },
): Promise<{ file: string }> {
  if (
    typeof name !== "string" ||
    typeof shippedSource !== "string" ||
    name === "" ||
    name.includes("/") ||
    name.includes("\\") ||
    name.includes("..")
  ) {
    throw new Error(`[spin] cannot copy primitive "${String(name)}": invalid name or source`);
  }
  const themesDir = options?.themesDir ?? PROJECT_DIR;
  const relToRoot = vendoredPath(themesDir, name);
  await mkdir(join(root, themesDir, PRIMITIVES_DIR), { recursive: true });
  const loaded = await loadSpinIntegration(root).catch(() => undefined);
  const rewritten =
    loaded === undefined
      ? shippedSource
      : rewriteShippedSpecifiers(shippedSource, designSystemPrefixes(loaded.integration));
  try {
    await writeFile(
      join(root, relToRoot),
      rewritten.endsWith("\n") ? rewritten : `${rewritten}\n`,
      { encoding: "utf8", flag: "wx" },
    );
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "EEXIST") {
      throw new Error(
        `Primitive already exists at ${relToRoot}; edit it in place or remove it before copying again.`,
        { cause: error },
      );
    }
    throw error;
  }
  return { file: relToRoot };
}

export interface ProjectPrimitiveExport {
  readonly name: string;
  readonly binding: string;
  readonly exported: string;
  readonly file?: string;
}

/** The bindings exported by `spin/primitives`, with the same winners as the project inventory. */
export async function projectPrimitiveExports(root: string): Promise<readonly ProjectPrimitiveExport[]> {
  const selection = await resolveProjectPrimitiveSelection(root, PRIMITIVE_SOURCES);
  const adopted = new Set(selection.adopted);
  const rows = new Map<string, ProjectPrimitiveExport>();
  for (const [name, source] of Object.entries(PRIMITIVE_SOURCES)) {
    if (selection.explicit && !selection.all && !adopted.has(name)) continue;
    const binding = shippedExportName(name, source);
    rows.set(name, { name, binding, exported: binding });
  }
  for (const { name, file, source } of await readProjectPrimitiveFiles(root)) {
    const shipped = PRIMITIVE_SOURCES[name];
    const exported = shippedExportName(name, source);
    const binding = shipped === undefined ? exported : shippedExportName(name, shipped);
    rows.set(name, { name, binding, exported, file });
  }
  return [...rows.values()];
}

/** The shipped primitive definition names, sorted. */
export function shippedPrimitiveNames(): string[] {
  return Object.keys(PRIMITIVE_SOURCES).sort();
}

/** The index text adopting exactly `names`; empty means adopt none, omitted means leave the default. */
export function primitiveIndexContent(
  names: readonly string[],
): { error: string | null; text: string | null } {
  const unknown = names.filter((name) => PRIMITIVE_SOURCES[name] === undefined);
  if (unknown.length > 0) {
    return {
      error: `unknown primitives: ${unknown.join(", ")} (shipped: ${shippedPrimitiveNames().join(", ")})`,
      text: null,
    };
  }
  const chosen = [...new Set(names)].sort();
  const bindings = chosen.map((name) => shippedExportName(name, PRIMITIVE_SOURCES[name]!));
  const exports = bindings.length === 0
    ? "export {};"
    : `export { ${bindings.join(", ")} } from "${RUNTIME_PRIMITIVES_SPECIFIER}";`;
  const body = `// Spin's shipped primitives, adopted by this design system.\n// Vendor one with \`spin primitive copy <name>\` to customize it.\n${exports}\n`;
  return { error: null, text: body };
}

/**
 * Seed `<themesDir>/primitives/index.ts` re-exporting chosen shipped names.
 * `undefined` states no selection decision — the default (all) stays in force
 * and no file is written; an explicit empty array adopts none.
 */
export async function seedPrimitiveReexports(
  root: string,
  names: readonly string[] | undefined,
  themesDir: string = PROJECT_DIR,
): Promise<{ error: string | null }> {
  if (names === undefined) return { error: null };
  const planned = primitiveIndexContent(names);
  if (planned.error !== null || planned.text === null) {
    return { error: planned.error ?? "primitive index could not be generated" };
  }
  const dir = join(root, themesDir, PRIMITIVES_DIR);
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, "index.ts"), planned.text, "utf8");
  return { error: null };
}
