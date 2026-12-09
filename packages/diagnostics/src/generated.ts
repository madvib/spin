/**
 * The classes a lint scope declares, read off the files.
 *
 * A linter's visitor asks about the classes in the file it is reading —
 * never about a tree walk. This module reads those declarations (plus the
 * project roots that own them) so a scope can be preloaded before the
 * first visitor runs.
 */

import { readdirSync, readFileSync, statSync } from "node:fs";
import { basename, join } from "node:path";

/**
 * A component parse that outran its budget.
 *
 * Well-formed files parse in milliseconds; a parse past the budget is
 * pathological input, not a large file. The lint catches this and falls
 * back to the regex scan, so one bad file degrades rather than hangs.
 */
export class ParseBudgetError extends Error {
  readonly file: string;
  constructor(file: string) {
    super(`parsing ${file} exceeded the 2000ms budget`);
    this.name = "ParseBudgetError";
    this.file = file;
  }
}

/* ------------------------------------------------------- the candidates -- */

type RuntimeSyntax = Pick<
  typeof import("@spinjs/components/runtime"),
  "classTokens" | "expandVariantGroups" | "parse"
>;

let syntaxCache: RuntimeSyntax | undefined | null;

async function syntax(): Promise<RuntimeSyntax | undefined> {
  if (syntaxCache === undefined) {
    syntaxCache = await import("@spinjs/components/runtime").catch(() => null) ?? null;
  }
  return syntaxCache ?? undefined;
}

function expandGroups(text: string, runtime: RuntimeSyntax | undefined): string[] {
  if (runtime === undefined) {
    return text.split(/\s+/).filter((token) => token.length > 0);
  }
  return runtime.expandVariantGroups(text).split(/\s+/).filter((token) => token.length > 0);
}

/** A component parse past this long is pathological, not large. */
const PARSE_BUDGET_MS = 2000;

/** The files a scope walk reads. */
const SOURCE = /\.(?:tsx?|jsx?|mjs|cjs|vue|svelte|astro|html?|spin)$/;

/**
 * The classes a file's markup declares.
 *
 * A class attribute is either a string or a template: a template's static
 * text is still the classes the author wrote, and the expressions in it are
 * the author's own arithmetic. Both are read, because the generator has to
 * be asked about every class the project writes — a class nobody asks
 * about is a class the vocabulary cannot vouch for.
 */
const CLASS_ATTRIBUTE =
  /(?:class|className|:class|v-bind:class)\s*=\s*\{?\s*(?:"([^"]*)"|'([^']*)'|`([^`]*)`)/g;

/** The classes a template literal spells, apart from its expressions. */
function staticClasses(text: string): string[] {
  const out: string[] = [];
  for (const part of text.split(/\$\{[^}]*\}/)) {
    for (const cls of part.split(/\s+/)) {
      if (cls.length > 0) out.push(cls);
    }
  }
  return out;
}

/**
 * Every class a set of files declares.
 *
 * The caller names the scope. Staged text takes precedence over disk.
 */
export async function candidatesIn(
  files: readonly string[],
  staged?: (file: string) => string | undefined,
): Promise<Set<string>> {
  const runtime = await syntax();
  const out = new Set<string>();
  for (const file of files) {
    for (const cls of classesIn(file, runtime, staged?.(file))) out.add(cls);
  }
  return out;
}

/** The classes one file declares. */
function classesIn(path: string, runtime: RuntimeSyntax | undefined, staged?: string): string[] {
  let text = staged;
  if (text === undefined) {
    try {
      text = readFileSync(path, "utf8") as string;
    } catch {
      return [];
    }
  }
  if (/\.(?:html?|spin|vue|svelte|astro)$/.test(path)) {
    try {
      const stripped = text
        .replace(/^---[\s\S]*?---/, "")
        .replace(/<!--[\s\S]*?-->/g, "")
        .replace(/<script(\s[^>]*)?>[\s\S]*?<\/script>\s*/g, "")
        .replace(/<style(\s[^>]*)?>[\s\S]*?<\/style>\s*/g, "")
        .replace(/<\/?template(\s[^>]*)?>/g, "");
      if (runtime !== undefined) {
        const start = Date.now();
        const ir = runtime.parse(stripped);
        if (Date.now() - start > PARSE_BUDGET_MS) throw new ParseBudgetError(path);
        return runtime.classTokens(ir);
      }
    } catch {
      // Not a component: fall through to the regex scan below.
    }
  }
  const out: string[] = [];
  for (const match of text.matchAll(CLASS_ATTRIBUTE)) {
    const quoted = match[1] ?? match[2];
    if (quoted !== undefined) {
      for (const cls of expandGroups(quoted, runtime)) out.push(cls);
      continue;
    }
    for (const cls of templateClasses(match[3] ?? "", runtime)) out.push(cls);
  }
  for (
    const match of text.matchAll(
      /(?:class|className|classList)\s*=\s*\{([\s\S]*?)\}(?=\s+[a-zA-Z_:/-]|\s*\/?>)/g,
    )
  ) {
    for (const literal of (match[1] ?? "").matchAll(/"([^"]*)"|'([^']*)'|`([^`]*)`/g)) {
      const quoted = literal[1] ?? literal[2];
      if (quoted !== undefined) {
        for (const cls of expandGroups(quoted, runtime)) out.push(cls);
        continue;
      }
      for (const cls of templateClasses(literal[3] ?? "", runtime)) out.push(cls);
    }
  }
  return out;
}

/**
 * The classes a template literal spells, holes apart.
 *
 * A template's static text is still authored classes; the holes are the
 * author's arithmetic, read apart from them like everywhere else. A quoted
 * literal nested in a hole (`${size ?? "h-[24rem]"}`) still names its
 * classes, so those are read too — otherwise the vocabulary misses a class
 * the rules plainly see.
 */
function templateClasses(text: string, runtime: RuntimeSyntax | undefined): string[] {
  const out: string[] = [];
  for (const inner of text.matchAll(/"([^"]*)"|'([^']*)'/g)) {
    for (const cls of expandGroups(inner[1] ?? inner[2] ?? "", runtime)) out.push(cls);
  }
  for (const cls of staticClasses(text)) out.push(cls);
  return out;
}

/* ------------------------------------------------------- the argv scope -- */

/** The directories a scope walk never enters: version control and installs are never linted. */
const NEVER_ENTERED = new Set([".git", "node_modules"]);

/**
 * The files under a scope entry: the file itself, or the sources under a
 * named directory.
 *
 * The scope is what the invocation named — the paths on the command line —
 * never the tree around them: linting one file warms one file, and linting
 * a directory warms what the linter will visit. Flags, globs, and missing
 * paths name nothing.
 */
function scopeFiles(entries: readonly string[]): string[] {
  const out: string[] = [];
  const stack = [...entries];
  while (stack.length > 0) {
    const entry = stack.pop() as string;
    if (entry.startsWith("-") || entry.includes("*")) continue;
    let stat: { isFile(): boolean; isDirectory(): boolean };
    try {
      stat = statSync(entry);
    } catch {
      continue;
    }
    if (stat.isFile()) {
      if (SOURCE.test(entry)) out.push(entry);
      continue;
    }
    if (!stat.isDirectory()) continue;
    let names: { name: string; isDirectory(): boolean }[];
    try {
      names = readdirSync(entry, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const name of names) {
      if (name.isDirectory() && NEVER_ENTERED.has(name.name)) continue;
      stack.push(join(entry, name.name));
    }
  }
  return out;
}

/**
 * The integrations the invocation's own scope needs, loaded per project.
 *
 * Read once at plugin load: linter visitors are synchronous with no async
 * hook, so the integrations they read are loaded before the first visitor
 * runs.
 */
export async function warmArgvScope(argv: readonly string[] = process.argv.slice(2)): Promise<void> {
  const files = scopeFiles(argv);
  const { findProjectRootIn, projectRootFor } = await import("./project.ts");
  const { loadSpinIntegration } = await import("@spinjs/server/project");
  const { forgetFacts } = await import("./provider.ts");
  const toolRoot = findProjectRootIn(process.cwd(), process.cwd()) ?? "";
  const byScopeRoot = new Map<string, string[]>();
  for (const file of files) {
    const root = projectRootFor(file) ?? toolRoot;
    const list = byScopeRoot.get(root) ?? [];
    list.push(file);
    byScopeRoot.set(root, list);
  }
  if (byScopeRoot.size === 0 && toolRoot !== "") {
    byScopeRoot.set(toolRoot, []);
  }
  for (const root of byScopeRoot.keys()) {
    if (root === "") continue;
    await loadSpinIntegration(root);
    forgetFacts(root);
  }
}

/**
 * Whether the plugin was loaded by a linter: an argv entry naming the
 * linter's own binary.
 *
 * The basename pins the binary — `oxlint`, `oxlint@1.85.0` under bunx,
 * `eslint`, `eslint.js` — so a test file that merely mentions a linter
 * (`eslint.test.ts`) never warms a scope it never asked for.
 */
function hostedByLinter(argv: readonly string[]): boolean {
  return argv.slice(0, 2).some((entry) => /^(?:oxlint|eslint)(?:@.*|\.js|\.exe)?$/.test(basename(entry)));
}

/**
 * Warm the invocation's scope when a linter hosts the plugin, else nothing.
 *
 * Plugin entries await this at load: under `oxlint` or `eslint` the named
 * scope is resolved before the first visitor runs, and everywhere else —
 * unit tests, the LSP, the bundler — import stays fast.
 */
export async function warmIfLinterHost(): Promise<void> {
  if (!hostedByLinter(process.argv)) return;
  await warmArgvScope();
}
