/** The class strings a markup file names.
 *
 * A class attribute is static text or an expression. A static one names
 * its utilities outright. An expression names them in its string
 * literals — `class={"bg-surface" + (slider.dragging ? " scale-110" : "")}`
 * names two — and the vocabulary check has to see through it, or a
 * misspelled utility in a dynamic class is a dead rule nobody catches.
 *
 * The literals are collected, not evaluated: an expression's shape is not
 * the compiler's business, only which utilities it names.
 */

import type { Attr, AttrValue, ComponentIr, Node } from "./ir.ts";
import { expandVariantGroups } from "./expand-groups.ts";
import { matchBrace, skipQuoted } from "./braces.ts";

function templateText(text: string): string {
  let out = "";
  let i = 0;
  while (i < text.length) {
    const hole = text.indexOf("${", i);
    if (hole === -1) {
      out += text.slice(i);
      break;
    }
    out += text.slice(i, hole);
    const close = matchBrace(text, hole + 1, text.length);
    out += " ";
    i = close + 1;
  }
  return out;
}

/** The string literals an expression holds. */
function literalsOf(expression: string): string[] {
  const out: string[] = [];
  let i = 0;
  while (i < expression.length) {
    const quote = expression[i];
    if (quote !== '"' && quote !== "'" && quote !== "`") {
      i++;
      continue;
    }
    const end = skipQuoted(expression, i, expression.length);
    if (expression[end - 1] !== quote) break;
    const raw = expression.slice(i + 1, end - 1);
    const value = quote === "`" ? templateText(raw) : raw;
    if (value.length > 0) out.push(value);
    i = end;
  }
  return out;
}

/** The class tokens an attribute names. A variant group is one token
 * that names several (`data-[open]:(bg-x text-y)`), so the groups are
 * expanded before the tokens are split. */
export function classTokensOf(value: AttrValue): string[] {
  const out: string[] = [];
  const push = (text: string): void => {
    for (const token of expandVariantGroups(text).split(/\s+/)) {
      if (token.length > 0) out.push(token);
    }
  };
  if (value.kind === "static") {
    push(value.value);
    return out;
  }
  // A class LIST: the classes are the strings, and the conditions are
  // the objects' keys. A literal in a value is not a class.
  if (/^\s*[[{]/.test(value.expr)) {
    for (const part of listPartsOf(value.expr)) {
      if (part.kind === "string") push(part.value);
      else for (const key of part.keys) push(key);
    }
    return out;
  }
  for (const literal of literalsOf(value.expr)) push(literal);
  return out;
}

/** A part of a class attribute's value: the classes it holds, or the
 * classes the conditions guard. */
type ClassPart =
  | { kind: "string"; value: string }
  | { kind: "object"; keys: string[] };

/** The parts of a class attribute's value: the strings it holds and the
 * keys of the objects it holds. */
function listPartsOf(literal: string): ClassPart[] {
  const out: ClassPart[] = [];
  // A class list is wrapped in `[...]` (and `{...}` for a bare object): the
  // outer brackets hold the parts rather than being one, so they are
  // unwrapped before the top-level split — otherwise the depth never
  // returns to zero and the whole list reads as a single part.
  const body = literal.trim().replace(/^\[/, "").replace(/\]$/, "");
  const parts = splitTop(body);
  for (const part of parts) {
    const text = part.trim();
    if (text.startsWith('"') || text.startsWith("'")) {
      out.push({ kind: "string", value: text.slice(1, -1) });
      continue;
    }
    if (text.startsWith("{")) {
      out.push({ kind: "object", keys: objectKeysOf(text) });
      continue;
    }
    for (const literal of resultLiteralsOf(text)) {
      out.push({ kind: "string", value: literal });
    }
  }
  return out;
}

function resultLiteralsOf(expression: string): string[] {
  let text = expression.trim();
  while (text.startsWith("(") && text.endsWith(")")) {
    let depth = 0;
    let closesAtEnd = true;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i]!;
      if (ch === '"' || ch === "'" || ch === "`") {
        i = skipQuoted(text, i, text.length) - 1;
        continue;
      }
      if (ch === "(") depth++;
      else if (ch === ")") {
        depth--;
        if (depth === 0 && i !== text.length - 1) {
          closesAtEnd = false;
          break;
        }
      }
    }
    if (!closesAtEnd) break;
    text = text.slice(1, -1).trim();
  }

  if (text.startsWith("{") && text.endsWith("}")) {
    return objectKeysOf(text);
  }
  const ternary = ternaryArms(text);
  if (ternary !== undefined) {
    return [
      ...resultLiteralsOf(ternary[0]),
      ...resultLiteralsOf(ternary[1]),
    ];
  }
  const logical = splitLogical(text);
  if (logical.length > 1) return logical.flatMap(resultLiteralsOf);
  if (topLevelComparison(text)) return [];
  return literalsOf(text);
}

function ternaryArms(expression: string): readonly [string, string] | undefined {
  let depth = 0;
  let question = -1;
  let nested = 0;
  for (let i = 0; i < expression.length; i++) {
    const ch = expression[i]!;
    if (ch === '"' || ch === "'" || ch === "`") {
      i = skipQuoted(expression, i, expression.length) - 1;
      continue;
    }
    if (ch === "(" || ch === "[" || ch === "{") depth++;
    else if (ch === ")" || ch === "]" || ch === "}") depth--;
    else if (depth === 0 && ch === "?" && expression[i + 1] !== ".") {
      if (question === -1) question = i;
      else nested++;
    } else if (depth === 0 && ch === ":" && question !== -1) {
      if (nested === 0) {
        return [
          expression.slice(question + 1, i).trim(),
          expression.slice(i + 1).trim(),
        ];
      }
      nested--;
    }
  }
  return undefined;
}

function splitLogical(expression: string): readonly string[] {
  const out: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < expression.length; i++) {
    const ch = expression[i]!;
    if (ch === '"' || ch === "'" || ch === "`") {
      i = skipQuoted(expression, i, expression.length) - 1;
      continue;
    }
    if (ch === "(" || ch === "[" || ch === "{") depth++;
    else if (ch === ")" || ch === "]" || ch === "}") depth--;
    else if (depth === 0) {
      const pair = expression.slice(i, i + 2);
      if (pair === "&&" || pair === "||" || pair === "??") {
        out.push(expression.slice(start, i).trim());
        i++;
        start = i + 1;
      }
    }
  }
  out.push(expression.slice(start).trim());
  return out;
}

function topLevelComparison(expression: string): boolean {
  let depth = 0;
  for (let i = 0; i < expression.length; i++) {
    const ch = expression[i]!;
    if (ch === '"' || ch === "'" || ch === "`") {
      i = skipQuoted(expression, i, expression.length) - 1;
      continue;
    }
    if (ch === "(" || ch === "[" || ch === "{") depth++;
    else if (ch === ")" || ch === "]" || ch === "}") depth--;
    else if (depth === 0) {
      const triple = expression.slice(i, i + 3);
      const pair = expression.slice(i, i + 2);
      if (
        triple === "===" || triple === "!==" ||
        pair === "==" || pair === "!=" || pair === "<=" || pair === ">=" ||
        ch === "<" || ch === ">"
      ) return true;
    }
  }
  return false;
}

/** The parts of a value, at its top level. */
function splitTop(body: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let start = 0;
  let i = 0;
  while (i < body.length) {
    const ch = body[i]!;
    if (ch === '"' || ch === "'" || ch === "`") {
      i = skipQuoted(body, i, body.length);
      continue;
    }
    if (ch === "{" || ch === "[" || ch === "(") depth++;
    else if (ch === "}" || ch === "]" || ch === ")") depth--;
    else if (ch === "," && depth === 0) {
      const part = body.slice(start, i).trim();
      if (part.length > 0) out.push(part);
      start = i + 1;
    }
    i++;
  }
  const tail = body.slice(start).trim();
  if (tail.length > 0) out.push(tail);
  return out;
}

/** Split an object literal's entries into `[key, valueExpr]` pairs, respecting nesting and quotes. */
function objectEntriesOf(literal: string): Array<{ readonly key: string; readonly valueExpr: string }> {
  const out: Array<{ readonly key: string; readonly valueExpr: string }> = [];
  const trimmed = literal.trim();
  if (!trimmed.startsWith("{") || !trimmed.endsWith("}")) return out;
  const inner = trimmed.slice(1, -1);
  for (const entry of splitTop(inner)) {
    let depth = 0;
    let colon = -1;
    let i = 0;
    while (i < entry.length) {
      const ch = entry[i]!;
      if (ch === '"' || ch === "'" || ch === "`") {
        i = skipQuoted(entry, i, entry.length);
        continue;
      }
      if (ch === "{" || ch === "[" || ch === "(") depth++;
      else if (ch === "}" || ch === "]" || ch === ")") depth--;
      else if (ch === ":" && depth === 0) {
        colon = i;
        break;
      }
      i++;
    }
    if (colon < 0) continue;
    const rawKey = entry.slice(0, colon).trim();
    const quoted = /^"([^"]*)"$|^'([^']*)'$/.exec(rawKey);
    const key = quoted !== null ? (quoted[1] ?? quoted[2] ?? "") : rawKey;
    const valueExpr = entry.slice(colon + 1).trim();
    if (key.length > 0 && valueExpr.length > 0) out.push({ key, valueExpr });
  }
  return out;
}

/** The keys of an object literal, at its top level. */
function objectKeysOf(literal: string): string[] {
  const out: string[] = [];
  for (const entry of splitTop(literal.trim().replace(/^\{/, "").replace(/\}$/, ""))) {
    const colon = entry.indexOf(":");
    const key = (colon < 0 ? entry : entry.slice(0, colon)).trim();
    const name = /^"([^"]*)"$|^'([^']*)'$/.exec(key);
    if (name !== null) {
      const val = name[1] ?? name[2] ?? "";
      if (val.length > 0) out.push(val);
    }
  }
  return out;
}

const PART_CALL_CALLEE = /^(?:[A-Za-z_$][\w$]*\.)*[A-Z][A-Za-z0-9]*$/;
/** The object args of single-argument part/slot calls that mean config, not styles. */
export const DOMAIN_ARG_KEYS: ReadonlySet<string> = new Set([
  "needle",
  "radius",
  "diameter",
  "channel",
  "xChannel",
  "yChannel",
  "stage",
  "action",
  "after",
  "last",
  "axis",
  "position",
  "path",
  "column",
  "direction",
  "focusable",
  "value",
]);

export interface SpreadStyleEntry {
  readonly key: string;
  readonly expr: string;
  readonly tokens: readonly string[];
}

/** Extract style-config entries from a `{...s.Part(style)}` or `{...s.Slot(row, style)}` spread. */
export function spreadStyleEntries(expr: string): SpreadStyleEntry[] {
  const trimmed = expr.trim();
  if (!trimmed.endsWith(")")) return [];
  const openParen = trimmed.indexOf("(");
  if (openParen <= 0) return [];
  const callee = trimmed.slice(0, openParen).trim();
  if (!PART_CALL_CALLEE.test(callee)) return [];
  const argsBody = trimmed.slice(openParen + 1, -1).trim();
  if (argsBody.length === 0) return [];
  const args = splitTop(argsBody);
  if (args.length === 0) return [];
  const styleArg = (args.length >= 2 ? args[1] : args[0])?.trim();
  if (styleArg === undefined || !styleArg.startsWith("{") || !styleArg.endsWith("}")) {
    return [];
  }
  const entries = objectEntriesOf(styleArg);
  if (entries.length === 0) return [];
  if (args.length === 1 && !entries.some((e) => e.key === "base")) {
    if (entries.some((e) => DOMAIN_ARG_KEYS.has(e.key))) return [];
  }
  return entries.map((entry) => ({
    key: entry.key,
    expr: entry.valueExpr,
    tokens: classTokensOf({ kind: "expr", expr: entry.valueExpr, span: { start: 0, end: 0 } }),
  }));
}

/** Extract every class token from a part/slot spread expression. */
export function spreadStyleTokens(expr: string): string[] {
  const out: string[] = [];
  for (const entry of spreadStyleEntries(expr)) {
    out.push(...entry.tokens);
  }
  return out;
}

/** Every class token a node names, in the document's order. */
function tokensOfNode(node: Node, out: string[]): void {
  if (node.kind === "text") {
    // A text expression is content, not a class: `{getChannelValue("hue")}`
    // names a channel, not a utility.
    return;
  }
  if (node.kind === "for") {
    for (const child of node.body) tokensOfNode(child, out);
    return;
  }
  for (const attr of node.attrs) {
    if (attr.name !== "class") continue;
    for (const token of classTokensOf(attr.value)) out.push(token);
  }
  for (const spread of node.spreads) {
    for (const token of spreadStyleTokens(spread.expr)) out.push(token);
  }
  for (const child of node.children) tokensOfNode(child, out);
}

/** Every class token the markup names. */
export function classTokens(ir: ComponentIr): string[] {
  const out: string[] = [];
  for (const node of ir.nodes) tokensOfNode(node, out);
  return out;
}

/** The class attribute of a node, if it has one. */
export function classAttrOf(
  node: Extract<Node, { kind: "element" }>,
): Attr | undefined {
  return node.attrs.find((attr) => attr.name === "class");
}
