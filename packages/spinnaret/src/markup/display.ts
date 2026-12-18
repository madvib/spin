import { matchBrace, skipQuoted } from "./braces.ts";
import { VOID_TAGS } from "./parse.ts";

/** One token of example markup, as the code viewer reads it. Single pass, no grammar or recovery. */
export type CodeTokenType =
  | "tag"
  | "attr"
  | "string"
  | "comment"
  | "punct"
  | "expr"
  | "text";

export interface CodeToken {
  readonly type: CodeTokenType;
  readonly value: string;
}

const WHITESPACE = /\s/;
const NAME_STOP = /[\s=/>]/;

/** One balanced run from `i`: a quoted string or a brace block (matched via the syntax owner's reader). */
function scanRun(html: string, i: number): number {
  const open = html[i];
  if (open === '"' || open === "'" || open === "`") {
    return skipQuoted(html, i, html.length);
  }
  if (open === "{") {
    const close = matchBrace(html, i, html.length);
    return close >= html.length ? html.length : close + 1;
  }
  return i;
}

/** Example HTML tokenized, preserving every spelled character exactly, whitespace included. */
export function tokenizeHtml(html: string): CodeToken[] {
  const out: CodeToken[] = [];
  const push = (type: CodeTokenType, value: string) => {
    if (value !== "") out.push({ type, value });
  };
  let i = 0;
  // Inline `{...}` expressions are code wherever they sit, not prose.
  const pushTextRuns = (from: number, to: number): void => {
    let j = from;
    while (j < to) {
      const open = html.indexOf("{", j);
      if (open === -1 || open >= to) {
        push("text", html.slice(j, to));
        return;
      }
      if (open > j) push("text", html.slice(j, open));
      const stop = scanRun(html, open);
      push("expr", html.slice(open, Math.min(stop, to)));
      j = Math.min(stop, to);
      if (stop >= to) return;
    }
  };
  while (i < html.length) {
    const lt = html.indexOf("<", i);
    if (lt === -1) {
      pushTextRuns(i, html.length);
      break;
    }
    if (lt > i) pushTextRuns(i, lt);
    // A comment runs to its close, or to the end of the document.
    if (html.startsWith("<!--", lt)) {
      const end = html.indexOf("-->", lt + 4);
      const stop = end === -1 ? html.length : end + 3;
      push("comment", html.slice(lt, stop));
      i = stop;
      continue;
    }
    // A declaration (`<!doctype html>`) is read as one opaque run.
    if (html.startsWith("<!", lt)) {
      const end = html.indexOf(">", lt);
      const stop = end === -1 ? html.length : end + 1;
      push("comment", html.slice(lt, stop));
      i = stop;
      continue;
    }
    // `<`, `/` and `>` are punct tokens of their own.
    push("punct", "<");
    i = lt + 1;
    if (html[i] === "/") {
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
    push("tag", html.slice(i, end));
    i = end;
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
        break;
      }
      if (WHITESPACE.test(ch)) {
        let stop = i;
        while (stop < html.length && WHITESPACE.test(html[stop]!)) stop += 1;
        push("text", html.slice(i, stop));
        i = stop;
        continue;
      }
      if (ch === "/") {
        push("punct", "/");
        i += 1;
        continue;
      }
      // A spread/expression is code, not an attribute name.
      if (ch === "{") {
        const stop = scanRun(html, i);
        push("expr", html.slice(i, stop));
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
        if (html[i] === '"' || html[i] === "'") {
          const stop = scanRun(html, i);
          push("string", html.slice(i, stop));
          i = stop;
        } else {
          // An unquoted value runs to the whitespace or the bracket.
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
  }
  return out;
}

/** Formatting only: replaces whitespace, never spelled content. Verbatim elements' whitespace is content and is copied through. */
const FORMAT_INDENT = "  ";

/** Tags whose content is whitespace: never re-indented, never re-flowed. */
const VERBATIM_TAGS: Record<string, true> = {
  pre: true,
  textarea: true,
  listing: true,
  script: true,
  style: true,
};

/** Tags whose text keeps its element on one line when formatted. */
const PROSE_INLINE: Record<string, true> = {
  p: true, h1: true, h2: true, h3: true, h4: true, h5: true, h6: true,
  span: true, a: true, em: true, strong: true, code: true,
  figcaption: true, blockquote: true, dt: true, dd: true,
};

interface FormatElement {
  readonly kind: "element";
  readonly tag: string;
  readonly attrs: readonly (readonly [string, string | undefined])[];
  readonly children: FormatNode[];
  readonly selfClose: boolean;
  /** The raw inside of a verbatim element, copied through as authored. */
  raw?: string;
}

interface FormatText {
  readonly kind: "text";
  readonly text: string;
}

interface FormatRaw {
  readonly kind: "raw";
  readonly text: string;
}

type FormatNode = FormatElement | FormatText | FormatRaw;

/** Example HTML as a shallow tree for re-indenting. Unmatched closes stay raw. */
function parseForFormat(html: string): FormatNode[] {
  const roots: FormatNode[] = [];
  const stack: FormatElement[] = [];
  const parentChildren = (): FormatNode[] =>
    stack.length === 0 ? roots : stack[stack.length - 1]!.children;
  let i = 0;
  while (i < html.length) {
    const lt = html.indexOf("<", i);
    if (lt === -1) {
      parentChildren().push({ kind: "text", text: html.slice(i) });
      break;
    }
    if (lt > i) {
      parentChildren().push({ kind: "text", text: html.slice(i, lt) });
    }
    if (html.startsWith("<!--", lt)) {
      const end = html.indexOf("-->", lt + 4);
      const stop = end === -1 ? html.length : end + 3;
      parentChildren().push({ kind: "raw", text: html.slice(lt, stop) });
      i = stop;
      continue;
    }
    if (html.startsWith("<!", lt)) {
      const end = html.indexOf(">", lt);
      const stop = end === -1 ? html.length : end + 1;
      parentChildren().push({ kind: "raw", text: html.slice(lt, stop) });
      i = stop;
      continue;
    }
    if (html.startsWith("</", lt)) {
      const end = html.indexOf(">", lt);
      const stop = end === -1 ? html.length : end + 1;
      const name = html.slice(lt + 2, stop - 1).trim().toLowerCase();
      // Nearest matching open on the stack wins.
      let match = -1;
      for (let s = stack.length - 1; s >= 0; s--) {
        if (stack[s]!.tag.toLowerCase() === name) {
          match = s;
          break;
        }
      }
      if (match !== -1) {
        stack.length = match;
      } else {
        parentChildren().push({ kind: "raw", text: html.slice(lt, stop) });
      }
      i = stop;
      continue;
    }
    // An open tag: the name, then the attributes — quoted, unquoted, or bare.
    i = lt + 1;
    let nameEnd = i;
    while (
      nameEnd < html.length && !WHITESPACE.test(html[nameEnd]!) &&
      html[nameEnd] !== ">" && html[nameEnd] !== "/"
    ) {
      nameEnd += 1;
    }
    const tag = html.slice(i, nameEnd);
    i = nameEnd;
    const attrs: [string, string | undefined][] = [];
    let selfClose = false;
    while (i < html.length) {
      const ch = html[i]!;
      if (WHITESPACE.test(ch)) {
        i += 1;
        continue;
      }
      if (ch === ">") {
        i += 1;
        break;
      }
      if (ch === "/") {
        if (html[i + 1] === ">") {
          selfClose = true;
          i += 2;
          break;
        }
        i += 1;
        continue;
      }
      if (ch === "{") {
        const stop = scanRun(html, i);
        attrs.push([html.slice(i, stop), undefined]);
        i = stop;
        continue;
      }
      let attrEnd = i;
      while (attrEnd < html.length && !NAME_STOP.test(html[attrEnd]!)) {
        attrEnd += 1;
      }
      const name = html.slice(i, attrEnd);
      i = attrEnd;
      if (html[i] !== "=") {
        attrs.push([name, undefined]);
        continue;
      }
      i += 1;
      const quote = html[i];
      if (quote === '"' || quote === "'" || quote === "{") {
        const stop = scanRun(html, i);
        attrs.push([name, html.slice(i, stop)]);
        i = stop;
      } else {
        let stop = i;
        while (
          stop < html.length && !WHITESPACE.test(html[stop]!) &&
          html[stop] !== ">"
        ) {
          stop += 1;
        }
        attrs.push([name, stop > i ? `"${html.slice(i, stop)}"` : undefined]);
        i = stop;
      }
    }
    const element: FormatElement = {
      kind: "element",
      tag,
      attrs,
      children: [],
      selfClose,
    };
    parentChildren().push(element);
    const lower = tag.toLowerCase();
    if (!selfClose && !VOID_TAGS.has(lower)) {
      if (VERBATIM_TAGS[lower] === true) {
        const close = html.toLowerCase().indexOf(`</${lower}`, i);
        const stop = close === -1 ? html.length : close;
        element.raw = html.slice(i, stop);
        if (close !== -1) {
          const gt = html.indexOf(">", close);
          i = gt === -1 ? html.length : gt + 1;
        }
      } else {
        stack.push(element);
      }
    }
  }
  return roots;
}

/** Top-level comma entries inside an object span, string/brace aware. */
function topLevelEntries(inner: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let start = 0;
  let i = 0;
  while (i < inner.length) {
    const ch = inner[i]!;
    if (ch === '"' || ch === "'" || ch === "`") {
      i = skipQuoted(inner, i, inner.length);
      continue;
    }
    if (ch === "{" || ch === "(" || ch === "[") depth += 1;
    else if (ch === "}" || ch === ")" || ch === "]") depth -= 1;
    else if (ch === "," && depth === 0) {
      out.push(inner.slice(start, i));
      start = i + 1;
    }
    i += 1;
  }
  const last = inner.slice(start);
  if (last.trim() !== "") out.push(last);
  return out.map((entry) => entry.trim()).filter((entry) => entry !== "");
}

/** Break long object literals (>=3 entries, >64 chars) inside an expression, recursing into template interpolations. */
function breakObjectExpr(expr: string, depth: number): string {
  if (!expr.startsWith("{")) return expr;
  return formatJsExpr(expr, depth);
}

function formatJsExpr(expr: string, depth: number): string {
  let out = "";
  let i = 0;
  while (i < expr.length) {
    const ch = expr[i]!;
    if (ch === '"' || ch === "'") {
      const stop = skipQuoted(expr, i, expr.length);
      out += expr.slice(i, stop);
      i = stop;
      continue;
    }
    if (ch === "`") {
      out += "`";
      i += 1;
      while (i < expr.length) {
        const c = expr[i]!;
        if (c === "\\") {
          out += expr.slice(i, i + 2);
          i += 2;
          continue;
        }
        if (c === "`") {
          out += "`";
          i += 1;
          break;
        }
        if (c === "$" && expr[i + 1] === "{") {
          const close = matchBrace(expr, i + 1, expr.length);
          out += "${" + formatJsExpr(expr.slice(i + 2, close), depth) + "}";
          i = close + 1;
          continue;
        }
        out += c;
        i += 1;
      }
      continue;
    }
    if (ch === "{") {
      const close = matchBrace(expr, i, expr.length);
      const entries = topLevelEntries(expr.slice(i + 1, close));
      if (entries.length >= 3 && close - i > 64) {
        const padIn = FORMAT_INDENT.repeat(depth + 2);
        const padOut = FORMAT_INDENT.repeat(depth + 1);
        const body = entries
          .map((entry, index) => `${padIn}${formatJsExpr(entry, depth + 1)}${index < entries.length - 1 ? "," : ""}`)
          .join("\n");
        out += `{\n${body}\n${padOut}}`;
        i = close + 1;
        continue;
      }
      out += ch;
      i += 1;
      continue;
    }
    out += ch;
    i += 1;
  }
  return out;
}

/** One open tag: attrs one per line past 80 chars (≥2 attrs); `data:` URIs elided. */
function formatOpenTag(
  tag: string,
  attrs: readonly (readonly [string, string | undefined])[],
  depth: number,
): string {
  const spelled = attrs.map(([name, value]) => {
    if (value === undefined) return breakObjectExpr(name, depth);
    if (/^["']data:/.test(value)) return `${value[0]}data:…${value[0]}`;
    return `${name}=${breakObjectExpr(value, depth)}`;
  });
  if (spelled.length >= 2 && spelled.join(" ").length > 80) {
    const pad = FORMAT_INDENT.repeat(depth + 1);
    return `<${tag}\n${spelled.map((s) => `${pad}${s}`).join("\n")}\n${
      FORMAT_INDENT.repeat(depth)
    }`;
  }
  if (spelled.some((s) => s.includes("\n"))) {
    const pad = FORMAT_INDENT.repeat(depth + 1);
    return `<${tag}\n${spelled.map((s) => `${pad}${s}`).join("\n")}\n${
      FORMAT_INDENT.repeat(depth)
    }`;
  }
  return `<${tag}${spelled.length === 0 ? "" : ` ${spelled.join(" ")}`}`;
}

/** One matched bracket span in JS source, with its top-level entries. */
interface BracketSpan {
  readonly open: number;
  readonly close: number;
  readonly depth: number;
  readonly entries: readonly string[];
}

function bracketSpans(src: string): BracketSpan[] {
  const spans: BracketSpan[] = [];
  const stack: { open: number; kind: string; commas: number; entryStart: number }[] = [];
  let prevSignificant = "";
  let prevWord = "";
  let i = 0;
  while (i < src.length) {
    const ch = src[i]!;
    if (ch === '"' || ch === "'" || ch === "`") {
      i = skipQuoted(src, i, src.length);
      prevSignificant = ch;
      prevWord = "";
      continue;
    }
    if (ch === "/" && src[i + 1] === "/") {
      const nl = src.indexOf("\n", i);
      i = nl === -1 ? src.length : nl;
      continue;
    }
    if (ch === "/" && src[i + 1] === "*") {
      const end = src.indexOf("*/", i + 2);
      i = end === -1 ? src.length : end + 2;
      continue;
    }
    if (
      ch === "/" &&
      (prevSignificant === "" ||
        "(,=:[!&|?{};+-*%<>~^".includes(prevSignificant) ||
        ["return", "typeof", "case", "new", "delete", "in", "of", "instanceof", "else", "do"].includes(prevWord))
    ) {
      i += 1;
      let inClass = false;
      while (i < src.length) {
        const c = src[i]!;
        if (c === "\\") i += 2;
        else if (c === "[") { inClass = true; i += 1; }
        else if (c === "]") { inClass = false; i += 1; }
        else if (c === "/" && !inClass) { i += 1; break; }
        else if (c === "\n") break;
        else i += 1;
      }
      while (i < src.length && /[a-z]/i.test(src[i]!)) i += 1;
      prevSignificant = "/";
      prevWord = "";
      continue;
    }
    if (ch === "{" || ch === "(" || ch === "[") {
      stack.push({ open: i, kind: ch, commas: 0, entryStart: i + 1 });
      prevSignificant = ch;
      prevWord = "";
      i += 1;
      continue;
    }
    if (ch === "}" || ch === ")" || ch === "]") {
      const top = stack.pop();
      if (top !== undefined) {
        const entries: string[] = [];
        let depth = 0;
        let start = top.open + 1;
        let j = top.open + 1;
        while (j < i) {
          const c = src[j]!;
          if (c === '"' || c === "'" || c === "`") { j = skipQuoted(src, j, i); continue; }
          if (c === "{" || c === "(" || c === "[") depth += 1;
          else if (c === "}" || c === ")" || c === "]") depth -= 1;
          else if (c === "," && depth === 0) { entries.push(src.slice(start, j)); start = j + 1; }
          j += 1;
        }
        const tail = src.slice(start, i);
        if (tail.trim() !== "") entries.push(tail);
        spans.push({
          open: top.open,
          close: i,
          depth: stack.length,
          entries: entries.map((e) => e.trim()).filter((e) => e !== ""),
        });
      }
      prevSignificant = ch;
      prevWord = "";
      i += 1;
      continue;
    }
    if (ch === "," && stack.length > 0) stack[stack.length - 1]!.commas += 1;
    if (/[A-Za-z_$]/.test(ch)) {
      let j = i + 1;
      while (j < src.length && /[\w$]/.test(src[j]!)) j += 1;
      prevWord = src.slice(i, j);
      prevSignificant = src[j - 1]!;
      i = j;
      continue;
    }
    if (!/\s/.test(ch)) {
      prevSignificant = ch;
      prevWord = "";
    }
    i += 1;
  }
  return spans;
}

/**
 * Reflow long bracket spans in a script body (≥3 entries, >64 chars):
 * one entry per line at bracket depth. Everything else is copied verbatim,
 * so the result is idempotent and semantics-preserving.
 */
function formatJsBlock(dedented: string): string {
  const spans = bracketSpans(dedented)
    .filter((s) => s.entries.length >= 3 && s.close - s.open > 64)
    .sort((a, b) => a.open - b.open);
  if (spans.length === 0) return dedented;
  let out = "";
  let at = 0;
  let coveredUntil = -1;
  for (const span of spans) {
    if (span.open < coveredUntil) continue;
    const padIn = FORMAT_INDENT.repeat(span.depth + 1);
    const padOut = FORMAT_INDENT.repeat(span.depth);
    const body = span.entries
      .map((entry, index) => `${padIn}${entry}${index < span.entries.length - 1 ? "," : ""}`)
      .join("\n");
    out += `${dedented.slice(at, span.open + 1)}\n${body}\n${padOut}`;
    at = span.close;
    coveredUntil = span.close;
  }
  return out + dedented.slice(at);
}

/** Script/style body re-indented to column zero: tabs→2 spaces, blank edges dropped, common indent removed. */
function dedentBlock(raw: string): string {
  const lines = raw.replace(/\t/g, "  ").split("\n");
  while (lines.length > 0 && /^\s*$/.test(lines[0]!)) lines.shift();
  while (lines.length > 0 && /^\s*$/.test(lines[lines.length - 1]!)) lines.pop();
  if (lines.length === 0) return "";
  let min = Infinity;
  for (const line of lines) {
    if (/^\s*$/.test(line)) continue;
    min = Math.min(min, /^\s*/.exec(line)![0].length);
  }
  if (!Number.isFinite(min)) min = 0;
  return lines.map((line) => (/^\s*$/.test(line) ? "" : line.slice(min))).join("\n");
}

function formatNode(node: FormatNode, depth: number): string {
  // Text/raw nodes are copied exactly.
  if (node.kind === "text" || node.kind === "raw") return node.text;
  const pad = FORMAT_INDENT.repeat(depth);
  const open = formatOpenTag(node.tag, node.attrs, depth);
  if (node.raw !== undefined) {
    const lower = node.tag.toLowerCase();
    if (lower === "script" || lower === "style") {
      const body = formatJsBlock(dedentBlock(node.raw));
      return body === ""
        ? `${pad}${open}></${node.tag}>`
        : `${pad}${open}>\n${body}\n${pad}</${node.tag}>`;
    }
    return `${pad}${open}>${node.raw}</${node.tag}>`;
  }
  const close = node.selfClose ? "/>" : `</${node.tag}>`;
  if (node.children.length === 0) {
    if (node.selfClose) return `${pad}${open} />`;
    return VOID_TAGS.has(node.tag.toLowerCase())
      ? `${pad}${open}>`
      : `${pad}${open}></${node.tag}>`;
  }
  const inline = node.children.some(
    (c) => c.kind === "text" && !/^\s*$/.test(c.text),
  );
  if (inline) {
    const inner = node.children.map((c) => formatNode(c, 0)).join("");
    const single = `${pad}${open}>${inner}${close}`;
    const hasChildElement = node.children.some((c) => c.kind === "element");
    if (
      PROSE_INLINE[node.tag.toLowerCase()] === true ||
      !hasChildElement ||
      single.length <= 72
    ) {
      return single;
    }
    const childPad = FORMAT_INDENT.repeat(depth + 1);
    const body = node.children
      .filter((c) => c.kind !== "text" || !/^\s*$/.test(c.text))
      .map((c) =>
        c.kind === "text"
          ? `${childPad}${c.text.trim()}`
          : formatNode(c, depth + 1),
      )
      .join("\n");
    return `${pad}${open}>\n${body}\n${pad}${close}`;
  }
  const body = node.children
    .filter((c) => c.kind !== "text" || !/^\s*$/.test(c.text))
    .map((c) => formatNode(c, depth + 1))
    .join("\n");
  return `${pad}${open}>\n${body}\n${pad}${close}`;
}

/** Formatted example HTML/SFC. Idempotent. Top-level `<script>`/`<style>` get a blank line around them. */
export function formatExampleHtml(html: string): string {
  // A root spelling text keeps neighbours on the same line.
  const roots = parseForFormat(html).filter(
    (n) => n.kind !== "text" || !/^\s*$/.test(n.text),
  );
  const inline = roots.some((n) => n.kind === "text");
  const parts = roots.map((n) => formatNode(n, 0));
  if (inline) return parts.join("");
  const sfc = roots.map(
    (n) =>
      n.kind === "element" &&
      (n.tag.toLowerCase() === "script" || n.tag.toLowerCase() === "style"),
  );
  let out = "";
  for (let i = 0; i < parts.length; i += 1) {
    if (i > 0) out += sfc[i - 1] || sfc[i] ? "\n\n" : "\n";
    out += parts[i];
  }
  return out;
}
