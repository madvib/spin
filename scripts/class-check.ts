/**
 * The class check: every typed style call the sources name must compile.
 *
 * Recipes compiles statically — a prop typo, an unknown token path, or a
 * variant value no definition declares emits nothing, silently. A CSS
 * property that never lands looks like a bug in the browser, not in the
 * call, and a token that exists in one language but not the next breaks
 * every other theme without a word. This walks the sources, compiles every
 * `ui()`, pattern, and primitive call per design language, and fails on
 * the diagnostics — with the nearest name when the failure is a typo.
 *
 * A call must compile under EVERY language: tokens exist per theme, so a
 * call that reads a token one language does not declare is dead in that
 * language's browser.
 *
 * The exit code is the point: this belongs beside `bun run check`, not in a
 * human's memory of which tokens exist.
 */

import { readdir, readFile } from "node:fs/promises";
import { CSS_PROPS, closest, compileProject, KEYFRAME_NAMES } from "@spinjs/spinnaret";
import { designLanguages, indexTree, parseTokens } from "@spinjs/theme";

/** Where the calls live: the components, the studios, the docs, the reference. */
const SOURCES = [
  "packages/runtime/src",
  "apps/studio/spin/components",
  "apps/docs/examples",
  "apps/docs/spin/components",
];

async function* walkFiles(root: string, exts: string[]): AsyncGenerator<string> {
  const entries = await readdir(root, { withFileTypes: true }).catch(() => []);
  for (const e of entries) {
    const p = `${root}/${e.name}`;
    if (e.isDirectory()) yield* walkFiles(p, exts);
    else if (e.isFile() && !e.name.includes(".test.") && exts.some((x) => e.name.endsWith(x))) {
      yield p;
    }
  }
}
/**
 * Whether a source can carry style calls: a call without the import does
 * not exist, so runtime files that merely share a name (a machine's local
 * `field()`) are not calls.
 */
export function carriesStyleCalls(source: string): boolean {
  return source.includes("@spinjs/spinnaret");
}

/** One call that fails to compile, and the languages that fail it. */
export interface RecipesProblem {
  readonly file: string;
  readonly languages: readonly string[];
  readonly message: string;
  readonly fix: string;
  readonly suggestion: string | null;
}

/** Every dotted token path the languages declare, for typo suggestions. */
function leafPaths(languages: Record<string, unknown>): string[] {
  const out = new Set<string>();
  for (const doc of Object.values(languages)) {
    const parsed = parseTokens(doc);
    if (!parsed.ok) continue;
    for (const leaf of Object.values(indexTree(parsed.tree).leaves)) {
      out.add(leaf.path.join("."));
    }
  }
  return [...out];
}

/** The quoted name a diagnostic carries, if it carries one. */
function quotedName(message: string): string | null {
  const match = /"([^"]+)"/.exec(message);
  return match === null ? null : (match[1] as string);
}

/**
 * Every error compiling `files` under each language, deduplicated across
 * languages: the same failure everywhere is one problem wearing many names.
 */
export function checkRecipes(
  files: Record<string, string>,
  languages: Record<string, unknown>,
): RecipesProblem[] {
  const keyframes = new Set<string>(KEYFRAME_NAMES);
  const paths = leafPaths(languages);
  const byKey = new Map<
    string,
    { file: string; message: string; fix: string; languages: Set<string> }
  >();
  for (const [language, doc] of Object.entries(languages)) {
    const out = compileProject(files, { [language]: doc }, "migration", {
      animationExists: (name) => keyframes.has(name),
      emitTheme: false,
    });
    for (const diagnostic of out.diagnostics) {
      if (diagnostic.severity !== "error") continue;
      const key = `${diagnostic.code}\u0000${diagnostic.message}\u0000${diagnostic.fix}`;
      const entry = byKey.get(key) ?? {
        file: "",
        message: diagnostic.message,
        fix: diagnostic.fix,
        languages: new Set<string>(),
      };
      const fileMatch = /^([^:]+): /.exec(diagnostic.message);
      // Token failures carry the call hash, not the file: only a prefix
      // naming a compiled file is one. The quoted path locates the rest.
      if (fileMatch !== null && (fileMatch[1] as string) in files) {
        entry.file = fileMatch[1] as string;
      }
      entry.languages.add(language);
      byKey.set(key, entry);
    }
  }
  const problems: RecipesProblem[] = [];
  for (const entry of byKey.values()) {
    const quoted = quotedName(entry.message);
    let suggestion: string | null = null;
    if (quoted !== null) {
      if (entry.message.includes("unknown token")) {
        suggestion = closest(paths, quoted);
      } else if (entry.message.includes("not utility-shaped")) {
        const segments = quoted.split(".");
        suggestion = closest([...CSS_PROPS], segments[segments.length - 1] as string);
      }
    }
    // The message repeats the file the report already names; strip it.
    const message = entry.file === "" ? entry.message : entry.message.slice(entry.file.length + 2);
    problems.push({
      file: entry.file,
      languages: [...entry.languages].sort(),
      message,
      fix: entry.fix,
      suggestion,
    });
  }
  problems.sort((a, b) => {
    if (a.file !== b.file) return a.file < b.file ? -1 : 1;
    if (a.message !== b.message) return a.message < b.message ? -1 : 1;
    return 0;
  });
  return problems;
}

if (import.meta.main) {
  const { installNativeOxcParser } = await import("@spinjs/spinnaret/node-parser");
  installNativeOxcParser();
  const files: Record<string, string> = {};
  for (const root of SOURCES) {
    for await (const entryPath of walkFiles(root, [".spin", ".html", ".tsx", ".ts"])) {
      const source = await readFile(entryPath, "utf8");
      if (!carriesStyleCalls(source)) continue;
      files[entryPath] = source;
    }
  }
  const problems = checkRecipes(files, designLanguages as Record<string, unknown>);
  const count = Object.keys(files).length;
  if (problems.length > 0) {
    console.error(`recipes: ${problems.length} problem(s) in ${count} file(s):`);
    for (const problem of problems) {
      const where = problem.file === "" ? "" : `${problem.file} `;
      console.error(`  ${where}[${problem.languages.join(", ")}]: ${problem.message}`);
      console.error(`    fix: ${problem.fix}`);
      if (problem.suggestion !== null) {
        console.error(`    Did you mean "${problem.suggestion}"?`);
      }
    }
    process.exit(1);
  }
  console.log(`recipes: ${count} files, all compiled`);
}
