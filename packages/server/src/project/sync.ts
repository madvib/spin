/**
 * The project's facts, read synchronously: a linter visitor cannot await.
 * Invariant: unreadable/half-written files are skipped, never thrown on —
 * one bad file must not cost the reader the rest of the project.
 */

import { existsSync, readdirSync, readFileSync, realpathSync, statSync, type Dirent } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import {
  COMPONENTS_DIR,
  CONFIG_FILES,
  DESIGN_SYSTEM_ENTRY_FILES,
  ICONS_DIR,
  INTEGRATION_FILES,
  PRIMITIVES_DIR,
  PROJECT_DIR,
  STYLES_FILENAME,
} from "./facts.ts";
import { expandBraces } from "@spinjs/build/content-map";

export { expandBraces };

const TOKENS_FILE = "tokens.json";
const BRAND_FILE = "brand.json";
const REFERENCE_FILE = "reference.json";
const REFERENCE_NAME = "reference";
const CONFIG_FILE = "config.json";
const JSON_SUFFIX = ".json";
const MACHINES_DIR = "machines";
/** `COMPONENTS_DIR` relative to the themes directory (`spin/components` → `components`). */
const COMPONENTS_SUBDIR = COMPONENTS_DIR.startsWith(`${PROJECT_DIR}/`)
  ? COMPONENTS_DIR.slice(PROJECT_DIR.length + 1)
  : COMPONENTS_DIR;
const GENERATED_DTS: Record<string, true> = { "tokens.d.ts": true, "icons.d.ts": true };
const SKIP_WALK_DIRS: Record<string, true> = { ".git": true, node_modules: true };

function isDirectory(path: string): boolean {
  try {
    return statSync(path).isDirectory();
  } catch {
    return false;
  }
}

/** Directory entries, or undefined when the directory cannot be read (distinct from empty). */
function readEntries(path: string): Dirent[] | undefined {
  try {
    return readdirSync(path, { withFileTypes: true });
  } catch {
    return undefined;
  }
}

/** File text, or undefined when it cannot be read. */
function readText(path: string): string | undefined {
  try {
    return readFileSync(path, "utf8");
  } catch {
    return undefined;
  }
}

/** Parsed JSON, or undefined when the file cannot be read or parsed. */
function readJson(path: string): unknown {
  const text = readText(path);
  if (text === undefined) return undefined;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return undefined;
  }
}

/** `value[outer][inner]` when both levels are records and the leaf is a non-empty string. */
function nestedString(value: unknown, outer: string, inner: string): string | undefined {
  if (value === null || typeof value !== "object") return undefined;
  const mid = (value as Record<string, unknown>)[outer];
  if (mid === null || typeof mid !== "object") return undefined;
  const leaf = (mid as Record<string, unknown>)[inner];
  return typeof leaf === "string" && leaf !== "" ? leaf : undefined;
}

const SPIN_DIR_MARKERS = new Set([
  CONFIG_FILE,
  STYLES_FILENAME,
  REFERENCE_FILE,
  ICONS_DIR,
  PRIMITIVES_DIR,
  COMPONENTS_SUBDIR,
  ...DESIGN_SYSTEM_ENTRY_FILES,
]);

/** Invariant: an empty `spin/` counts, so a fresh project matches before its first file lands. */
function isSpinProjectDir(spinDir: string): boolean {
  if (!isDirectory(spinDir)) return false;
  const entries = readEntries(spinDir);
  if (entries === undefined) return false;
  if (entries.length === 0) return true;
  for (const entry of entries) {
    if (SPIN_DIR_MARKERS.has(entry.name)) return true;
    if (
      entry.isDirectory() &&
      (existsSync(join(spinDir, entry.name, TOKENS_FILE)) ||
        existsSync(join(spinDir, entry.name, BRAND_FILE)))
    ) {
      return true;
    }
  }
  return false;
}

/** Nearest ancestor (inclusive) matching `matches`; stops at `ceiling` and at the filesystem root. */
function nearestAncestor(
  start: string,
  ceiling: string | undefined,
  matches: (dir: string) => boolean,
): string | undefined {
  let dir = start;
  for (;;) {
    if (matches(dir)) return dir;
    if (ceiling !== undefined && dir === ceiling) return undefined;
    const parent = dirname(dir);
    if (parent === dir) return undefined;
    dir = parent;
  }
}

/** The project root a file belongs to: nearest ancestor with a Spin marker. */
export function findProjectRoot(from: string): string | undefined {
  return findProjectRootIn(dirname(from));
}

/**
 * The project root a directory belongs to. Invariant: `ceiling` bounds the
 * walk so a tool rooted in a checkout named `spin` never reads its parent
 * as a project.
 */
export function findProjectRootIn(
  directory: string,
  ceiling?: string,
): string | undefined {
  return nearestAncestor(directory, ceiling, (dir) =>
    isSpinProjectDir(join(dir, PROJECT_DIR)) ||
    INTEGRATION_FILES.some((name) => existsSync(join(dir, name)))
  );
}

/** The root whose build configuration declares a file's project, if any. */
export function findConfigRoot(from: string): string | undefined {
  return nearestAncestor(
    dirname(from),
    undefined,
    (dir) => CONFIG_FILES.some((name) => existsSync(join(dir, name))),
  );
}

/** The project's own themes, by name: each brand's tokens, beside the global reference. */
export function themeTextsIn(root: string): Record<string, string> {
  return themeTextsInAt(join(root, PROJECT_DIR));
}

/** The themes a themes directory holds, by name. Unreadable files are skipped (file invariant). */
export function themeTextsInAt(themesPath: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const entry of readEntries(themesPath) ?? []) {
    if (!entry.isDirectory()) {
      if (entry.name !== REFERENCE_FILE) continue;
      const text = readText(join(themesPath, entry.name));
      if (text !== undefined) out[REFERENCE_NAME] = text;
      continue;
    }
    const text = readText(join(themesPath, entry.name, TOKENS_FILE));
    if (text !== undefined) out[entry.name] = text;
  }
  return out;
}

/** Declared icon collections: each brand's `icons.collection`. Undeclared/unparseable contributes nothing. */
export function brandIconCollections(themesPath: string): ReadonlySet<string> {
  const out = new Set<string>();
  for (const entry of readEntries(themesPath) ?? []) {
    if (!entry.isDirectory()) continue;
    const collection = nestedString(
      readJson(join(themesPath, entry.name, BRAND_FILE)),
      "icons",
      "collection",
    );
    if (collection !== undefined) out.add(collection);
  }
  return out;
}

/** Saved glyphs as classes: `i-<collection>-<name>` from each `icons/*.json` attribution. */
export function savedIconGlyphs(themesPath: string): ReadonlySet<string> {
  const out = new Set<string>();
  const entries = (readEntries(join(themesPath, ICONS_DIR)) ?? []).map((e) => e.name);
  for (const entry of entries.sort()) {
    if (!entry.endsWith(JSON_SUFFIX)) continue;
    const collection = nestedString(
      readJson(join(themesPath, ICONS_DIR, entry)),
      "attribution",
      "collection",
    );
    if (collection === undefined) continue;
    out.add(`i-${collection}-${entry.slice(0, -JSON_SUFFIX.length)}`);
  }
  return out;
}

/** Code files inside a themes directory, relative to it (themes dirs hold JSON/icons, not code). */
export function foreignFiles(themesPath: string): readonly string[] {
  const out: string[] = [];
  const stack: string[] = [themesPath];
  while (stack.length > 0) {
    const dir = stack.pop() as string;
    for (const entry of readEntries(dir) ?? []) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) {
        if (SKIP_WALK_DIRS[entry.name] === true) continue;
        stack.push(full);
        continue;
      }
      const rel = relative(themesPath, full).replace(/\\/g, "/");
      if (DESIGN_SYSTEM_ENTRY_FILES.includes(rel)) continue;
      if (GENERATED_DTS[rel] === true) continue;
      if (rel.startsWith(`${COMPONENTS_SUBDIR}/`) && /\.(?:spin|ts)$/.test(entry.name)) continue;
      if (rel.startsWith(`${MACHINES_DIR}/`) && /\.tsx?$/.test(entry.name)) continue;
      if (
        rel.startsWith(`${PRIMITIVES_DIR}/`) &&
        (entry.name.endsWith(".primitive.ts") || rel === `${PRIMITIVES_DIR}/index.ts`)
      )
        continue;
      if (/\.(?:tsx?|mjs|js)$/.test(entry.name)) {
        out.push(rel);
      }
    }
  }
  return out.sort();
}

function escapeGlobRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Compile a single brace-free glob pattern to a POSIX path matcher. */
export function globToRegExp(glob: string): RegExp {
  const normalized = glob.replace(/\\/g, "/").replace(/^\.\//, "").replace(/^\/+/, "");
  let pattern = "";
  let i = 0;
  while (i < normalized.length) {
    if (normalized.startsWith("**/", i)) {
      pattern += "(?:.+/)?";
      i += 3;
      continue;
    }
    if (normalized.startsWith("/**", i) && i + 3 === normalized.length) {
      pattern += "(?:/.*)?";
      i += 3;
      continue;
    }
    if (normalized.startsWith("**", i)) {
      pattern += ".*";
      i += 2;
      continue;
    }
    const c = normalized[i]!;
    if (c === "*") pattern += "[^/]*";
    else if (c === "?") pattern += "[^/]";
    else pattern += escapeGlobRegExp(c);
    i++;
  }
  return new RegExp(`^${pattern}$`);
}

function matchesAnyGlob(relativePosixPath: string, globs: readonly string[]): boolean {
  return globs
    .flatMap(expandBraces)
    .some((glob) => globToRegExp(glob).test(relativePosixPath));
}

/** Split `include` into governed positives and negation patterns. */
export function splitIncludeGlobs(include?: readonly string[]): {
  readonly positives: string[];
  readonly negatives: string[];
} {
  const positives: string[] = [];
  const negatives: string[] = [];
  for (const glob of include ?? []) {
    if (glob.startsWith("!")) negatives.push(glob.slice(1));
    else positives.push(glob);
  }
  return { positives, negatives };
}

/**
 * Whether a project-relative POSIX path is governed by Spin.
 * All paths are governed unless `include` narrows them by positive or
 * negation globs.
 */
export function isSpinScopedPath(
  relativePosixPath: string,
  config: { readonly include?: readonly string[] },
): boolean {
  const normalized = relativePosixPath.replace(/\\/g, "/").replace(/^\.\//, "");
  if (config.include === undefined || config.include.length === 0) return true;
  const { positives, negatives } = splitIncludeGlobs(config.include);
  if (positives.length > 0 && !matchesAnyGlob(normalized, positives)) return false;
  if (negatives.length > 0 && matchesAnyGlob(normalized, negatives)) return false;
  return true;
}

/** One canonical spelling of a project root: symlinks resolved where it exists. */
export function canonicalProjectRoot(root: string): string {
  try {
    return realpathSync(root);
  } catch {
    return resolve(root);
  }
}

