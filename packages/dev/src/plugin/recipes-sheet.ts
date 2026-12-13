// Recipes sheet: typed calls to CSS for the two-track stages. Both the node
// stage and the vent read through here, so the recipes half behaves
// identically with or without a filesystem.
import {
  KEYFRAMES_CSS,
  KEYFRAME_NAMES,
  compileProject,
  type ProjectCache,
  type ProjectOut,
} from "@spinjs/spinnaret";
import type { IconResolver } from "@spinjs/spinnaret/icons";
import { resolveIncludesSync } from "@spinjs/runtime/compiler";
import { extractScript, parse, type Node } from "@spinjs/runtime/runtime";
import { expandExtends, type ThemeDocument } from "@spinjs/theme";

export interface RecipesSheetInput {
  /** Source texts by path. Only .ts/.tsx compile; tests never do. */
  readonly files: Readonly<Record<string, string>>;
  readonly themes: Record<string, ThemeDocument>;
  /** False when the styles manifest omits reset. */
  readonly emitReset: boolean;
  /** The caller's compile memory, held across generates; required so no caller slow-paths by accident. */
  readonly cache: ProjectCache;
  /** Brand icon resolver. Absent: icon() calls diagnose. */
  readonly icons?: IconResolver;
  /** The design-system specifier prefix primitive imports resolve against. */
  readonly specifierPrefix?: string;
}

export interface RecipesSheetOut {
  readonly css: string;
  readonly diagnostics: ProjectOut["diagnostics"];
}

/**
 * Test fixtures intentionally spell invalid calls, so tests never compile:
 * a typo a test asserts on must not fail the app's build.
 */
function compilable(path: string): boolean {
  if (path.endsWith(".d.ts")) return false;
  if (/(^|\.)(test|spec)\./.test(path)) return false;
  return path.endsWith(".ts") || path.endsWith(".tsx") || path.endsWith(".spin");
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
  const walk = (nodes: readonly Node[]): void => {
    for (const node of nodes) {
      if (node.kind === "element") {
        for (const attr of node.attrs) {
          if (attr.value.kind === "expr") {
            out.push({ start: attr.value.span.start, js: attr.value.expr, script: false });
          }
        }
        for (const spread of node.spreads) {
          out.push({ start: spread.span.start, js: spread.expr, script: false });
        }
        walk(node.children);
      } else if (node.kind === "for") {
        walk(node.body);
      } else {
        for (const part of node.parts) {
          if (part.kind === "expr") out.push({ start: part.span.start, js: part.expr, script: false });
        }
      }
    }
  };
  walk(parse(markup).nodes);
  return out;
}

/**
 * `.spin` source to line-faithful JS: the script plus every DOM-reaching
 * template expression, padded to its source lines so diagnostics point at
 * the `.spin` file. Broken markup still yields the script; the components
 * transform reports the breakage itself.
 */
export function spinToJs(source: string): string {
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
  const files: Record<string, string> = {};
  for (const key of input.cache.spun.keys()) {
    if (!(key in input.files)) input.cache.spun.delete(key);
  }
  for (const [path, text] of Object.entries(input.files)) {
    if (!compilable(path)) continue;
    if (!path.endsWith(".spin")) {
      files[path] = text;
      continue;
    }
    const source = text.includes("<include")
      ? resolveIncludesSync(text, path, (target) => input.files[target])
      : text;
    const hit = input.cache.spun.get(path);
    if (hit !== undefined && hit.source === source) {
      files[path] = hit.js;
      continue;
    }
    const js = spinToJs(source);
    input.cache.spun.set(path, { source, js });
    files[path] = js;
  }
  // Project documents arrive layered: $extends names the parent the values
  // inherit. The engine reads resolved documents, so the sheet expands each
  // theme first — the same merge the preset performs for its own track.
  const themes = Object.fromEntries(
    Object.entries(input.themes).map(([name, doc]) => [name, expandExtends(doc)]),
  );
  const out = compileProject(files, themes, "migration", {
    ...(input.icons === undefined ? {} : { icons: input.icons }),
    ...(input.specifierPrefix === undefined ? {} : { specifierPrefix: input.specifierPrefix }),
    emitTheme: true,
    emitReset: input.emitReset,
    animationExists: (name) => KEYFRAME_NAMES.has(name),
  }, input.cache);
  let keyframes = "";
  for (const name of out.keyframes) keyframes += keyframesBlock(name);
  return { css: out.css + keyframes, diagnostics: out.diagnostics };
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
  if (input.strict === false || diagnostics.length === 0) return;
  const lines = diagnostics.flatMap((d) => [`  ${d.message}`, `    fix: ${d.fix}`]);
  const message = `recipes: ${diagnostics.length} problem(s):\n${lines.join("\n")}`;
  if (input.strict === true || input.envMode === "build") throw new Error(message);
  input.report(message);
}
