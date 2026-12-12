/**
 * Example markup and code, formatted and tokenized for the code view.
 */

import { MACHINES } from "@spinjs/components";
import { matchBrace } from "@spinjs/components/runtime";
export { formatExampleHtml } from "@spinjs/components/runtime";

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

const machineSubpaths = new Map(MACHINES.flatMap(({ id, exportName }) => [
  [id, id] as const,
  [exportName.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`), id] as const,
]));

export function rewriteExampleImports(source: string): string {
  return source.replace(
    /from\s+(["'])\.\.\/([a-z0-9-]+)\.(?:presentation|controller-def)\.[tj]s\1/g,
    (statement, quote: string, stem: string) => {
      const id = machineSubpaths.get(stem);
      return id === undefined ? statement : `from ${quote}@spinjs/components/${id}${quote}`;
    },
  );
}

export function tokenizeCode(
  source: string,
  lang: string,
): readonly CodeToken[] {
  if (lang === "html" || lang === "spin") return tokenizeHtml(source);
  if (lang === "css") return tokenizeCss(source);
  if (
    lang === "ts" || lang === "tsx" || lang === "js" ||
    lang === "javascript" || lang === "json" || lang === "bash" ||
    lang === "sh"
  ) {
    return lang === "json" ? tokenizeJson(source) : tokenizeTs(source);
  }
  return [{ type: "plain", value: source }];
}

function tokenizeJson(source: string): readonly CodeToken[] {
  const out: CodeToken[] = [];
  let i = 0;
  const push = (type: CodeTokenType, value: string) => {
    if (value !== "") out.push({ type, value });
  };
  while (i < source.length) {
    const ch = source[i]!;
    if (ch === '"') {
      let j = i + 1;
      while (j < source.length && source[j] !== '"') {
        if (source[j] === "\\") j += 1;
        j += 1;
      }
      const stop = j < source.length ? j + 1 : j;
      let k = stop;
      while (k < source.length && /[\s]/.test(source[k]!)) k += 1;
      push(source[k] === ":" ? "attr" : "code-string", source.slice(i, stop));
      i = stop;
      continue;
    }
    if (ch === "/" && source[i + 1] === "/") {
      let j = i + 2;
      while (j < source.length && source[j] !== "\n") j += 1;
      push("comment", source.slice(i, j));
      i = j;
      continue;
    }
    if (/[-0-9]/.test(ch)) {
      let j = i + 1;
      while (j < source.length && /[0-9.eE+-]/.test(source[j]!)) j += 1;
      push("number", source.slice(i, j));
      i = j;
      continue;
    }
    if (/[A-Za-z_$]/.test(ch)) {
      let j = i + 1;
      while (j < source.length && /[\w$]/.test(source[j]!)) j += 1;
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
  const push = (type: CodeTokenType, value: string) => {
    if (value !== "") out.push({ type, value });
  };
  while (i < source.length) {
    const ch = source[i]!;
    const two = source.slice(i, i + 2);
    if (two === "//") {
      let j = i + 2;
      while (j < source.length && source[j] !== "\n") j += 1;
      push("comment", source.slice(i, j));
      i = j;
      continue;
    }
    if (two === "/*") {
      const end = source.indexOf("*/", i + 2);
      const stop = end === -1 ? source.length : end + 2;
      push("comment", source.slice(i, stop));
      i = stop;
      continue;
    }
    if (ch === '"' || ch === "'") {
      let j = i + 1;
      while (j < source.length && source[j] !== ch) {
        if (source[j] === "\\") j += 1;
        j += 1;
      }
      push("code-string", source.slice(i, j < source.length ? j + 1 : j));
      i = j < source.length ? j + 1 : j;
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
      let j = i + 1;
      while (j < source.length && /[0-9.eE_xa-fA-F]/.test(source[j]!)) j += 1;
      push("number", source.slice(i, j));
      i = j;
      continue;
    }
    if (/[A-Za-z_$]/.test(ch)) {
      let j = i + 1;
      while (j < source.length && /[\w$]/.test(source[j]!)) j += 1;
      const word = source.slice(i, j);
      let prevNonSpace = "";
      for (let k = i - 1; k >= 0; k -= 1) {
        if (!WHITESPACE.test(source[k]!)) { prevNonSpace = source[k]!; break; }
      }
      let nextNonSpace = "";
      let k2 = j;
      while (k2 < source.length && WHITESPACE.test(source[k2]!)) k2 += 1;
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
  const push = (type: CodeTokenType, value: string) => {
    if (value !== "") out.push({ type, value });
  };
  let i = 0;
  let depth = 0;
  let brackets = 0;
  while (i < source.length) {
    const ch = source[i]!;
    const two = source.slice(i, i + 2);
    if (two === "/*") {
      const end = source.indexOf("*/", i + 2);
      const stop = end === -1 ? source.length : end + 2;
      push("comment", source.slice(i, stop));
      i = stop;
      continue;
    }
    if (ch === '"' || ch === "'") {
      let j = i + 1;
      while (j < source.length && source[j] !== ch) {
        if (source[j] === "\\") j += 1;
        j += 1;
      }
      push("code-string", source.slice(i, j < source.length ? j + 1 : j));
      i = j < source.length ? j + 1 : j;
      continue;
    }
    if (ch === "@") {
      let j = i + 1;
      while (j < source.length && /[a-zA-Z0-9_-]/.test(source[j]!)) j += 1;
      push("keyword", source.slice(i, j));
      i = j;
      continue;
    }
    if (two === "--") {
      let j = i + 2;
      while (j < source.length && /[\w-]/.test(source[j]!)) j += 1;
      push("number", source.slice(i, j));
      i = j;
      continue;
    }
    if (/[0-9]/.test(ch) || (ch === "." && /[0-9]/.test(source[i + 1] ?? ""))) {
      let j = i + 1;
      while (j < source.length && /[0-9.eE]/.test(source[j]!)) j += 1;
      while (j < source.length && /[a-zA-Z%]/.test(source[j]!)) j += 1;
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
      let j = i + 1;
      while (j < source.length && /[\w-]/.test(source[j]!)) j += 1;
      const word = source.slice(i, j);
      let k = j;
      while (k < source.length && /\s/.test(source[k]!)) k += 1;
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
      let j = i + 1;
      while (j < source.length && /\s/.test(source[j]!)) j += 1;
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
  const push = (type: CodeTokenType, value: string) => {
    if (value !== "") out.push({ type, value });
  };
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
          let stop = i;
          while (stop < html.length && WHITESPACE.test(html[stop]!)) stop += 1;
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

