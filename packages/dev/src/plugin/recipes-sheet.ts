// Recipes sheet: typed calls to CSS, shared by the node stage and the vent.
import {
  KEYFRAMES_CSS,
  KEYFRAME_NAMES,
  compileProject,
  createProjectCache,
  type ProjectCache,
  type ProjectOut,
  type ProjectOptions,
} from "@spinjs/spinnaret";
import type { IconResolver } from "@spinjs/spinnaret/icons";
import { resolveIncludesSync } from "@spinjs/spin/compiler";
import { extractScript, parse, type Node } from "@spinjs/spinnaret/markup";
import { expandExtends, type ThemeDocument } from "@spinjs/theme";
import type { ManagedFontDeclaration } from "@spinjs/theme/base";

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

export interface RecipesSheetInput {
  readonly onTokenRead?: ProjectOptions["onTokenRead"];
  /** Source texts by path. Only compilable extensions scan; tests never do. */
  readonly files: Readonly<Record<string, string>>;
  /**
   * Source converters keyed by extension including the dot (e.g. `.mdx`).
   * A converter overrides the built-in conversion for its extension.
   */
  readonly converters?: Readonly<Record<string, (source: string, path: string) => string>>;
  readonly themes: Record<string, ThemeDocument>;
  /** False when the styles manifest omits reset. */
  readonly emitReset: boolean;
  /** False for isolated specimens: no `:where(:root)` defaults, so host inheritance drives theme vars. */
  readonly emitRootTheme?: boolean;
  /** The caller's compile memory, held across generates; required so no caller slow-paths by accident. */
  readonly cache: ProjectCache;
  /** Brand icon resolver. Absent: icon() calls diagnose. */
  readonly icons?: IconResolver;
  /** The design-system specifier prefix(es) primitive imports resolve against. */
  readonly specifierPrefix?: string | readonly string[];
  /** Host-file utilities policy; absent leaves every file unrestricted. */
  readonly utilities?: "*" | readonly string[];
  /** Whether a project-relative file is host code. */
  readonly hostFile?: (file: string) => boolean;
}

export interface RecipesSheetOut {
  readonly css: string;
  readonly diagnostics: ProjectOut["diagnostics"];
  readonly managedFonts: readonly ManagedFontDeclaration[];
}

/** Extensions the sheet converts or scans without a user converter. */
const BUILTIN_EXTENSIONS: readonly string[] = [
  ".ts",
  ".tsx",
  ".js",
  ".jsx",
  ".mjs",
  ".cjs",
  ".mts",
  ".cts",
  ".spin",
  ".vue",
  ".svelte",
  ".astro",
];

/** The extension of a path, dot included, or undefined for a bare name. */
function extensionOf(path: string): string | undefined {
  const dot = path.lastIndexOf(".");
  const slash = Math.max(path.lastIndexOf("/"), path.lastIndexOf("\\"));
  return dot > slash ? path.slice(dot) : undefined;
}

/** Test/spec/`.d.ts` files never compile: fixtures spell invalid calls on purpose. */
function compilable(
  path: string,
  converters?: Readonly<Record<string, (source: string, path: string) => string>>,
): boolean {
  if (path.endsWith(".d.ts")) return false;
  if (/(^|\.)(test|spec)\./.test(path)) return false;
  const extension = extensionOf(path);
  if (extension === undefined) return false;
  return BUILTIN_EXTENSIONS.includes(extension) || converters?.[extension] !== undefined;
}

/** A match blanked, newlines kept: downstream spans stay on their source lines. */
const blank = (match: string): string => match.replace(/[^\n]/g, " ");

/** One JS unit and its source offset. */
interface SpinUnit {
  readonly start: number;
  readonly js: string;
  readonly script: boolean;
}

/** The script body and its source offset, verified against the match it came from. */
function scriptUnit(source: string): SpinUnit | null {
  const body = extractScript(source);
  if (body === undefined) return null;
  const open = /<script(\s[^>]*)?>/g;
  let match: RegExpExecArray | null;
  while ((match = open.exec(source)) !== null) {
    const start = match.index + match[0].length;
    if (source.slice(start, start + body.length) === body) {
      return { start, js: body, script: true };
    }
  }
  return null;
}

/** Every template expression whose value reaches the DOM: attrs, spreads, text. */
function markupUnits(markup: string): SpinUnit[] {
  const out: SpinUnit[] = [];
  const push = (start: unknown, js: unknown): void => {
    if (typeof js === "string" && typeof start === "number" && Number.isFinite(start)) {
      out.push({ start, js, script: false });
    }
  };
  const walk = (nodes: readonly Node[] | undefined): void => {
    for (const node of nodes ?? []) {
      if (node.kind === "element") {
        for (const attr of node.attrs ?? []) {
          if (attr.value?.kind === "expr") push(attr.value.span?.start, attr.value.expr);
        }
        for (const spread of node.spreads ?? []) push(spread.span?.start, spread.expr);
        walk(node.children);
      } else if (node.kind === "for") {
        walk(node.body);
      } else {
        for (const part of node.parts ?? []) {
          if (part.kind === "expr") push(part.span?.start, part.expr);
        }
      }
    }
  };
  walk(parse(markup).nodes);
  return out;
}

/** Line-padded JS assembly shared by `.spin` and SFC conversion. */
function assembleJs(source: string, units: SpinUnit[]): string {
  units.sort((a, b) => a.start - b.start);
  const lineStarts: number[] = [0];
  for (let i = 0; i < source.length; i++) {
    if (source[i] === "\n") lineStarts.push(i + 1);
  }
  const lineOf = (offset: number): number => {
    let low = 0;
    let high = lineStarts.length - 1;
    while (low < high) {
      const mid = (low + high + 1) >> 1;
      if (lineStarts[mid]! <= offset) low = mid;
      else high = mid - 1;
    }
    return low + 1;
  };
  let out = "";
  let line = 1;
  for (const unit of units) {
    out += "\n".repeat(Math.max(0, lineOf(unit.start) - line));
    const js = unit.script ? unit.js : `(${unit.js});`;
    out += js;
    line = lineOf(unit.start) + (js.match(/\n/g) ?? []).length;
  }
  return out;
}

/**
 * `.spin` source to line-faithful JS: script + DOM-reaching template
 * expressions, padded to source lines. Broken markup still yields the script.
 */
export function spinToJs(source: string): string {
  if (typeof source !== "string") return "";
  const units: SpinUnit[] = [];
  const script = scriptUnit(source);
  if (script !== null) units.push(script);
  const markup = source
    .replace(/<!--[\s\S]*?-->/g, blank)
    .replace(/<script(\s[^>]*)?>[\s\S]*?<\/script\s*>/g, blank)
    .replace(/<style(\s[^>]*)?>[\s\S]*?<\/style\s*>/g, blank);
  try {
    units.push(...markupUnits(markup));
  } catch {
    // Unparseable markup: the script's calls still compile.
  }
  return assembleJs(source, units);
}

/**
 * `.vue`/`.svelte` source to line-faithful JS: every script block plus the
 * template expressions that reach the DOM (Vue bindings/interpolations,
 * Svelte `{expr}` attrs and text). Calls in plain attr values are
 * framework-side strings and never reach the scanner.
 */
export function sfcToJs(source: string, kind: "vue" | "svelte"): string {
  if (typeof source !== "string") return "";
  const units: SpinUnit[] = [];
  for (const match of source.matchAll(/<script(\s[^>]*)?>([\s\S]*?)<\/script\s*>/g)) {
    units.push({ start: match.index + match[0].indexOf(match[2]!), js: match[2]!, script: true });
  }
  const markup = source
    .replace(/<!--[\s\S]*?-->/g, blank)
    .replace(/<script(\s[^>]*)?>[\s\S]*?<\/script\s*>/g, blank)
    .replace(/<style(\s[^>]*)?>[\s\S]*?<\/style\s*>/g, blank);
  if (kind === "svelte") {
    try {
      units.push(...markupUnits(markup));
    } catch {
      // Unparseable markup: the script's calls still compile.
    }
  } else {
    for (const match of markup.matchAll(/[:@][\w.-]+\s*=\s*"([^"]*)"|v-[\w.-]+\s*=\s*"([^"]*)"/g)) {
      const expr = match[1] ?? match[2]!;
      units.push({ start: match.index + match[0].indexOf(expr), js: expr, script: false });
    }
    for (const match of markup.matchAll(/\{\{([\s\S]*?)\}\}/g)) {
      units.push({ start: match.index + 2, js: match[1]!, script: false });
    }
  }
  return assembleJs(source, units);
}

/**
 * `.astro` source to line-faithful JS: the leading `---` frontmatter block
 * plus the template expressions that reach the DOM (`{expr}` attrs, spreads,
 * text). Unparseable markup still yields the frontmatter.
 */
export function astroToJs(source: string): string {
  if (typeof source !== "string") return "";
  const units: SpinUnit[] = [];
  const frontmatter = astroFrontmatter(source);
  if (frontmatter !== null) units.push(frontmatter.unit);
  const body = frontmatter === null
    ? source
    : blank(source.slice(0, frontmatter.end)) + source.slice(frontmatter.end);
  const markup = body
    .replace(/<!--[\s\S]*?-->/g, blank)
    .replace(/<!doctype[^>]*>/gi, blank)
    .replace(/<script(\s[^>]*)?>[\s\S]*?<\/script\s*>/g, blank)
    .replace(/<style(\s[^>]*)?>[\s\S]*?<\/style\s*>/g, blank);
  try {
    units.push(...markupUnits(markup));
  } catch {
    // Unparseable markup: the frontmatter's calls still compile.
  }
  return assembleJs(source, units);
}

/** The leading `---` fence block: its body as a script unit and where it ends. */
function astroFrontmatter(source: string): { unit: SpinUnit; end: number } | null {
  const open = /^---[ \t]*\r?\n/.exec(source);
  if (open === null) return null;
  const start = open[0].length;
  const close = /^---[ \t]*(?:\r?\n|$)/m.exec(source.slice(start));
  if (close === null) return null;
  return {
    unit: { start, js: source.slice(start, start + close.index), script: true },
    end: start + close.index + close[0].length,
  };
}

/** The @keyframes block one name owns, braces balanced. */
function keyframesBlock(name: string): string {
  const at = KEYFRAMES_CSS.indexOf(`@keyframes ${name} {`);
  if (at < 0) return "";
  let depth = 0;
  for (let i = at; i < KEYFRAMES_CSS.length; i++) {
    if (KEYFRAMES_CSS[i] === "{") depth++;
    else if (KEYFRAMES_CSS[i] === "}") {
      depth--;
      if (depth === 0) return KEYFRAMES_CSS.slice(at, i + 1);
    }
  }
  return "";
}

export function compileRecipesSheet(input: RecipesSheetInput): RecipesSheetOut {
  const inputFiles: Readonly<Record<string, string>> = isPlainObject(input?.files) ? input.files : {};
  const cache: ProjectCache =
    input?.cache?.spun instanceof Map && input?.cache?.scans instanceof Map
      ? input.cache
      : createProjectCache();
  const files: Record<string, string> = {};
  for (const key of cache.spun.keys()) {
    if (!(key in inputFiles)) cache.spun.delete(key);
  }
  for (const [path, text] of Object.entries(inputFiles)) {
    if (typeof text !== "string" || !compilable(path, input?.converters)) continue;
    const extension = extensionOf(path)!;
    const converter = input?.converters?.[extension];
    const kind = path.endsWith(".spin")
      ? "spin"
      : path.endsWith(".vue")
        ? "vue"
        : path.endsWith(".svelte")
          ? "svelte"
          : path.endsWith(".astro")
            ? "astro"
            : undefined;
    if (converter === undefined && kind === undefined) {
      files[path] = text;
      continue;
    }
    const source = text.includes("<include")
      ? resolveIncludesSync(text, path, (target) => inputFiles[target])
      : text;
    const hit = cache.spun.get(path);
    if (hit !== undefined && hit.source === source && typeof hit.js === "string") {
      files[path] = hit.js;
      continue;
    }
    let js: string;
    if (converter !== undefined) js = converter(source, path);
    else if (kind === "spin") js = spinToJs(source);
    else if (kind === "astro") js = astroToJs(source);
    else js = sfcToJs(source, kind === "vue" ? "vue" : "svelte");
    cache.spun.set(path, { source, js });
    files[path] = js;
  }
  const themes = Object.fromEntries(
    Object.entries(isPlainObject(input?.themes) ? input.themes : {})
      .filter(([, doc]) => isPlainObject(doc))
      .map(([name, doc]) => [name, expandExtends(doc)]),
  );
  const out = compileProject(files, themes, "migration", {
    ...(input?.icons === undefined ? {} : { icons: input.icons }),
    ...(input?.specifierPrefix === undefined ? {} : { specifierPrefix: input.specifierPrefix }),
    onTokenRead: input?.onTokenRead,
    ...(input?.utilities === undefined ? {} : { utilities: input.utilities }),
    ...(input?.hostFile === undefined ? {} : { hostFile: input.hostFile }),
    emitTheme: true,
    emitReset: input?.emitReset ?? false,
    ...(input?.emitRootTheme === undefined ? {} : { emitRootTheme: input.emitRootTheme }),
    animationExists: (name) => KEYFRAME_NAMES.has(name),
  }, cache);
  let keyframes = "";
  for (const name of new Set(out.keyframes ?? [])) {
    if (KEYFRAME_NAMES.has(name)) keyframes += keyframesBlock(name);
  }
  const css = typeof out.css === "string" ? out.css : "";
  return {
    css: css + keyframes,
    diagnostics: out.diagnostics ?? [],
    managedFonts: out.managedFonts ?? [],
  };
}

export interface RecipesReportInput {
  readonly strict: boolean | undefined;
  readonly envMode: "dev" | "build";
  readonly report: (message: string) => void;
}

/** Throw or warn on recipes diagnostics, mirroring the strict-classes gate. */
export function throwOrReportRecipes(
  diagnostics: ProjectOut["diagnostics"],
  input: RecipesReportInput,
): void {
  const problems = Array.isArray(diagnostics) ? diagnostics.filter(Boolean) : [];
  if (input?.strict === false || problems.length === 0) return;
  const lines = problems.flatMap((d) => [
    `  ${typeof d?.message === "string" ? d.message : String(d?.message ?? "")}`,
    `    fix: ${typeof d?.fix === "string" ? d.fix : String(d?.fix ?? "")}`,
  ]);
  const message = `recipes: ${problems.length} problem(s):\n${lines.join("\n")}`;
  if (input?.strict === true || input?.envMode === "build") throw new Error(message);
  input?.report?.(message);
}
