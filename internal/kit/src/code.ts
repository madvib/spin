/**
 * Example markup and code, formatted and tokenized for the code view.
 */

export function formatExampleHtml(html: string): string {
  const collapsed = html.replace(
    /src=(["'])data:[^"']*/g,
    (_match, quote: string) => `src=${quote}data:…`,
  );
  const rawLines = collapsed.replace(/\t/g, "  ").split("\n");
  while (rawLines.length > 0 && rawLines[0]!.trim() === "") rawLines.shift();
  while (rawLines.length > 0 && rawLines[rawLines.length - 1]!.trim() === "") {
    rawLines.pop();
  }
  const indents = rawLines
    .filter((line) => line.trim() !== "")
    .map((line) => line.match(/^\s*/)?.[0].length ?? 0);
  const minAll = indents.length === 0 ? 0 : Math.min(...indents);
  const restMin = indents.length > 1 ? Math.min(...indents.slice(1)) : 0;
  const out: string[] = [];
  let blank = 0;
  for (let i = 0; i < rawLines.length; i++) {
    const line = rawLines[i]!;
    const strip = minAll > 0 ? minAll : i > 0 ? restMin : 0;
    const lead = line.match(/^\s*/)?.[0].length ?? 0;
    const text = line.slice(Math.min(strip, lead)).replace(/\s+$/, "");
    if (text === "") {
      blank++;
      continue;
    }
    if (blank > 0 && out.length > 0) out.push("");
    blank = 0;
    out.push(text);
  }
  return out.join("\n");
}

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

export function tokenizeCode(
  source: string,
  lang: string,
): readonly CodeToken[] {
  if (lang === "html") return tokenizeHtml(source);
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
    if (ch === '"' || ch === "'" || ch === "`") {
      let j = i + 1;
      while (j < source.length && source[j] !== ch) {
        if (source[j] === "\\") j += 1;
        j += 1;
      }
      push("code-string", source.slice(i, j < source.length ? j + 1 : j));
      i = j < source.length ? j + 1 : j;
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
    const twoOp = source.slice(i, i + 2);
    if (twoOp === "=>") {
      push("operator", twoOp);
      i += 2;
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

export function tokenizeHtml(html: string): readonly CodeToken[] {
  const out: CodeToken[] = [];
  const push = (type: CodeTokenType, value: string) => {
    if (value !== "") out.push({ type, value });
  };
  let i = 0;
  while (i < html.length) {
    const lt = html.indexOf("<", i);
    if (lt === -1) {
      push("text", html.slice(i));
      break;
    }
    if (lt > i) push("text", html.slice(i, lt));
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
      let attrEnd = i;
      while (attrEnd < html.length && !NAME_STOP.test(html[attrEnd]!)) {
        attrEnd += 1;
      }
      push("attr", html.slice(i, attrEnd));
      i = attrEnd;
      if (html[i] === "=") {
        push("punct", "=");
        i += 1;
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

export const CODE_INK: Readonly<Record<CodeTokenType, string>> = {
  tag: "text-primary",
  "tag-name": "text-primary",
  attr: "text-link",
  string: "text-semantic-success",
  comment: "text-muted",
  punct: "text-muted",
  // T5 (removed stutter): code-ink roles read the muted secondary ink.
  text: "text-muted",
  keyword: "text-primary",
  "code-string": "text-semantic-success",
  number: "text-link",
  boolean: "text-link",
  function: "text-link",
  type: "text-link",
  property: "text-muted",
  operator: "text-muted",
  plain: "text-muted",
};
