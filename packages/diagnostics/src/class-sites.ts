/**
 * Every authored class list in a file, in the source's own offsets.
 *
 * Invariant: attributes keep their parser-specific handling; bags are
 * found by a bounded source scan over the call's style object.
 */
import { expandVariantGroups, spreadStyleEntries } from "@spinjs/spinnaret/markup";
import { parseFile } from "./engine.ts";
import { classListOf } from "./rules.ts";
import { walk } from "./walk.ts";

/** One class token and the text it occupies inside a class site. */
export interface ClassSiteToken {
  readonly value: string;
  readonly range: readonly [number, number];
  readonly spaceBefore: boolean;
  readonly spaceAfter: boolean;
}

const WHITESPACE = /\s/;

/** Split a class list into tokens with source offsets. */
export function classSiteTokens(value: string, start: number): ClassSiteToken[] {
  const out: ClassSiteToken[] = [];
  let at = 0;
  while (at < value.length) {
    while (at < value.length && WHITESPACE.test(value[at] ?? "")) at++;
    if (at >= value.length) break;
    let end = at;
    while (end < value.length && !WHITESPACE.test(value[end] ?? "")) end++;
    out.push({
      value: value.slice(at, end),
      range: [start + at, start + end],
      spaceBefore: at > 0 && WHITESPACE.test(value[at - 1] ?? ""),
      spaceAfter: end < value.length && WHITESPACE.test(value[end] ?? ""),
    });
    at = end;
  }
  return out;
}

/** The edit that drops one authored class token, with the touching space. */
export function classSiteRemovalOf(
  token: Pick<ClassSiteToken, "range" | "spaceBefore" | "spaceAfter">,
): { readonly range: readonly [number, number]; readonly text: string } {
  const [start, end] = token.range;
  if (token.spaceAfter) return { range: [start, end + 1], text: "" };
  if (token.spaceBefore) return { range: [start - 1, end], text: "" };
  return { range: [start, end], text: "" };
}

/** One authored class list and the text it occupies. */
export interface ClassSite {
  readonly file: string;
  /** `attribute` for markup class lists, `bag` for style-config entries. */
  readonly kind: "attribute" | "bag";
  readonly line: number;
  readonly column: number;
  readonly classes: readonly string[];
  /** The class-list text's own range, without its surrounding quotes. */
  readonly range: readonly [number, number];
  readonly value: string;
  readonly tokens: readonly ClassSiteToken[];
}

type PositionOf = (offset: number) => { line: number; column: number };

/** Line starts for binary-search positions, so a site costs O(log n), not O(n). */
function positionOfFor(code: string): PositionOf {
  const starts = [0];
  for (let i = 0; i < code.length; i++) {
    if (code.charCodeAt(i) === 10) starts.push(i + 1);
  }
  return (offset) => {
    let lo = 0;
    let hi = starts.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if ((starts[mid] ?? 0) <= offset) lo = mid;
      else hi = mid - 1;
    }
    return { line: lo + 1, column: offset - (starts[lo] ?? 0) + 1 };
  };
}

/** One site from a raw class-list value, or undefined when it carries no tokens. */
function siteOf(
  file: string,
  kind: ClassSite["kind"],
  value: string,
  start: number,
  positionOf: PositionOf,
): ClassSite | undefined {
  const classes = expandVariantGroups(value).split(/\s+/).filter(Boolean);
  if (classes.length === 0) return undefined;
  const pos = positionOf(start);
  return {
    file,
    kind,
    line: pos.line,
    column: pos.column,
    classes,
    range: [start, start + value.length],
    value,
    tokens: classSiteTokens(value, start),
  };
}

/** Literal class attributes in markup a TS parser cannot read. */
function markupClassSites(file: string, code: string): ClassSite[] {
  const out: ClassSite[] = [];
  const positionOf = positionOfFor(code);
  const pattern = /\b(?:class|className|classList)\s*=\s*"([^"]*)"/g;
  for (const match of code.matchAll(pattern)) {
    const start = (match.index ?? 0) + match[0].indexOf('"') + 1;
    const site = siteOf(file, "attribute", match[1] ?? "", start, positionOf);
    if (site !== undefined) out.push(site);
  }
  return out;
}

/** The class attributes of a file, read through the same AST the rules walk. */
export function classAttributeSitesOf(file: string, code: string): ClassSite[] {
  if (/\.(?:spin|html|vue|svelte|astro)$/.test(file)) {
    return markupClassSites(file, code);
  }
  let ast;
  const out: ClassSite[] = [];
  try {
    ast = parseFile(code, file);
  } catch {
    return markupClassSites(file, code);
  }
  try {
    walk(ast, (node) => {
      if (node.type !== "JSXAttribute") return;
      const list = classListOf(node);
      if (list === undefined) return;
      out.push({
        file,
        kind: "attribute",
        line: node.loc?.start.line ?? 0,
        column: (node.loc?.start.column ?? 0) + 1,
        classes: list.classes,
        range: list.range,
        value: code.slice(list.range[0], list.range[1]),
        tokens: classSiteTokens(code.slice(list.range[0], list.range[1]), list.range[0]),
      });
    });
  } catch {
    // A malformed AST must report markup sites, never throw.
    return markupClassSites(file, code);
  }
  return out;
}

const CALL = /\.([A-Z][A-Za-z0-9]*)\s*\(/g;

/** Index of the bracket closing the one at `open`, skipping quoted text. */
function scanToClose(code: string, open: number, openCh: string, closeCh: string): number | undefined {
  let depth = 0;
  let quote: string | undefined;
  for (let i = open; i < code.length; i++) {
    const ch = code[i]!;
    if (quote !== undefined) {
      if (ch === "\\") { i++; continue; }
      if (ch === quote) quote = undefined;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === "`") { quote = ch; continue; }
    if (ch === openCh) depth++;
    else if (ch === closeCh) {
      depth--;
      if (depth === 0) return i;
    }
  }
  return undefined;
}

/** A style object's quoted string values, with their class-list offsets. */
function literalsIn(body: string, base: number, file: string, positionOf: PositionOf): ClassSite[] {
  const out: ClassSite[] = [];
  let quote: string | undefined;
  let start = 0;
  for (let i = 0; i < body.length; i++) {
    const ch = body[i]!;
    if (quote !== undefined) {
      if (ch === "\\") { i++; continue; }
      if (ch !== quote) continue;
      quote = undefined;
      const site = siteOf(file, "bag", body.slice(start, i), base + start, positionOf);
      if (site !== undefined) out.push(site);
      continue;
    }
    if (ch === '"' || ch === "'" || ch === "`") {
      quote = ch;
      start = i + 1;
    }
  }
  return out;
}

/**
 * Class lists inside `s.Part(...)` / `s.Slot(...)` style configs.
 *
 * Invariant: `spreadStyleEntries` decides which calls are style bags;
 * this scanner only adds the source offsets.
 */
export function styleBagSitesOf(file: string, code: string): ClassSite[] {
  const out: ClassSite[] = [];
  const positionOf = positionOfFor(code);
  CALL.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = CALL.exec(code)) !== null) {
    const open = match.index + match[0].length - 1;
    const close = scanToClose(code, open, "(", ")");
    if (close === undefined) continue;
    const call = `s${code.slice(match.index, close + 1)}`;
    let isStyleBag = false;
    try {
      isStyleBag = spreadStyleEntries(call).length > 0;
    } catch {
      continue;
    }
    if (!isStyleBag) continue;
    const args = code.slice(open + 1, close);
    const brace = args.indexOf("{");
    if (brace < 0) continue;
    const object = args.slice(brace);
    if (!object.startsWith("{")) continue;
    const end = scanToClose(object, 0, "{", "}") ?? object.length;
    const base = open + 1 + brace + 1;
    out.push(...literalsIn(object.slice(1, end), base, file, positionOf));
    CALL.lastIndex = close + 1;
  }
  return out.toSorted((a, b) => a.range[0] - b.range[0]);
}

/** Attributes and style bags in one ordered list. */
export function classSitesOf(file: string, code: string): ClassSite[] {
  return [...classAttributeSitesOf(file, code), ...styleBagSitesOf(file, code)]
    .toSorted((a, b) => a.range[0] - b.range[0]);
}
