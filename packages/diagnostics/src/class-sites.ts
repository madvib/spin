/**
 * Every authored class list in a file, in the source's own offsets.
 *
 * Class attributes are the old surface; `s.Part({...})` and
 * `s.Slot(row, {...})` style bags are the new one. Rules, corpus, LSP, and
 * the build must read the same sites, so this module is the one reader.
 * It adds bag sites to the AST-based attribute reader rather than
 * replacing it: attributes keep their parser-specific handling, and bags
 * are found by a bounded source scan over the call's style object.
 */

import { expandVariantGroups, spreadStyleEntries } from "@spinjs/runtime/runtime";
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

/** Split a class list into tokens with source offsets. */
export function classSiteTokens(value: string, start: number): ClassSiteToken[] {
  const out: ClassSiteToken[] = [];
  let at = 0;
  while (at < value.length) {
    while (at < value.length && /\s/.test(value[at] ?? "")) at++;
    if (at >= value.length) break;
    let end = at;
    while (end < value.length && !/\s/.test(value[end] ?? "")) end++;
    let after = end;
    while (after < value.length && /\s/.test(value[after] ?? "")) after++;
    out.push({
      value: value.slice(at, end),
      range: [start + at, start + end],
      spaceBefore: at > 0 && /\s/.test(value[at - 1] ?? ""),
      spaceAfter: after > end,
    });
    at = end;
  }
  return out;
}

/** The edit that drops one authored class token, with the touching space. */
export function classSiteRemovalOf(token: ClassSiteToken): { readonly range: readonly [number, number]; readonly text: string } {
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

/** Literal class attributes in markup a TS parser cannot read. */
function markupClassSites(file: string, code: string): ClassSite[] {
  const out: ClassSite[] = [];
  const pattern = /\b(?:class|className|classList)\s*=\s*"([^"]*)"/g;
  for (const match of code.matchAll(pattern)) {
    const start = (match.index ?? 0) + match[0].indexOf('"') + 1;
    const value = match[1] ?? "";
    const tokens = expandVariantGroups(value).split(/\s+/).filter(Boolean);
    if (tokens.length === 0) continue;
    const pos = positionOf(code, start);
    out.push({
      file,
      kind: "attribute",
      line: pos.line,
      column: pos.column,
      classes: tokens,
      range: [start, start + value.length],
      value,
      tokens: classSiteTokens(value, start),
    });
  }
  return out;
}

/** Backwards-compatible name for the original class-attribute shape. */
export type ClassAttribute = ClassSite;

/** The class attributes of a file, read through the same AST the rules walk. */
export function classAttributeSitesOf(file: string, code: string): ClassSite[] {
  if (/\.(?:spin|html|vue|svelte|astro)$/.test(file)) {
    return markupClassSites(file, code);
  }
  let ast;
  try {
    ast = parseFile(code, file);
  } catch {
    return markupClassSites(file, code);
  }
  const out: ClassSite[] = [];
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
  return out;
}

const CALL = /\.([A-Z][A-Za-z0-9]*)\s*\(/g;

function positionOf(code: string, offset: number): { line: number; column: number } {
  let line = 1;
  let last = -1;
  for (let i = 0; i < offset; i++) {
    if (code.charCodeAt(i) === 10) {
      line += 1;
      last = i;
    }
  }
  return { line, column: offset - last };
}

function matchingParen(code: string, open: number): number | undefined {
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
    if (ch === "(") depth++;
    else if (ch === ")") {
      depth--;
      if (depth === 0) return i;
    }
  }
  return undefined;
}

/** A style object's quoted string values, with their class-list offsets. */
function literalsIn(body: string, base: number, file: string, code: string): ClassSite[] {
  const out: ClassSite[] = [];
  let quote: string | undefined;
  let start = 0;
  for (let i = 0; i < body.length; i++) {
    const ch = body[i]!;
    if (quote !== undefined) {
      if (ch === "\\") { i++; continue; }
      if (ch !== quote) continue;
      const value = body.slice(start, i);
      quote = undefined;
      const tokens = expandVariantGroups(value).split(/\s+/).filter(Boolean);
      if (tokens.length === 0) continue;
      const range = [base + start, base + i] as const;
      const pos = positionOf(code, range[0]);
      out.push({
        file,
        kind: "bag",
        line: pos.line,
        column: pos.column,
        classes: tokens,
        range,
        value,
        tokens: classSiteTokens(value, range[0]),
      });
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
 * The runtime's `spreadStyleEntries` decides which calls are style bags;
 * this scanner only adds the source offsets the runtime API does not carry.
 */
export function styleBagSitesOf(file: string, code: string): ClassSite[] {
  const out: ClassSite[] = [];
  CALL.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = CALL.exec(code)) !== null) {
    const open = match.index + match[0].length - 1;
    const close = matchingParen(code, open);
    if (close === undefined) continue;
    const call = `s${code.slice(match.index, close + 1)}`;
    if (spreadStyleEntries(call).length === 0) continue;
    const args = code.slice(open + 1, close);
    const brace = args.indexOf("{");
    if (brace < 0) continue;
    const object = args.slice(brace);
    if (!object.startsWith("{")) continue;
    let depth = 0;
    let quote: string | undefined;
    let end = object.length;
    for (let i = 0; i < object.length; i++) {
      const ch = object[i]!;
      if (quote !== undefined) {
        if (ch === "\\") { i++; continue; }
        if (ch === quote) quote = undefined;
        continue;
      }
      if (ch === '"' || ch === "'" || ch === "`") { quote = ch; continue; }
      if (ch === "{") depth++;
      else if (ch === "}") {
        depth--;
        if (depth === 0) { end = i; break; }
      }
    }
    const base = open + 1 + brace + 1;
    out.push(...literalsIn(object.slice(1, end), base, file, code));
    CALL.lastIndex = close + 1;
  }
  return out.toSorted((a, b) => a.range[0] - b.range[0]);
}

/** Attributes and style bags in one ordered list. */
export function classSitesOf(file: string, code: string): ClassSite[] {
  return [...classAttributeSitesOf(file, code), ...styleBagSitesOf(file, code)]
    .toSorted((a, b) => a.range[0] - b.range[0]);
}
