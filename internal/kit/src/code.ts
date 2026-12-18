/**
 * Example markup and code, formatted and tokenized for the code view.
 */

import { createSignal } from "solid-js";
import { formatExampleHtml, matchBrace } from "@spinjs/spin";
import { MACHINES } from "@spinjs/spin/machines";
export { formatExampleHtml };

export type CodeTokenType =
  | "tag"
  | "tag-name"
  | "attr"
  | "string"
  | "comment"
  | "punct"
  | "text"
  | "keyword"
  | "code-string"
  | "number"
  | "boolean"
  | "function"
  | "type"
  | "expr"
  | "property"
  | "operator"
  | "plain";

export interface CodeToken {
  readonly type: CodeTokenType;
  readonly value: string;
  readonly start?: number;
  readonly end?: number;
}

export interface AnnotatedToken extends CodeToken {
  readonly title?: string;
}

const TOKEN_PATH = /tokens(?:\.[A-Za-z_][A-Za-z0-9_-]*|\[\s*\d+\s*\]|\[\s*["'][^"']+["']\s*\])+/g;

/**
 * Title `tokens.<path>` occurrences with their resolved values, splitting
 * host tokens. `accessors` maps a generated spelling (`color.on_primary`)
 * onto its DTCG path (`color.on-primary`) before the value is read.
 */
export function annotateTokenPaths(
  tokens: readonly CodeToken[],
  values: Readonly<Record<string, unknown>>,
  accessors?: ReadonlyMap<string, string>,
): readonly AnnotatedToken[] {
  const text = tokens.map((t) => t.value).join("");
  const spans: { start: number; end: number; type: CodeTokenType }[] = [];
  let cursor = 0;
  for (const token of tokens) {
    spans.push({ start: cursor, end: cursor + token.value.length, type: token.type });
    cursor += token.value.length;
  }
  const typeAt = (pos: number): CodeTokenType =>
    spans.find((s) => pos >= s.start && pos < s.end)?.type ?? "plain";
  const out: AnnotatedToken[] = [];
  let at = 0;
  for (const match of text.matchAll(TOKEN_PATH)) {
    const start = match.index;
    const hostType = typeAt(start);
    if (hostType === "string" || hostType === "code-string" || hostType === "comment") continue;
    const spelled = match[0]
      .slice("tokens.".length)
      .replace(/\[\s*(\d+)\s*\]/g, ".$1")
      .replace(/\[\s*["']([^"']+)["']\s*\]/g, ".$1");
    const path = accessors?.get(spelled) ?? spelled;
    const value = values[path];
    if (value === undefined) continue;
    if (start > at) {
      // Preserve original token boundaries in the untouched run.
      let runAt = at;
      for (const span of spans) {
        if (span.end <= at || span.start >= start) continue;
        const from = Math.max(span.start, at);
        const to = Math.min(span.end, start);
        if (to > from) out.push({ type: span.type, value: text.slice(from, to) });
        runAt = Math.max(runAt, to);
      }
      void runAt;
    }
    out.push({ type: "property", value: match[0], title: `${path} = ${String(value)}` });
    at = start + match[0].length;
  }
  if (at === 0) return [...tokens];
  if (at < text.length) {
    for (const span of spans) {
      if (span.end <= at) continue;
      const from = Math.max(span.start, at);
      if (span.end > from) out.push({ type: span.type, value: text.slice(from, span.end) });
    }
  }
  return out;
}

const CALL_NAME = /[A-Za-z_][A-Za-z0-9_]*(?=\s*\()/g;

/** Hover titles for primitive calls, keyed by call name, from catalog variants. */
export function callSummaries(
  entries: readonly { readonly id: string; readonly kind: string; readonly variants?: readonly string[] }[],
): ReadonlyMap<string, string> {
  const out = new Map<string, string>();
  for (const entry of entries) {
    if (entry.kind !== "primitive" || entry.variants === undefined || entry.variants.length === 0) continue;
    const axes = new Map<string, string[]>();
    for (const variant of entry.variants) {
      const cut = variant.indexOf(":");
      const axis = (cut === -1 ? variant : variant.slice(0, cut)).trim();
      const value = (cut === -1 ? "" : variant.slice(cut + 1)).trim();
      const list = axes.get(axis) ?? [];
      if (value !== "") list.push(value);
      axes.set(axis, list);
    }
    const summary = `${entry.id} — ${[...axes.entries()]
      .map(([axis, values]) => (values.length > 0 ? `${axis}: ${values.join(" · ")}` : axis))
      .join(" · ")}`;
    out.set(entry.id, summary);
    if (entry.id === "switch") out.set("switchInput", summary);
  }
  return out;
}

/** Title primitive call names with their variant summaries, splitting host tokens. */
export function annotateCalls(
  tokens: readonly AnnotatedToken[],
  summaries: ReadonlyMap<string, string>,
): readonly AnnotatedToken[] {
  if (summaries.size === 0) return tokens;
  const out: AnnotatedToken[] = [];
  for (let i = 0; i < tokens.length; i += 1) {
    const token = tokens[i]!;
    if (token.type === "string" || token.type === "code-string" || token.type === "comment") {
      out.push(token);
      continue;
    }
    const whole = summaries.get(token.value.trim());
    if (whole !== undefined && token.title === undefined) {
      let next = i + 1;
      while (next < tokens.length && tokens[next]!.value.trim() === "") next += 1;
      if (next < tokens.length && tokens[next]!.value.startsWith("(")) {
        out.push({ ...token, title: whole });
        continue;
      }
    }
    let at = 0;
    let split = false;
    for (const match of token.value.matchAll(CALL_NAME)) {
      const summary = summaries.get(match[0]);
      if (summary === undefined) continue;
      const start = match.index;
      if (start > at) out.push({ type: token.type, value: token.value.slice(at, start) });
      out.push({ type: token.type, value: match[0], title: token.title ?? summary });
      at = start + match[0].length;
      split = true;
    }
    if (!split) {
      out.push(token);
    } else if (at < token.value.length) {
      out.push({ type: token.type, value: token.value.slice(at) });
    }
  }
  return out;
}

/** cyrb53 over the displayed text; keys the hover map without node:crypto. */
export function hashString(source: string): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < source.length; i += 1) {
    const ch = source.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return `${(h2 >>> 0).toString(16).padStart(8, "0")}${(h1 >>> 0).toString(16).padStart(8, "0")}`;
}

export interface HoverRange {
  readonly start: number;
  readonly end: number;
  readonly text: string;
}

interface HoverMapData {
  readonly texts: readonly string[];
  readonly byHash: Readonly<Record<string, readonly (readonly [number, number, number])[]>>;
}

let hoverCache: HoverMapData | null = null;
let hoverLoading = false;
const [hoverVersion, setHoverVersion] = createSignal(0);

/** Compiler hover ranges for a displayed snippet, keyed by its exact text. The map (hundreds of KiB) loads lazily on first code view so it stays out of the main bundle. */
export function hoverRangesFor(displayed: string): readonly HoverRange[] {
  hoverVersion();
  if (hoverCache === null) {
    if (!hoverLoading) {
      hoverLoading = true;
      void import("./hover-map.json").then((mod) => {
        hoverCache = (mod as unknown as { default: HoverMapData }).default;
        setHoverVersion((v) => v + 1);
      });
    }
    return [];
  }
  const ranges = hoverCache.byHash[hashString(displayed)];
  if (ranges === undefined) return [];
  return ranges.map(([start, end, textId]) => ({ start, end, text: hoverCache!.texts[textId] ?? "" }));
}

/** Title token spans covered by compiler hover ranges, splitting host tokens. */
export function annotateHovers(
  tokens: readonly AnnotatedToken[],
  ranges: readonly HoverRange[],
): readonly AnnotatedToken[] {
  if (ranges.length === 0) return tokens;
  const sorted = [...ranges].sort((a, b) => a.start - b.start);
  const out: AnnotatedToken[] = [];
  let at = 0;
  for (const token of tokens) {
    const start = at;
    const end = at + token.value.length;
    at = end;
    if (
      token.title !== undefined ||
      token.type === "string" ||
      token.type === "code-string" ||
      token.type === "comment"
    ) {
      out.push(token);
      continue;
    }
    const inside = sorted.filter((r) => r.start >= start && r.end <= end);
    if (inside.length === 0) {
      out.push(token);
      continue;
    }
    const points = new Set<number>([start, end]);
    for (const range of inside) {
      points.add(range.start);
      points.add(range.end);
    }
    const cuts = [...points].sort((a, b) => a - b);
    for (let i = 0; i + 1 < cuts.length; i += 1) {
      const from = cuts[i]!;
      const to = cuts[i + 1]!;
      const hit = inside.find((r) => r.start <= from && r.end >= to);
      const piece: AnnotatedToken =
        hit !== undefined
          ? { type: token.type, value: token.value.slice(from - start, to - start), title: hit.text }
          : from === start && to === end
            ? token
            : { type: token.type, value: token.value.slice(from - start, to - start) };
      out.push(piece);
    }
  }
  return out;
}

const WHITESPACE = /\s/;
const NAME_STOP = /[\s=/>]/;

const TS_KEYWORDS = new Set([
  "import",
  "export",
  "from",
  "default",
  "const",
  "let",
  "var",
  "function",
  "return",
  "require",
  "module",
  "type",
  "interface",
  "extends",
  "new",
  "await",
  "async",
  "as",
  "with",
  "if",
  "else",
  "for",
  "while",
]);

const machineSubpaths = new Map<string, string>();
for (const { id, exportName } of MACHINES) {
  machineSubpaths.set(id, id);
  machineSubpaths.set(
    exportName.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`),
    id,
  );
}

/** Append one token, unless it is empty. */
function pushToken(out: CodeToken[], type: CodeTokenType, value: string): void {
  if (value !== "") out.push({ type, value });
}

/** Just past the run of characters matching `test`, from `start`. */
function scanWhile(source: string, start: number, test: RegExp): number {
  let j = start;
  while (j < source.length && test.test(source[j]!)) j += 1;
  return j;
}

/** Just past the quoted string beginning at `start` (escapes honoured). */
function quotedEnd(source: string, start: number): number {
  const quote = source[start]!;
  let j = start + 1;
  while (j < source.length && source[j] !== quote) {
    if (source[j] === "\\") j += 1;
    j += 1;
  }
  return j < source.length ? j + 1 : j;
}

/** The end of the `//` comment beginning at `start`. */
function lineCommentEnd(source: string, start: number): number {
  let j = start + 2;
  while (j < source.length && source[j] !== "\n") j += 1;
  return j;
}

/** Just past the block comment beginning at `start`. */
function blockCommentEnd(source: string, start: number): number {
  const end = source.indexOf("*/", start + 2);
  return end === -1 ? source.length : end + 2;
}

export function rewriteExampleImports(source: string, brandPrefix?: string): string {
  const rewritten = source.replace(
    /from\s+(["'])\.\.\/([a-z0-9-]+)\.(?:presentation|controller-def|machine)\.[tj]s\1/g,
    (statement, quote: string, stem: string) => {
      const id = machineSubpaths.get(stem);
      return id === undefined ? statement : `from ${quote}@spinjs/spin/${id}${quote}`;
    },
  );
  let out = rewritten.replace(
    /from\s+(["'])@spinjs\/spinnaret\/runtime\1/g,
    (_statement, quote: string) => `from ${quote}@spinjs/spin${quote}`,
  );
  if (brandPrefix !== undefined) {
    out = out.replace(
      /import\s*\{([^}]+)\}\s*from\s*(["'])@spinjs\/spin\2(;?)/g,
      (statement, bindings: string, quote: string, semi: string) => {
        const names = bindings.split(",").map((name) => name.trim()).filter(Boolean);
        if (!names.includes("icon")) return statement;
        const icons = `import { icon } from ${quote}${brandPrefix}/icons${quote}${semi}`;
        const rest = names.filter((name) => name !== "icon");
        return rest.length === 0 ? icons
          : `${icons}\nimport { ${rest.join(", ")} } from ${quote}@spinjs/spin${quote}${semi}`;
      },
    );
    out = out.replace(
      /from\s+(["'])@spinjs\/spin\/primitives\1/g,
      (_statement, quote: string) => `from ${quote}${brandPrefix}/primitives${quote}`,
    );
    out = out.replace(
      /from\s+(["'])@spinjs\/theme\/tokens\1/g,
      (_statement, quote: string) => `from ${quote}${brandPrefix}/tokens${quote}`,
    );
    out = out.replace(
      /from\s+(["'])[a-z0-9-]+-ui\//g,
      (_statement, quote: string) => `from ${quote}${brandPrefix}/`,
    );
  }
  return consolidateImports(out);
}

function consolidateImports(source: string): string {
  const lines = source.split("\n");
  const bySpec = new Map<string, { index: number; names: string[]; semi: boolean; quote: string }>();
  const drop = new Set<number>();
  lines.forEach((line, index) => {
    const m = /^(\s*)import\s*\{([^}]*)\}\s*from\s*(["'])([^"']+)\3(;?)\s*$/.exec(line);
    if (m === null) return;
    const spec = m[4]!;
    const names = m[2]!.split(",").map((n) => n.trim()).filter((n) => n !== "");
    const prior = bySpec.get(spec);
    if (prior === undefined) {
      bySpec.set(spec, { index, names: [...names], semi: m[5] === ";", quote: m[3]! });
    } else {
      for (const n of names) if (!prior.names.includes(n)) prior.names.push(n);
      drop.add(index);
    }
  });
  if (drop.size === 0) return source;
  return lines
    .map((line, index) => {
      if (drop.has(index)) return null;
      for (const [spec, group] of bySpec) {
        if (group.index === index) {
          const indent = /^\s*/.exec(line)![0];
          return `${indent}import { ${group.names.join(", ")} } from ${group.quote}${spec}${group.quote}${group.semi ? ";" : ""}`;
        }
      }
      return line;
    })
    .filter((l): l is string => l !== null)
    .join("\n");
}

function withOffsets(tokens: readonly CodeToken[], source: string): readonly CodeToken[] {
  let at = 0;
  return tokens.map((token) => {
    const start = at;
    at += token.value.length;
    return { ...token, start, end: at };
  });
}

/** The code view's displayed text for a specimen source: formatted, then brand-rewritten. */
export function formatSpecimenSource(source: string, brandPrefix?: string): string {
  return rewriteExampleImports(formatExampleHtml(source), brandPrefix);
}

export function tokenizeCode(
  source: string,
  lang: string,
): readonly CodeToken[] {
  if (lang === "html" || lang === "spin") return withOffsets(tokenizeHtml(source), source);
  if (lang === "css") return withOffsets(tokenizeCss(source), source);
  if (
    lang === "ts" || lang === "tsx" || lang === "js" ||
    lang === "javascript" || lang === "json" || lang === "bash" ||
    lang === "sh"
  ) {
    return withOffsets(lang === "json" ? tokenizeJson(source) : tokenizeTs(source), source);
  }
  return withOffsets([{ type: "plain", value: source }], source);
}

function tokenizeJson(source: string): readonly CodeToken[] {
  const out: CodeToken[] = [];
  let i = 0;
  const push = (type: CodeTokenType, value: string): void => pushToken(out, type, value);
  while (i < source.length) {
    const ch = source[i]!;
    if (ch === '"') {
      const stop = quotedEnd(source, i);
      const k = scanWhile(source, stop, /\s/);
      push(source[k] === ":" ? "attr" : "code-string", source.slice(i, stop));
      i = stop;
      continue;
    }
    if (ch === "/" && source[i + 1] === "/") {
      const j = lineCommentEnd(source, i);
      push("comment", source.slice(i, j));
      i = j;
      continue;
    }
    if (/[-0-9]/.test(ch)) {
      const j = scanWhile(source, i + 1, /[0-9.eE+-]/);
      push("number", source.slice(i, j));
      i = j;
      continue;
    }
    if (/[A-Za-z_$]/.test(ch)) {
      const j = scanWhile(source, i + 1, /[\w$]/);
      const word = source.slice(i, j);
      push(
        word === "true" || word === "false" || word === "null"
          ? "number"
          : TS_KEYWORDS.has(word)
          ? "keyword"
          : "plain",
        word,
      );
      i = j;
      continue;
    }
    push("punct", ch);
    i += 1;
  }
  return out;
}

function tokenizeTs(source: string): readonly CodeToken[] {
  const out: CodeToken[] = [];
  let i = 0;
  const push = (type: CodeTokenType, value: string): void => pushToken(out, type, value);
  while (i < source.length) {
    const ch = source[i]!;
    const two = source.slice(i, i + 2);
    if (two === "//") {
      const j = lineCommentEnd(source, i);
      push("comment", source.slice(i, j));
      i = j;
      continue;
    }
    if (two === "/*") {
      const stop = blockCommentEnd(source, i);
      push("comment", source.slice(i, stop));
      i = stop;
      continue;
    }
    if (ch === '"' || ch === "'") {
      const stop = quotedEnd(source, i);
      push("code-string", source.slice(i, stop));
      i = stop;
      continue;
    }
    if (ch === "`") {
      // A template literal's literal runs are code-string; each ${...}
      // interpolation is TS in its own right between punct braces, so a
      // call inside one keeps the function ink instead of the string's.
      let segStart = i;
      let j = i + 1;
      while (j < source.length) {
        if (source[j] === "\\") {
          j += 2;
          continue;
        }
        if (source[j] === "`") {
          j += 1;
          break;
        }
        if (source[j] === "$" && source[j + 1] === "{") {
          push("code-string", source.slice(segStart, j));
          push("punct", "${");
          const close = matchBrace(source, j + 1, source.length);
          for (const token of tokenizeTs(source.slice(j + 2, close))) out.push(token);
          if (close < source.length) push("punct", "}");
          j = close < source.length ? close + 1 : close;
          segStart = j;
          continue;
        }
        j += 1;
      }
      push("code-string", source.slice(segStart, j));
      i = j;
      continue;
    }
    if (/[0-9]/.test(ch)) {
      const j = scanWhile(source, i + 1, /[0-9.eE_xa-fA-F]/);
      push("number", source.slice(i, j));
      i = j;
      continue;
    }
    if (/[A-Za-z_$]/.test(ch)) {
      const j = scanWhile(source, i + 1, /[\w$]/);
      const word = source.slice(i, j);
      let prevNonSpace = "";
      for (let k = i - 1; k >= 0; k -= 1) {
        if (!WHITESPACE.test(source[k]!)) { prevNonSpace = source[k]!; break; }
      }
      let nextNonSpace = "";
      const k2 = scanWhile(source, j, WHITESPACE);
      if (k2 < source.length) nextNonSpace = source[k2]!;
      let type: CodeTokenType;
      if (word === "true" || word === "false" || word === "null" || word === "undefined") {
        type = "boolean";
      } else if (TS_KEYWORDS.has(word)) {
        type = "keyword";
      } else if (
        word === "number" || word === "string" || word === "boolean" ||
        word === "unknown" || word === "never" || word === "void" ||
        word === "any" || word === "object" || word === "bigint" ||
        word === "symbol"
      ) {
        type = "type";
      } else if (nextNonSpace === "(") {
        type = "function";
      } else if (prevNonSpace === "." || nextNonSpace === ":") {
        type = "property";
      } else if (/^[A-Z]/.test(word)) {
        type = "type";
      } else {
        type = "plain";
      }
      push(type, word);
      i = j;
      continue;
    }
    if (source.startsWith("...", i)) {
      push("punct", "...");
      i += 3;
      continue;
    }
    const multiOp = ["===", "!==", "=>", "?.", "??", "==", "!=", "<=", ">=", "&&", "||"].find(
      (op) => source.startsWith(op, i),
    );
    if (multiOp !== undefined) {
      push("operator", multiOp);
      i += multiOp.length;
      continue;
    }
    if ("=+-*/|&!?<>".includes(ch)) {
      push("operator", ch);
      i += 1;
      continue;
    }
    push(ch.trim() === "" ? "plain" : "punct", ch);
    i += 1;
  }
  return out;
}

export function tokenizeCss(source: string): readonly CodeToken[] {
  const out: CodeToken[] = [];
  const push = (type: CodeTokenType, value: string): void => pushToken(out, type, value);
  let i = 0;
  let depth = 0;
  let brackets = 0;
  while (i < source.length) {
    const ch = source[i]!;
    const two = source.slice(i, i + 2);
    if (two === "/*") {
      const stop = blockCommentEnd(source, i);
      push("comment", source.slice(i, stop));
      i = stop;
      continue;
    }
    if (ch === '"' || ch === "'") {
      const stop = quotedEnd(source, i);
      push("code-string", source.slice(i, stop));
      i = stop;
      continue;
    }
    if (ch === "@") {
      const j = scanWhile(source, i + 1, /[a-zA-Z0-9_-]/);
      push("keyword", source.slice(i, j));
      i = j;
      continue;
    }
    if (two === "--") {
      const j = scanWhile(source, i + 2, /[\w-]/);
      push("number", source.slice(i, j));
      i = j;
      continue;
    }
    if (/[0-9]/.test(ch) || (ch === "." && /[0-9]/.test(source[i + 1] ?? ""))) {
      const j = scanWhile(source, scanWhile(source, i + 1, /[0-9.eE]/), /[a-zA-Z%]/);
      push("number", source.slice(i, j));
      i = j;
      continue;
    }
    if (ch === "{") {
      push("punct", ch);
      depth += 1;
      i += 1;
      continue;
    }
    if (ch === "}") {
      push("punct", ch);
      depth = Math.max(0, depth - 1);
      i += 1;
      continue;
    }
    if (ch === "[") {
      push("punct", ch);
      brackets += 1;
      i += 1;
      continue;
    }
    if (ch === "]") {
      push("punct", ch);
      brackets = Math.max(0, brackets - 1);
      i += 1;
      continue;
    }
    if (/[a-zA-Z_-]/.test(ch)) {
      const j = scanWhile(source, i + 1, /[\w-]/);
      const word = source.slice(i, j);
      const k = scanWhile(source, j, /\s/);
      if (source[k] === ":" && depth > 0 && brackets === 0) {
        push("property", word);
      } else if (depth === 0 || brackets > 0) {
        const prev = i > 0 ? source[i - 1] : "";
        push(prev === "." || prev === "#" || prev === ":" || brackets > 0 ? "attr" : "tag-name", word);
      } else {
        push("plain", word);
      }
      i = j;
      continue;
    }
    if (/\s/.test(ch)) {
      const j = scanWhile(source, i + 1, /\s/);
      push("plain", source.slice(i, j));
      i = j;
      continue;
    }
    push("punct", ch);
    i += 1;
  }
  return out;
}

/**
 * Just past the balanced `{...}` run beginning at `start`; quoted strings
 * inside the run never end it. An unclosed run extends to the input's end.
 */
function expressionEnd(html: string, start: number): number {
  const close = matchBrace(html, start, html.length);
  return close >= html.length ? html.length : close + 1;
}

/**
 * One balanced `{...}` run tokenized as TS between its braces: a spread,
 * call, property, string or comment inside keeps its own role instead of
 * the whole run wearing a single expression ink. The braces themselves
 * are punctuation. An unclosed run extends to `stop` with no close brace.
 */
function pushExpression(
  out: CodeToken[],
  html: string,
  start: number,
  stop: number,
): void {
  const close = matchBrace(html, start, html.length);
  const closedHere = close < stop;
  out.push({ type: "punct", value: "{" });
  for (const token of tokenizeTs(html.slice(start + 1, closedHere ? close : stop))) {
    out.push(token);
  }
  if (closedHere) out.push({ type: "punct", value: "}" });
}

/**
 * The next markup bracket, skipping complete `{...}` runs: an expression
 * may contain `<` without opening a tag.
 */
function nextTagStart(html: string, from: number): number {
  for (let i = from; i < html.length; i++) {
    if (html[i] === "{") {
      const close = matchBrace(html, i, html.length);
      if (close < html.length) {
        i = close;
        continue;
      }
    }
    if (html[i] === "<") return i;
  }
  return -1;
}

/** Text between tags, with inline `{...}` runs tokenized as expressions. */
function pushTextRun(
  out: CodeToken[],
  html: string,
  from: number,
  to: number,
): void {
  let i = from;
  while (i < to) {
    const open = html.indexOf("{", i);
    if (open === -1 || open >= to) {
      if (to > i) out.push({ type: "text", value: html.slice(i, to) });
      return;
    }
    if (open > i) out.push({ type: "text", value: html.slice(i, open) });
    const stop = Math.min(expressionEnd(html, open), to);
    pushExpression(out, html, open, stop);
    i = stop;
  }
}

export function tokenizeHtml(html: string): readonly CodeToken[] {
  const out: CodeToken[] = [];
  const push = (type: CodeTokenType, value: string): void => pushToken(out, type, value);
  let i = 0;
  while (i < html.length) {
    const lt = nextTagStart(html, i);
    if (lt === -1) {
      pushTextRun(out, html, i, html.length);
      break;
    }
    if (lt > i) pushTextRun(out, html, i, lt);
    if (html.startsWith("<!--", lt)) {
      const end = html.indexOf("-->", lt + 4);
      const stop = end === -1 ? html.length : end + 3;
      push("comment", html.slice(lt, stop));
      i = stop;
      continue;
    }
    if (html.startsWith("<!", lt)) {
      const end = html.indexOf(">", lt);
      const stop = end === -1 ? html.length : end + 1;
      push("comment", html.slice(lt, stop));
      i = stop;
      continue;
    }
    const closing = html[lt + 1] === "/";
    push("punct", "<");
    i = lt + 1;
    if (closing) {
      push("punct", "/");
      i += 1;
    }
    let end = i;
    while (
      end < html.length && !WHITESPACE.test(html[end]!) && html[end] !== ">" &&
      html[end] !== "/"
    ) {
      end += 1;
    }
    const tagName = html.slice(i, end);
    push("tag-name", tagName);
    i = end;
    let selfClosing = false;
    while (i < html.length) {
      const ch = html[i]!;
      if (ch === ">") {
        push("punct", ">");
        i += 1;
        break;
      }
      if (ch === "/" && html[i + 1] === ">") {
        push("punct", "/>");
        i += 2;
        selfClosing = true;
        break;
      }
      if (WHITESPACE.test(ch)) {
        const stop = scanWhile(html, i, WHITESPACE);
        push("text", html.slice(i, stop));
        i = stop;
        continue;
      }
      if (ch === "/") {
        push("punct", "/");
        i += 1;
        continue;
      }
      if (ch === "{") {
        const stop = expressionEnd(html, i);
        pushExpression(out, html, i, stop);
        i = stop;
        continue;
      }
      let attrEnd = i;
      while (attrEnd < html.length && !NAME_STOP.test(html[attrEnd]!)) {
        attrEnd += 1;
      }
      push("attr", html.slice(i, attrEnd));
      i = attrEnd;
      if (html[i] === "=") {
        push("punct", "=");
        i += 1;
        while (i < html.length && WHITESPACE.test(html[i]!)) {
          const stop = scanWhile(html, i, WHITESPACE);
          push("text", html.slice(i, stop));
          i = stop;
        }
        if (html[i] === "{") {
          const stop = expressionEnd(html, i);
          pushExpression(out, html, i, stop);
          i = stop;
          continue;
        }
        const quote = html[i];
        if (quote === '"' || quote === "'") {
          const close = html.indexOf(quote, i + 1);
          const stop = close === -1 ? html.length : close + 1;
          push("string", html.slice(i, stop));
          i = stop;
        } else {
          let stop = i;
          while (
            stop < html.length && !WHITESPACE.test(html[stop]!) &&
            html[stop] !== ">"
          ) {
            stop += 1;
          }
          push("string", html.slice(i, stop));
          i = stop;
        }
      }
    }
    if (!closing && !selfClosing && (tagName === "script" || tagName === "style")) {
      const closeTag = `</${tagName}>`;
      const closeLt = html.indexOf(closeTag, i);
      if (closeLt !== -1) {
        const innerTokens = tagName === "script"
          ? tokenizeTs(html.slice(i, closeLt))
          : tokenizeCss(html.slice(i, closeLt));
        for (const token of innerTokens) out.push(token);
        for (const token of tokenizeHtml(closeTag)) out.push(token);
        i = closeLt + closeTag.length;
      }
    }
  }
  return out;
}

