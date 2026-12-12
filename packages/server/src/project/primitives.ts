/**
 * Project primitives: vendored typed definitions under the themes dir.
 *
 * A primitive is a `*.primitive.ts` file in `spin/primitives/` (or the
 * integration's primitives dirs). Vendoring copies a shipped definition's
 * source there; the compiler then picks it up as an ordinary project
 * definition and it overrides the shipped one by name. The copy is the
 * user's from that moment — there is no registry, no upstream tracking,
 * and no update path: re-copying is the explicit act, git is the diff.
 */
import { existsSync } from "node:fs";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { basename, join, relative } from "node:path";
import { PRIMITIVES_DIR, PROJECT_DIR } from "./facts.ts";
import { loadSpinIntegration } from "./integration.ts";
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

/** The primitive name a definition file actually declares, else its stem. */
function definedPrimitiveName(source: string, stem: string): string {
  const defined = /define(?:Slot)?Primitive\(\s*["']([^"']+)["']/.exec(source);
  return defined?.[1] ?? stem;
}

/** The barrel export name a shipped primitive is adopted under. */
export function shippedExportName(name: string, source: string): string {
  const defined = /export const ([A-Za-z_$][\w$]*) = define(?:Slot)?Primitive\(/.exec(source);
  if (defined !== null) return defined[1]!;
  const anyExport = /export (?:const|function) ([A-Za-z_$][\w$]*)/.exec(source);
  return anyExport?.[1] ?? name;
}

/** Shipped-barrel specifiers an adoption index may re-export from. */
const SHIPPED_BARRELS = new Set([
  "@spinjs/components/primitives",
  "@spinjs/primitives",
  "@spinjs/components",
]);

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
    if (!SHIPPED_BARRELS.has(match[2]!)) continue;
    if (match[1] === undefined) {
      all = true;
      continue;
    }
    for (const part of match[1].split(",")) {
      const name = part.trim().split(/\s+as\s+/)[0]?.trim();
      if (name !== undefined && name !== "" && name !== "type") exports.push(name);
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
 * The project's primitive dirs in build resolution order: the integration's
 * dirs (upstream design systems first, the project after), then the themes
 * dir's local `primitives/`, then the app-local `lib/primitives` convention
 * the stylesheet governs after the DS dirs. Later dirs win a duplicate name
 * at compile time, so order is meaning, not presentation.
 */
export async function resolveProjectPrimitiveDirs(
  root: string,
  themesDir: string = PROJECT_DIR,
): Promise<string[]> {
  const declared: string[] = [];
  try {
    const { integration } = await loadSpinIntegration(root);
    declared.push(
      ...(integration.primitivesDirs ?? []),
      ...(integration.primitivesDirs?.length ? [] : integration.primitivesDir !== undefined ? [integration.primitivesDir] : []),
    );
  } catch {
    // No readable integration: the local conventions below still resolve.
  }
  declared.push(join(themesDir, PRIMITIVES_DIR));
  if (existsSync(join(root, "lib", PRIMITIVES_DIR))) declared.push(join("lib", PRIMITIVES_DIR));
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
    for (const index of ["index.ts", "index.js"]) {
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
  return "/* spin/styles.css — your global styles. Theme variables, layers, and\n   primitive styles are generated by the Spin plugin. */\n";
}

/** One primitive definition file found in a resolved dir. */
export interface ProjectPrimitiveFile {
  readonly name: string;
  readonly file: string;
  readonly dir: string;
  readonly source: string;
}

const relPosix = (root: string, abs: string): string =>
  relative(root, abs).split("\\").join("/");

/**
 * The project-authored (or vendored) primitive definitions on disk, in
 * resolution order — the same dirs and order the build scans, so a later
 * dir's file is the one the compiler keeps for a duplicate name.
 */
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
  return `${themesDir}/${PRIMITIVES_DIR}/${name}.primitive.ts`;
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
      // No explicit selection means no subset was chosen: the build seeds
      // every shipped definition, so every shipped name is active. An
      // explicit index narrows that to the adopted names.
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
  const themesDir = options?.themesDir ?? PROJECT_DIR;
  const relToRoot = vendoredPath(themesDir, name);
  await mkdir(join(root, themesDir, PRIMITIVES_DIR), { recursive: true });
  await writeFile(
    join(root, relToRoot),
    shippedSource.endsWith("\n") ? shippedSource : `${shippedSource}\n`,
    "utf8",
  );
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

/**
 * Seed the primitives index: the DS adopts shipped defaults by re-export.
 *
 * Writes `<themesDir>/primitives/index.ts` re-exporting the chosen names
 * from the runtime package. Vendoring a name replaces its re-export with
 * an owned `*.primitive.ts` (see copyProjectPrimitive). Returns an error
 * naming any unknown primitive rather than seeding a broken import.
 */
export async function seedPrimitiveReexports(
  root: string,
  names: readonly string[],
  themesDir: string = PROJECT_DIR,
): Promise<{ error: string | null }> {
  const unknown = names.filter((name) => PRIMITIVE_SOURCES[name] === undefined);
  if (unknown.length > 0) {
    return { error: `unknown primitives: ${unknown.join(", ")} (shipped: ${shippedPrimitiveNames().join(", ")})` };
  }
  const dir = join(root, themesDir, PRIMITIVES_DIR);
  await mkdir(dir, { recursive: true });
  const chosen = [...new Set(names)].sort();
  const bindings = chosen.map((name) => shippedExportName(name, PRIMITIVE_SOURCES[name]!));
  const exports = bindings.length === 0
    ? "export {};"
    : `export { ${bindings.join(", ")} } from "@spinjs/components/primitives";`;
  const body = `// Spin's shipped primitives, adopted by this design system.\n// Vendor one with \`spin primitive copy <name>\` to customize it.\n${exports}\n`;
  await writeFile(join(dir, "index.ts"), body, "utf8");
  return { error: null };
}
