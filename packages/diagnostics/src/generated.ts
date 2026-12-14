/**
 * The classes a lint scope declares, read off the files.
 *
 * A linter's visitor asks about the classes in the file it is reading —
 * never about a tree walk. This module reads those declarations (plus the
 * project roots that own them) so a scope can be preloaded before the
 * first visitor runs.
 */

import { readdirSync, readFileSync, realpathSync, statSync } from "node:fs";
import { basename, join } from "node:path";

/** A component parse past this long is pathological, not large. */
export const PARSE_BUDGET_MS = 2000;

/** A component parse that outran its budget; callers fall back to a regex scan. */
export class ParseBudgetError extends Error {
  readonly file: string;
  constructor(file: string) {
    super(`parsing ${file} exceeded the ${PARSE_BUDGET_MS}ms budget`);
    this.name = "ParseBudgetError";
    this.file = file;
  }
}

/* ------------------------------------------------------- the candidates -- */

type RuntimeSyntax = Pick<
  typeof import("@spinjs/runtime/runtime"),
  "classTokens" | "expandVariantGroups" | "parse"
>;

let syntaxCache: RuntimeSyntax | undefined;

async function syntax(): Promise<RuntimeSyntax | undefined> {
  if (syntaxCache === undefined) {
    // A failed import is not cached: a later call may succeed.
    syntaxCache = await import("@spinjs/runtime/runtime").catch(() => undefined);
  }
  return syntaxCache;
}

function expandGroups(text: string, runtime: RuntimeSyntax | undefined): string[] {
  if (runtime === undefined) {
    return text.split(/\s+/).filter((token) => token.length > 0);
  }
  return runtime.expandVariantGroups(text).split(/\s+/).filter((token) => token.length > 0);
}

/** The files a scope walk reads. */
const SOURCE = /\.(?:tsx?|jsx?|mjs|cjs|vue|svelte|astro|html?|spin)$/;

/** Matches one class attribute spelled as a quoted or template string. */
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
    pushLiteralClasses(out, match[1] ?? match[2], match[3], runtime);
  }
  for (
    const match of text.matchAll(
      /(?:class|className|classList)\s*=\s*\{([\s\S]*?)\}(?=\s+[a-zA-Z_:/-]|\s*\/?>)/g,
    )
  ) {
    for (const literal of (match[1] ?? "").matchAll(/"([^"]*)"|'([^']*)'|`([^`]*)`/g)) {
      pushLiteralClasses(out, literal[1] ?? literal[2], literal[3], runtime);
    }
  }
  return out;
}

/** Append the classes one quoted or template literal spells. */
function pushLiteralClasses(
  out: string[],
  quoted: string | undefined,
  template: string | undefined,
  runtime: RuntimeSyntax | undefined,
): void {
  if (quoted !== undefined) {
    for (const cls of expandGroups(quoted, runtime)) out.push(cls);
    return;
  }
  for (const cls of templateClasses(template ?? "", runtime)) out.push(cls);
}

/** Template-literal classes: static text plus quoted literals inside holes. */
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

/** Files under each scope entry; flags, globs, and missing paths name nothing. */
function scopeFiles(entries: readonly string[]): string[] {
  const out: string[] = [];
  const visitedDirs = new Set<string>();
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
    let dirKey = entry;
    try {
      dirKey = realpathSync(entry);
    } catch {
      // Unresolvable path: fall back to the entry as given.
    }
    if (visitedDirs.has(dirKey)) continue;
    visitedDirs.add(dirKey);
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

/** Load, once per project root in argv's scope, the integrations linter visitors need. */
export async function warmArgvScope(argv: readonly string[] = process.argv.slice(2)): Promise<void> {
  const files = scopeFiles(argv);
  const { findProjectRootIn, projectRootFor } = await import("./project.ts");
  const { loadSpinIntegration } = await import("@spinjs/server/project");
  const { forgetFacts } = await import("./provider.ts");
  let toolRoot = "";
  try {
    toolRoot = findProjectRootIn(process.cwd(), process.cwd()) ?? "";
  } catch {
    // Malformed project: nothing to warm.
  }
  const byScopeRoot = new Map<string, string[]>();
  for (const file of files) {
    let root = toolRoot;
    try {
      root = projectRootFor(file) ?? toolRoot;
    } catch {
      // Malformed project: warm it under the tool root instead.
    }
    const list = byScopeRoot.get(root) ?? [];
    list.push(file);
    byScopeRoot.set(root, list);
  }
  if (byScopeRoot.size === 0 && toolRoot !== "") {
    byScopeRoot.set(toolRoot, []);
  }
  for (const root of byScopeRoot.keys()) {
    if (root === "") continue;
    try {
      await loadSpinIntegration(root);
    } catch {
      // A project whose integration fails to load must not crash the linter.
      continue;
    }
    forgetFacts(root);
  }
}

/** Whether argv's first entries name a linter binary, not merely a file mentioning one. */
function hostedByLinter(argv: readonly string[]): boolean {
  return argv.slice(0, 2).some((entry) => /^(?:oxlint|eslint)(?:@.*|\.js|\.exe)?$/.test(basename(entry)));
}

/** Warm the invocation's scope when a linter hosts the plugin, else nothing. Never throws. */
export async function warmIfLinterHost(): Promise<void> {
  if (!hostedByLinter(process.argv)) return;
  try {
    await warmArgvScope();
  } catch {
    // Warming is best-effort: a malformed project must not crash plugin load.
  }
}
