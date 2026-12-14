/**
 * Invariant: facts are read once per project and cached; this module
 * knows file paths only, never a specific linter.
 */

import { dirname, isAbsolute, join, relative, resolve } from "node:path";
import { recipeAnswers } from "./recipe-answers.ts";
import { designLanguages, type ThemeDocument } from "@spinjs/theme";
import {
  brandIconCollections,
  cachedIntegration,
  isSpinScopedPath,
  PROJECT_DIR,
  savedIconGlyphs,
} from "@spinjs/server/project";
import type { Facts } from "./core.ts";
import { projectFacts } from "./project-vocabulary.ts";
import {
  findProjectRootIn,
  projectPrimitiveClasses,
  projectRootFor,
  readProjectThemesAt,
} from "./project.ts";
import { resolveFileZone } from "./zone.ts";
import type { EngineAnswers } from "./engine-types.ts";

/** The facts per project. */
const factsByRoot = new Map<string, Facts>();

/** The project root per directory, for the same reason. */
const rootByDirectory = new Map<string, string | undefined>();

/** The themes directory per directory, for the same reason. */
const themesByDirectory = new Map<string, string>();

/** The tool's own project, found once: the root the linter was run from. */
let toolRoot: string | undefined | null;

/** A malformed filename is judged as no filename, never a crash. */
function cleanFilename(filename: string): string {
  return typeof filename === "string" ? filename : "";
}

/**
 * The root a file is judged by: its own project, else the tool's.
 * Shared by warmer and reader so both judge by the same vocabulary.
 */
export function judgedRoot(filename: string): string {
  if (toolRoot === undefined) {
    toolRoot = findProjectRootIn(process.cwd(), process.cwd()) ?? null;
  }
  return rootOf(filename) ?? toolRoot ?? "";
}

/** The root a file belongs to, found once per directory. */
export function rootOf(filename: string): string | undefined {
  const file = cleanFilename(filename);
  const directory = dirname(file);
  if (rootByDirectory.has(directory)) {
    return rootByDirectory.get(directory);
  }
  const root = projectRootFor(file);
  rootByDirectory.set(directory, root);
  return root;
}

/** Whether a file is within the project's configured governance scope. */
export function isFileInScope(filename: string | undefined): boolean {
  if (typeof filename !== "string" || filename === "" || filename.startsWith("<")) return true;
  const root = rootOf(filename);
  if (root === undefined) return true;
  const rel = relative(root, filename).replace(/\\/g, "/");
  if (rel.startsWith("..")) return true;
  const include = cachedIntegration(root)?.integration.include;
  return isSpinScopedPath(rel, { include });
}

/** Whether a file holds component styles: under `componentsDir` or `primitivesDir`. */
export function isComponentFile(filename: string | undefined): boolean {
  if (typeof filename !== "string") filename = undefined;
  return resolveFileZone(filename === undefined ? undefined : rootOf(filename), filename) === "component";
}

/**
 * Invariant: the themes directory is the one the project's integration
 * names (`dsRoot`, default `spin/`), resolved against its project.
 */
export function themesRootOf(filename: string): string {
  const directory = dirname(cleanFilename(filename));
  const cached = themesByDirectory.get(directory);
  if (cached !== undefined) return cached;
  const root = judgedRoot(filename);
  const dsRoot = root === "" ? undefined : cachedIntegration(root)?.integration.dsRoot;
  const resolved = dsRoot === undefined || dsRoot === ""
    ? join(root, PROJECT_DIR)
    : isAbsolute(dsRoot) ? dsRoot : resolve(root, dsRoot);
  themesByDirectory.set(directory, resolved);
  return resolved;
}

/**
 * Invariant: themes come from the file's own themes directory; a module
 * integration is the base layer the project's disk themes fork by name.
 * Outside any project, the design languages are the vocabulary.
 */
export function factsForFile(filename: string, answers?: EngineAnswers): Facts {
  const file = cleanFilename(filename);
  const root = judgedRoot(file);
  const loaded = root === "" ? undefined : cachedIntegration(root);
  const usesModule = loaded !== undefined && (loaded.source === "module" || loaded.source === "explicit");
  const themesRoot = themesRootOf(file);
  const integrationTag = usesModule ? `i:${loaded.file ?? "explicit"}` : "d";
  const key = `${root}\u0000${themesRoot}\u0000${integrationTag}`;
  const cached = factsByRoot.get(key);
  if (cached !== undefined) return cached;
  const diskThemes = readProjectThemesAt(themesRoot);
  const themes = usesModule ? { ...loaded.integration.themes, ...diskThemes } : diskThemes;
  const facts = projectFacts(
    themes,
    answers ?? selfAnswers(themes),
    projectPrimitiveClasses(root),
    [],
    projectIconCollections(root, themesRoot),
    savedIconGlyphs(themesRoot),
  );
  factsByRoot.set(key, facts);
  return facts;
}

/** Declared icon collections: each brand's set plus the integration's. */
function projectIconCollections(root: string, themesRoot: string): ReadonlySet<string> {
  const out = new Set<string>(brandIconCollections(themesRoot));
  const collection = root === "" ? undefined : cachedIntegration(root)?.integration.icons?.collection;
  if (typeof collection === "string" && collection !== "") out.add(collection);
  return out;
}

/** Engine answers filled from the project when the caller holds none. */
function selfAnswers(themes: Record<string, ThemeDocument>): EngineAnswers {
  return recipeAnswers([
    ...Object.values(designLanguages),
    ...Object.values(themes ?? {}),
  ]);
}

/** Forgets a project's facts so the next read takes a new vocabulary. */
export function forgetFacts(root: string): void {
  for (const key of factsByRoot.keys()) {
    if (key.split("\u0000")[0] === root) factsByRoot.delete(key);
  }
}
