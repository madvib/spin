/**
 * The facts, per file.
 *
 * The vocabulary is read once per project and kept: a lint run visits the
 * same files over and over, and re-reading the theme for every class
 * attribute would cost more than the lint itself.
 *
 * Nothing here knows a linter. A file's path is all it takes, which is
 * what lets the oxlint plugin, the ESLint plugin and the CLI read the same
 * facts from the same place.
 */

import { dirname, isAbsolute, join, relative, resolve } from "node:path";
import { engineAnswers } from "@spinjs/preset";
import { designLanguages, type ThemeDocument } from "@spinjs/theme";
import {
  brandIconCollections,
  cachedIntegration,
  configIn,
  isSpinScopedPath,
  PROJECT_DIR,
  savedIconGlyphs,
} from "@spinjs/server/project";
import type { Facts } from "./core.ts";
import { projectFacts } from "./project-vocabulary.ts";
import { vocabularyOf } from "./generated.ts";
import {
  findProjectRootIn,
  projectRootFor,
  readProjectThemesAt,
} from "./project.ts";
import { readProjectShortcuts } from "./shortcuts.ts";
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

/**
 * The root a file is judged by: its own project, else the tool's.
 *
 * One computation, shared by the warmer and the reader: a file warmed
 * under one root and judged under another would be judged by a
 * vocabulary that never saw its classes.
 */
export function judgedRoot(filename: string): string {
  if (toolRoot === undefined) {
    toolRoot = findProjectRootIn(process.cwd(), process.cwd()) ?? null;
  }
  return rootOf(filename) ?? toolRoot ?? "";
}

/** The root a file belongs to, found once per directory. */
export function rootOf(filename: string): string | undefined {
  const directory = dirname(filename);
  if (rootByDirectory.has(directory)) {
    return rootByDirectory.get(directory);
  }
  const root = projectRootFor(filename);
  rootByDirectory.set(directory, root);
  return root;
}

/** Whether a file is within the project's configured governance scope. */
export function isFileInScope(filename: string | undefined): boolean {
  if (filename === undefined || filename === "" || filename.startsWith("<")) return true;
  const root = rootOf(filename);
  if (root === undefined) return true;
  const rel = relative(root, filename).replace(/\\/g, "/");
  if (rel.startsWith("..")) return true;
  const loaded = cachedIntegration(root)?.integration;
  const include = loaded?.include ?? configIn(root).include;
  return isSpinScopedPath(rel, { include });
}

/** Whether a file holds component styles: under `componentsDir` or `primitivesDir`. */
export function isComponentFile(filename: string | undefined): boolean {
  return resolveFileZone(filename === undefined ? undefined : rootOf(filename), filename) === "component";
}

/**
 * The themes directory a file is judged by.
 *
 * The project's integration names its design-system root — the default
 * `spin/` when it declares none — resolved against the project the file
 * belongs to. Every surface reads the directory the build reads, so a
 * design system kept elsewhere is judged where it lives.
 */
export function themesRootOf(filename: string): string {
  const directory = dirname(filename);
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
 * The facts for the file being linted.
 *
 * The themes and the shortcuts come from the file's own themes directory —
 * the one its project's integration names. A file outside
 * any project falls back to the design languages: the vocabulary a project
 * serves before it forks a theme of its own.
 *
 * The shortcuts are the project's own too: a class the project declared
 * is a class the project produces, so the closed vocabulary has to know it.
 */
export function factsForFile(filename: string, answers?: EngineAnswers): Facts {
  const root = judgedRoot(filename);
  const loaded = root === "" ? undefined : cachedIntegration(root);
  const usesModule = loaded !== undefined && (loaded.source === "module" || loaded.source === "explicit");
  const themesRoot = themesRootOf(filename);
  const vocabState = vocabularyOf(root) !== undefined ? "v" : "0";
  const integrationTag = usesModule ? `i:${loaded.file ?? "explicit"}` : "d";
  const key = `${root}\u0000${themesRoot}\u0000${vocabState}\u0000${integrationTag}`;
  const cached = factsByRoot.get(key);
  if (cached !== undefined) return cached;

  if (usesModule) {
    // The integration is the design system layer; the project's own disk
    // forks it by name, exactly like the build's projectThemes merge.
    const diskThemes = readProjectThemesAt(themesRoot);
    const themes = { ...loaded.integration.themes, ...diskThemes };
    const declared = readProjectShortcuts(themesRoot);
    const shortcutMap: Record<string, readonly string[]> = {};
    for (const [name, expansion] of Object.entries(loaded.integration.shortcuts ?? {})) {
      shortcutMap[name] = expansion.split(/\s+/).filter(Boolean);
    }
    for (const [name, parts] of Object.entries(declared.shortcuts)) {
      shortcutMap[name] = parts;
    }
    const iconCollections = new Set<string>();
    const declaredCollection = loaded.integration.icons?.collection;
    if (typeof declaredCollection === "string" && declaredCollection !== "") {
      iconCollections.add(declaredCollection);
    }
    const facts = projectFacts(
      themes,
      answers ?? selfAnswers(themes),
      vocabularyOf(root) ?? new Set<string>(),
      declared.unreadable
        ? { shortcuts: shortcutMap, unreadable: true, error: declared.error }
        : { shortcuts: shortcutMap, unreadable: false },
      [],
      new Set([...iconCollections, ...brandIconCollections(themesRoot)]),
      savedIconGlyphs(themesRoot),
    );
    factsByRoot.set(key, facts);
    return facts;
  }

  const themes = readProjectThemesAt(themesRoot);
  const facts = projectFacts(
    themes,
    answers ?? selfAnswers(themes),
    vocabularyOf(root) ?? new Set<string>(),
    readProjectShortcuts(themesRoot),
    [],
    projectIconCollections(root, themesRoot),
    savedIconGlyphs(themesRoot),
  );
  factsByRoot.set(key, facts);
  return facts;
}

/**
 * The icon collections a project declares.
 *
 * Each brand's `brand.json` may name its set, and the project's
 * `config.json` may name the default: the union is what the lint holds
 * icon classes to. Nothing declared means unenforced.
 */
function projectIconCollections(root: string, themesRoot: string): ReadonlySet<string> {
  const out = new Set<string>(brandIconCollections(themesRoot));
  try {
    const collection = cachedIntegration(root)?.integration.icons?.collection ??
      configIn(root).icons?.collection;
    if (typeof collection === "string" && collection !== "") out.add(collection);
  } catch {
    // No configuration: brands alone declare the set.
  }
  return out;
}

/**
 * What the style engine answers for a root, filled here.
 *
 * External hosts (oxlint, ESLint) construct their own contexts and cannot
 * inject answers — so the provider fills them from the file's own project
 * when the caller holds none. Callers that already hold answers (the
 * service, the LSP, tests) pass them and skip this. The checks still take
 * answers as input either way; only the filling moves.
 */
function selfAnswers(themes: Record<string, ThemeDocument>): EngineAnswers {
  return engineAnswers([
    ...Object.values(designLanguages),
    ...Object.values(themes),
  ]);
}

/**
 * Forgets a project's facts, so the next read takes a new vocabulary.
 *
 * A project asked about twice — once before its own classes were known and
 * once after — must not keep the first answer: the rules would judge the
 * second reading by the first one's vocabulary.
 */
export function forgetFacts(root: string): void {
  for (const key of factsByRoot.keys()) {
    if (key.split("\u0000")[0] === root) factsByRoot.delete(key);
  }
}
