import * as markup from "@spinjs/spinnaret/markup";

type RuntimeSyntax = Pick<
  typeof markup,
  "classTokensOf" | "expandVariantGroups" | "parse" | "spreadStyleTokens"
>;

function splitTokens(text: string, runtime: RuntimeSyntax | undefined): string[] {
  const expanded = runtime === undefined ? text : runtime.expandVariantGroups(text);
  return expanded.split(/\s+/).filter((token) => token.length > 0);
}
import type { AttrValue, Node } from "@spinjs/spinnaret/markup";
import { relative } from "node:path";

import {
  classifyStrictToken,
  coreName,
  deriveVocabulary,
  suggestTypeStyle,
} from "@spinjs/diagnostics/strict";
import { parseSource } from "@spinjs/spinnaret";
import { THEME_STYLE_PROPERTIES } from "@spinjs/spinnaret/catalog";
import type { ContentMap } from "./content-map.ts";
import { parseTokens, type ThemeDocument } from "@spinjs/theme";

function parseFile(code: string, filename: string): unknown {
  const ast = parseSource(code, filename).ast;
  const errors = ast["errors"];
  if (Array.isArray(errors) && errors.length > 0) {
    throw new SyntaxError("Unable to parse file");
  }
  const program = ast["program"];
  if (program === undefined) throw new SyntaxError("Unable to parse file");
  return program;
}

/**
 * The build's unknown-class error (`strictClasses`).
 *
 * The sources say which literal classes the author wrote. One pass classifies
 * every worn token against the closed vocabulary.
 */

export interface StrictClassesInput {
  /** Every scanned source, keyed by absolute path. */
  readonly files: ContentMap;
  /** The themes the sheet was generated from. */
  readonly themes: Record<string, ThemeDocument>;
  /** The flag's spelling: error always, error in builds, or silence. */
  readonly strict?: boolean;
  /** Whether the sheet is served or built. */
  readonly envMode: "dev" | "build";
  /** The project root the file paths are read against. */
  readonly root: string;
  /** Where the dev warning goes. Builds throw instead. */
  readonly report: (message: string) => void;
}

/** One class that generates no CSS, and where it was written. */
export interface DeadClass {
  readonly file: string;
  readonly cls: string;
  readonly suggestion: string | undefined;
  /** The declared style a removed type utility means, when there is one. */
  readonly style?: string;
}

/**
 * Fail the build on classes the theme cannot produce, or warn in dev.
 *
 * `strict === false` restores silence. Otherwise a production build (or an
 * explicit `true`) throws with every dead class; the dev server reports the
 */
export interface StrictAnalysis {
  readonly dead: DeadClass[];
  /** Files wearing `style=` attributes, which bypass the typed calls. */
  readonly inlineStyles: readonly string[];
}

/**
 * Fail the build on dead literal classes or inline-style bypasses, or warn in
 * dev. Typed host-zone violations are reported by the recipes compiler.
 */
export async function checkStrictClasses(input: StrictClassesInput): Promise<void> {
  if (input.strict === false) return;
  const { dead, inlineStyles } = await analyzeStrictClasses(input);
  const messages: string[] = [];
  if (dead.length > 0) messages.push(formatStrictClassesError(dead));
  if (inlineStyles.length > 0) messages.push(formatInlineStyleError(inlineStyles));
  if (messages.length === 0) return;
  const combined = messages.join("\n");
  if (input.strict === true || input.envMode === "build") {
    throw new Error(combined);
  }
  input.report(combined);
}

/** Every dead literal class in one pass over the project's sources. */
export async function analyzeStrictClasses(
  input: Omit<StrictClassesInput, "strict" | "envMode" | "report">,
): Promise<StrictAnalysis> {
  const trees = Object.values(input.themes).flatMap((document) => {
    const parsed = parseTokens(document as Parameters<typeof parseTokens>[0]);
    return parsed.ok ? [parsed.tree] : [];
  });
  const oracle = deriveVocabulary({ trees, generated: new Set() });
  const prefixes = oracle.prefixes;
  const values = oracle.values;
  const vocabulary = new Set<string>([...oracle.utilities, ...oracle.variants]);
  const seenDead = new Map<string, { cls: string; tag?: string; files: Set<string> }>();
  const seenInlineStyles = new Set<string>();
  for (const [path, text] of input.files) {
    const file = relative(input.root, path).replace(/\\/g, "/");
    if (file.startsWith("..")) continue;
    if (hasInlineStyleAttribute(path, text)) seenInlineStyles.add(file);
    for (const { cls, tag } of taggedCandidatesInFile(path, text, markup)) {
      const { dead } = classifyStrictToken({ cls, prefixes, vocabulary });
      if (dead) {
        const key = `${cls}\u0000${tag ?? ""}`;
        const entry = seenDead.get(key) ?? { cls, tag, files: new Set<string>() };
        entry.files.add(file);
        seenDead.set(key, entry);
      }
    }
  }
  const dead: DeadClass[] = [];
  const deadEntries = [...seenDead.values()].sort((a, b) =>
    a.cls < b.cls ? -1 : a.cls > b.cls ? 1 : (a.tag ?? "") < (b.tag ?? "") ? -1 : 1,
  );
  for (const entry of deadEntries) {
    const style = suggestTypeStyle(coreName(entry.cls, prefixes), values, entry.tag);
    const suggestion =
      style === undefined ? suggestFor(entry.cls, prefixes, vocabulary) : undefined;
    for (const file of [...entry.files].sort()) {
      dead.push(
        style === undefined
          ? { file, cls: entry.cls, suggestion }
          : { file, cls: entry.cls, suggestion, style },
      );
    }
  }
  return { dead, inlineStyles: [...seenInlineStyles].sort() };
}

/**
 * Whether the file writes a bypassing `style=` attribute: a string
 * attribute always bypasses; an object attribute bypasses only where it
 * spends a literal value on a theme property (the linter's rule). Dynamic
 * values (measured geometry, computed strings) stay silent here.
 */
const SOURCE_CODE = /\.(?:tsx?|jsx?|mjs|cjs)$/i;
const TEMPLATE_MARKUP = /\.(?:html?|spin|vue|svelte|astro|md|mdx|svg)$/i;

type AstRecord = Record<string, unknown>;

function asAstRecord(value: unknown): AstRecord | undefined {
  return typeof value === "object" && value !== null ? (value as AstRecord) : undefined;
}

function walkAst(value: unknown, visit: (node: AstRecord) => void): void {
  if (Array.isArray(value)) {
    for (const item of value) walkAst(item, visit);
    return;
  }
  const node = asAstRecord(value);
  if (node === undefined) return;
  if (typeof node["type"] === "string") visit(node);
  for (const [key, child] of Object.entries(node)) {
    if (key === "parent" || key === "loc" || key === "range") continue;
    walkAst(child, visit);
  }
}

function kebabProperty(name: string): string {
  return name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
}

function objectPropertyName(node: AstRecord): string | undefined {
  const key = asAstRecord(node["key"]);
  if (key === undefined) return undefined;
  if (node["computed"] === true) {
    return key["type"] === "Literal" && typeof key["value"] === "string" ? key["value"] : undefined;
  }
  if (key["type"] === "Identifier" && typeof key["name"] === "string") {
    return key["name"];
  }
  if (key["type"] === "Literal" && typeof key["value"] === "string") {
    return key["value"];
  }
  return undefined;
}

function objectSpendsThemeLiteral(object: AstRecord): boolean {
  if (object["type"] !== "ObjectExpression") return false;
  const properties = Array.isArray(object["properties"]) ? object["properties"] : [];
  for (const property of properties) {
    const prop = asAstRecord(property);
    if (prop === undefined || prop["type"] !== "Property") continue;
    const name = objectPropertyName(prop);
    if (name === undefined || !THEME_STYLE_PROPERTIES.has(kebabProperty(name))) continue;
    const value = asAstRecord(prop["value"]);
    if (
      value !== undefined &&
      value["type"] === "Literal" &&
      (typeof value["value"] === "string" || typeof value["value"] === "number")
    ) {
      return true;
    }
  }
  return false;
}

function unwrapExpression(node: unknown): AstRecord | undefined {
  let current = asAstRecord(node);
  while (
    current !== undefined &&
    (current["type"] === "TSAsExpression" ||
      current["type"] === "TSSatisfiesExpression" ||
      current["type"] === "TSNonNullExpression" ||
      current["type"] === "ParenthesizedExpression")
  ) {
    current = asAstRecord(current["expression"]);
  }
  return current;
}

function expressionSpendsThemeProperty(expr: string): boolean {
  const trimmed = expr.trim();
  if (!trimmed.startsWith("{")) return false;
  try {
    const ast = parseFile(`const __spinStyle = (${trimmed});`, "__spinStyle.ts");
    const program = asAstRecord(ast);
    const body = Array.isArray(program?.["body"]) ? (program["body"] as unknown[]) : [];
    const declaration = asAstRecord(body[0]);
    const declarations = Array.isArray(declaration?.["declarations"])
      ? (declaration["declarations"] as unknown[])
      : [];
    const declarator = asAstRecord(declarations[0]);
    const object = unwrapExpression(declarator?.["init"]);
    return object !== undefined && objectSpendsThemeLiteral(object);
  } catch {
    return false;
  }
}

function jsxAttributeName(value: unknown): string | undefined {
  const name = asAstRecord(value);
  if (name === undefined) return undefined;
  if (name["type"] === "JSXIdentifier" && typeof name["name"] === "string") {
    return name["name"];
  }
  return undefined;
}

function sourceHasInlineStyle(text: string, path: string): boolean {
  let ast;
  try {
    ast = parseFile(text, path);
  } catch {
    return false;
  }
  let found = false;
  walkAst(ast, (node) => {
    if (found || node["type"] !== "JSXAttribute") return;
    if (jsxAttributeName(node["name"]) !== "style") return;
    const value = asAstRecord(node["value"]);
    if (value === undefined) return;
    if (value["type"] === "Literal" && typeof value["value"] === "string") {
      found = true;
      return;
    }
    if (value["type"] === "JSXExpressionContainer") {
      const expr = unwrapExpression(value["expression"]);
      if (expr !== undefined && objectSpendsThemeLiteral(expr)) found = true;
    }
  });
  return found;
}

function templateHasInlineStyle(text: string, path: string): boolean {
  const lower = path.toLowerCase();
  const blank = (match: string): string => match.replace(/[^\n]/g, " ");
  let prepared = text;
  if (lower.endsWith(".astro")) {
    prepared = prepared.replace(/^---[\s\S]*?---/, blank);
  }
  prepared = prepared
    .replace(/<!doctype[^>]*>/gi, blank)
    .replace(/<!--[\s\S]*?-->/g, blank)
    .replace(/<script(\s[^>]*)?>[\s\S]*?<\/script>/g, blank)
    .replace(/<style(\s[^>]*)?>[\s\S]*?<\/style>/g, blank)
    .replace(/<scope>[\s\S]*?<\/scope>/g, blank);
  if (!lower.endsWith(".spin")) {
    prepared = prepared.replace(/<\/?template(\s[^>]*)?>/g, blank);
  }
  if (lower.endsWith(".svelte")) {
    prepared = prepared.replace(/\{[#/:@][a-zA-Z][^}]*\}/g, blank);
  }
  let ir;
  try {
    ir = markup.parse(prepared);
  } catch {
    return false;
  }
  let found = false;
  const visit = (nodes: readonly Node[]): void => {
    for (const node of nodes) {
      if (found) return;
      if (node.kind === "for") {
        visit(node.body);
        continue;
      }
      if (node.kind !== "element") continue;
      for (const attr of node.attrs) {
        const name = attr.name.toLowerCase();
        if (name === "style") {
          if (attr.value.kind === "static") {
            found = true;
            return;
          }
          if (attr.value.kind === "expr" && expressionSpendsThemeProperty(attr.value.expr)) {
            found = true;
            return;
          }
        }
        if (name === ":style" || name === "v-bind:style") {
          const expression =
            attr.value.kind === "expr"
              ? attr.value.expr.trim().startsWith("{")
                ? attr.value.expr
                : `{${attr.value.expr}}`
              : attr.value.value;
          if (expressionSpendsThemeProperty(expression)) {
            found = true;
            return;
          }
        }
      }
      visit(node.children);
    }
  };
  visit(ir.nodes);
  return found;
}

function hasInlineStyleAttribute(path: string, text: string): boolean {
  if (SOURCE_CODE.test(path)) return sourceHasInlineStyle(text, path);
  if (TEMPLATE_MARKUP.test(path)) return templateHasInlineStyle(text, path);
  return false;
}

/** The error an inline style fails the build with. */
export function formatInlineStyleError(files: readonly string[]): string {
  const shown = files.slice(0, 20);
  const lines = shown.map(
    (file) =>
      `[spin] \`style=\` in ${file} bypasses the theme — spend the values through ui() or a primitive instead.`,
  );
  if (files.length > shown.length) {
    lines.push(`…and ${files.length - shown.length} more.`);
  }
  return lines.join("\n");
}

/** Every class the sources name that nothing produces. */
export async function deadClasses(
  input: Omit<StrictClassesInput, "strict" | "envMode" | "report">,
): Promise<DeadClass[]> {
  return (await analyzeStrictClasses(input)).dead;
}

/** What to write instead, by edit distance over what the theme produces. */
export function suggestFor(
  cls: string,
  prefixes: ReadonlySet<string>,
  vocabulary: ReadonlySet<string>,
): string | undefined {
  const chain: string[] = [];
  const rest = cls.split(":");
  while (rest.length > 1 && prefixes.has(`${rest[0]}:`)) {
    chain.push(rest.shift() as string);
  }
  const core = rest.join(":");
  const near = nearestSuggestion(core, vocabulary);
  if (near === undefined) return undefined;
  return chain.length === 0 ? near : [...chain, near].join(":");
}

/** The closest producible class, or nothing close enough to offer. */
export function nearestSuggestion(
  cls: string,
  vocabulary: ReadonlySet<string>,
): string | undefined {
  let best: string | undefined;
  let bestDistance = 4;
  for (const candidate of [...vocabulary].sort()) {
    if (Math.abs(candidate.length - cls.length) > 3) continue;
    const distance = editDistance(cls, candidate);
    if (distance < bestDistance) {
      best = candidate;
      bestDistance = distance;
    }
  }
  return best;
}

/** Two names apart, by insertions, deletions, and swaps. */
function editDistance(a: string, b: string): number {
  const previous = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let diagonal = previous[0] as number;
    previous[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const above = previous[j] as number;
      previous[j] = Math.min(
        (previous[j - 1] as number) + 1,
        above + 1,
        diagonal + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
      diagonal = above;
    }
  }
  return previous[b.length] as number;
}

/** The error a dead class fails the build with. */
export function formatStrictClassesError(dead: readonly DeadClass[]): string {
  const shown = dead.slice(0, 20);
  const lines = shown.map((entry) =>
    looksComposed(entry.cls)
      ? `[spin] \`${entry.cls}\` in ${entry.file} looks composed — the scanner only sees static literals. Branch state into whole static class strings instead of interpolating inside class="…".`
      : entry.style !== undefined
        ? `[spin] \`${entry.cls}\` in ${entry.file} generates no CSS — it is not in the spin vocabulary. Did you mean the \`${entry.style}\` style? Spend \`textStyle: "${entry.style}"\` instead.`
        : entry.suggestion === undefined
          ? `[spin] \`${entry.cls}\` in ${entry.file} generates no CSS — it is not in the spin vocabulary. Drop it.`
          : `[spin] \`${entry.cls}\` in ${entry.file} generates no CSS — it is not in the spin vocabulary. Did you mean \`${entry.suggestion}\`?`,
  );
  if (dead.length > shown.length) {
    lines.push(`…and ${dead.length - shown.length} more.`);
  }
  return lines.join("\n");
}

/**
 * Template and expression syntax never names a utility: the class was
 * composed at runtime and the extractor kept a fragment. Variant colons
 * are excluded — a mistyped `md:` deserves a suggestion, not a lecture.
 */
function looksComposed(cls: string): boolean {
  return /[$`{}()?"'+]/.test(cls);
}

/** Every class a file means, in the file's own order. */
export function candidatesInFile(path: string, text: string, runtime?: RuntimeSyntax): string[] {
  return taggedCandidatesInFile(path, text, runtime).map((entry) => entry.cls);
}

/**
 * File text with every `ui(...)` span blanked, length-preserving.
 *
 * Typed-call arguments are values, never classes: without this the text
 * scan reads `"1/2"` and `"full"` out of `ui({ left: "1/2" })` as worn
 * classes. Strings (and templates, holes and all) scan opaque, so a paren
 * inside a value cannot unbalance the call.
 */
const CALL_HEADS = [
  "ui",
  "cx",
  "icon",
  "button",
  "badge",
  "alert",
  "field",
  "swatch",
  "panel",
  "join",
  "Stack",
  "Row",
  "Box",
  "Grid",
];

function blankUiSpans(text: string): string {
  const out: string[] = [];
  let i = 0;
  const isIdent = (ch: string): boolean => /[A-Za-z0-9_$]/.test(ch);
  const nextHead = (from: number): { at: number; head: string } | null => {
    let best: { at: number; head: string } | null = null;
    for (const head of CALL_HEADS) {
      const at = text.indexOf(head, from);
      if (at !== -1 && (best === null || at < best.at)) best = { at, head };
    }
    return best;
  };
  while (i < text.length) {
    const found = nextHead(i);
    if (found === null) break;
    const { at, head } = found;
    let j = at + head.length;
    while (j < text.length && /\s/.test(text[j]!)) j++;
    const boundary = (at === 0 || !isIdent(text[at - 1]!)) && text[j] === "(";
    if (!boundary) {
      out.push(text.slice(i, at + head.length));
      i = at + head.length;
      continue;
    }
    out.push(text.slice(i, at));
    let depth = 0;
    let k = j;
    let quote: string | null = null;
    let escaped = false;
    while (k < text.length) {
      const ch = text[k]!;
      if (quote !== null) {
        if (escaped) escaped = false;
        else if (ch === "\\") escaped = true;
        else if (ch === quote) quote = null;
      } else if (ch === '"' || ch === "'" || ch === "`") {
        quote = ch;
      } else if (ch === "(") {
        depth++;
      } else if (ch === ")") {
        depth--;
        if (depth === 0) {
          k++;
          break;
        }
      }
      k++;
    }
    out.push(" ".repeat(k - at));
    i = k;
  }
  out.push(text.slice(i));
  return out.join("");
}

function taggedCandidatesInFile(
  path: string,
  text: string,
  runtime?: RuntimeSyntax,
): Array<{ cls: string; tag?: string }> {
  if ((path.endsWith(".spin") || path.endsWith(".html")) && runtime !== undefined) {
    try {
      const stripped = blankUiSpans(text)
        .replace(/<style(\s[^>]*)?>[\s\S]*?<\/style>/g, "")
        .replace(/<!--[\s\S]*?-->/g, "")
        .replace(/<script(\s[^>]*)?>[\s\S]*?<\/script>\s*/g, "");
      const ir = runtime.parse(stripped);
      const out: Array<{ cls: string; tag?: string }> = [];
      const walk = (nodes: readonly Node[]): void => {
        for (const node of nodes) {
          if (node.kind === "for") {
            walk(node.body);
            continue;
          }
          if (node.kind !== "element") continue;
          for (const attr of node.attrs) {
            if (
              attr.name !== "class" &&
              attr.name !== "className" &&
              attr.name !== "classList" &&
              attr.name !== "variant"
            ) {
              continue;
            }
            for (const cls of runtime.classTokensOf(attr.value)) out.push({ cls, tag: node.tag });
          }
          for (const spread of node.spreads) {
            for (const cls of runtime.spreadStyleTokens(spread.expr)) {
              out.push({ cls, tag: node.tag });
            }
          }
          walk(node.children);
        }
      };
      walk(ir.nodes);
      return out;
    } catch {
      // Not a component: fall through to the text scan below.
    }
  }
  if (SOURCE_CODE.test(path)) {
    const parsed = sourceCandidatesInFile(path, text, runtime);
    if (parsed !== undefined) return parsed;
  }
  return textCandidates(text, runtime);
}

function textCandidates(
  text: string,
  runtime?: RuntimeSyntax,
): Array<{ cls: string; tag?: string }> {
  const out: Array<{ cls: string; tag?: string }> = [];
  const code = blankUiSpans(text);
  const prose = code.replace(/`[^`\n]*<[^`\n]*`/g, (m) => " ".repeat(m.length));
  const tagBefore = (idx: number): string | undefined => {
    const open = prose.lastIndexOf("<", idx);
    if (open === -1) return undefined;
    const m = /^<([A-Za-z][A-Za-z0-9-]*)/.exec(prose.slice(open));
    return m?.[1];
  };
  for (const match of prose.matchAll(CLASS_ATTRIBUTE)) {
    const idx = match.index ?? 0;
    const before = idx === 0 ? "" : (prose[idx - 1] ?? "");
    if (before === '"' || before === "'" || before === "`") continue;
    const tag = tagBefore(idx);
    const quoted = match[1] ?? match[2];
    const list = quoted !== undefined ? staticText(quoted) : staticText(match[3] ?? "");
    for (const cls of splitTokens(list, runtime)) out.push({ cls, tag });
  }
  for (const match of code.matchAll(/(?:class|className)\s*=\s*\{\s*\[([\s\S]*?)\]\s*\}/g)) {
    const tag = tagBefore(match.index ?? 0);
    const expr = `[${match[1] ?? ""}]`;
    const tokens =
      runtime === undefined
        ? Array.from(expr.matchAll(/"([^"]*)"|'([^']*)'/g)).flatMap((literal) =>
            splitTokens(literal[1] ?? literal[2] ?? "", runtime),
          )
        : runtime.classTokensOf({
            kind: "expr",
            expr,
            span: { start: 0, end: 0 },
          } satisfies AttrValue);
    for (const cls of tokens) out.push({ cls, tag });
  }
  // `variant=` is a class site on bare lowercase tags (spin elements wear
  // their variant as a class). A member expression (`<form.Root>`) is always
  // a framework component, so its `variant` prop is not one.
  for (const match of text.matchAll(/<([a-z][a-z0-9-]*)(?![\w.])[^>]*\svariant\s*=\s*"([^"]*)"/g)) {
    const tag = match[1];
    for (const cls of splitTokens(match[2] ?? "", runtime)) out.push({ cls, tag });
  }
  return out;
}

function jsxTagName(value: unknown): string | undefined {
  const name = asAstRecord(value);
  if (name === undefined) return undefined;
  if (name["type"] === "JSXIdentifier" && typeof name["name"] === "string") {
    return name["name"];
  }
  if (name["type"] === "JSXMemberExpression") {
    return jsxTagName(name["object"]);
  }
  return undefined;
}

function sourceCandidatesInFile(
  path: string,
  text: string,
  runtime?: RuntimeSyntax,
): Array<{ cls: string; tag?: string }> | undefined {
  let ast;
  try {
    ast = parseFile(text, path);
  } catch {
    return undefined;
  }
  const out: Array<{ cls: string; tag?: string }> = [];
  const handledTemplates = new WeakSet<object>();
  const attributeRanges: Array<{ start: number; end: number }> = [];
  const addText = (tag: string | undefined, raw: string): void => {
    for (const cls of splitTokens(staticText(raw), runtime)) out.push({ cls, tag });
  };
  const addTokens = (tag: string | undefined, tokens: readonly string[]): void => {
    for (const cls of tokens) out.push({ cls, tag });
  };
  walkAst(ast, (node) => {
    if (node["type"] !== "JSXOpeningElement") return;
    const tagNode = asAstRecord(node["name"]);
    const tag = jsxTagName(tagNode);
    const bareLower =
      tagNode?.["type"] === "JSXIdentifier" &&
      typeof tagNode["name"] === "string" &&
      /^[a-z][a-z0-9-]*$/.test(tagNode["name"]);
    const attributes = Array.isArray(node["attributes"]) ? node["attributes"] : [];
    for (const rawAttribute of attributes) {
      const attribute = asAstRecord(rawAttribute);
      if (attribute === undefined || attribute["type"] !== "JSXAttribute") continue;
      const attributeStart = attribute["start"];
      const attributeEnd = attribute["end"];
      if (typeof attributeStart === "number" && typeof attributeEnd === "number") {
        attributeRanges.push({ start: attributeStart, end: attributeEnd });
      }
      const name = jsxAttributeName(attribute["name"]);
      if (name !== "class" && name !== "className" && !(name === "variant" && bareLower)) {
        continue;
      }
      const value = asAstRecord(attribute["value"]);
      if (value === undefined) continue;
      if (value["type"] === "Literal" && typeof value["value"] === "string") {
        addText(tag, value["value"]);
        continue;
      }
      if (value["type"] !== "JSXExpressionContainer") continue;
      const expression = unwrapExpression(value["expression"]);
      if (expression === undefined) continue;
      if (expression["type"] === "Literal" && typeof expression["value"] === "string") {
        addText(tag, expression["value"]);
        continue;
      }
      if (expression["type"] === "TemplateLiteral") {
        const start = expression["start"];
        const end = expression["end"];
        if (typeof start === "number" && typeof end === "number") {
          const raw = text.slice(start, end);
          addText(tag, raw.startsWith("`") && raw.endsWith("`") ? raw.slice(1, -1) : raw);
        }
        handledTemplates.add(expression);
        continue;
      }
      if (expression["type"] === "ArrayExpression") {
        const start = expression["start"];
        const end = expression["end"];
        if (typeof start !== "number" || typeof end !== "number") continue;
        const expr = text.slice(start, end);
        const tokens =
          runtime === undefined
            ? Array.from(expr.matchAll(/"([^"]*)"|'([^']*)'/g)).flatMap((literal) =>
                splitTokens(literal[1] ?? literal[2] ?? "", runtime),
              )
            : runtime.classTokensOf({
                kind: "expr",
                expr,
                span: { start: 0, end: 0 },
              } satisfies AttrValue);
        addTokens(tag, tokens);
      }
    }
  });
  walkAst(ast, (node) => {
    if (node["type"] !== "TemplateLiteral" || handledTemplates.has(node)) return;
    const start = node["start"];
    const end = node["end"];
    if (typeof start !== "number" || typeof end !== "number") return;
    const raw = text.slice(start, end);
    if (!raw.includes("<") || !raw.includes("\n")) return;
    if (attributeRanges.some((range) => start >= range.start && end <= range.end)) {
      return;
    }
    for (const candidate of textCandidates(raw, runtime)) out.push(candidate);
  });
  return out;
}

/** The classes a file's markup declares (see `candidatesInFile`). */
const CLASS_ATTRIBUTE = /(?:class|className)\s*=\s*\{?\s*(?:"([^"]*)"|'([^']*)'|`([^`]*)`)/g;

/** A template literal apart from its expressions. */
function staticText(text: string): string {
  // Depth-aware holes, kept silent: `${…}` nests (a ternary choosing
  // between two templates), and a flat split would leak identifiers
  // like `props.running` out as phantom classes. String literals
  // inside a hole are NOT extracted — a comparand (`x === "disabled"`)
  // is indistinguishable from a worn arm (`c ? "p-4" : "p-2"`) without
  // parsing the expression, and guessing punishes honest code. Holes
  // are code; computed names stay silent by the documented boundary.
  let out = "";
  let i = 0;
  while (i < text.length) {
    const hole = text.indexOf("${", i);
    if (hole === -1) {
      out += text.slice(i);
      break;
    }
    out += text.slice(i, hole);
    let depth = 1;
    let j = hole + 2;
    while (j < text.length && depth > 0) {
      if (text[j] === "{") depth++;
      else if (text[j] === "}") depth--;
      j++;
    }
    out += " ";
    i = j;
  }
  return out;
}
