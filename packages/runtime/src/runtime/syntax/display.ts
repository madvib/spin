import { matchBrace, skipQuoted } from "./braces.ts";

/**
 * One token of example markup, as the code viewer reads it.
 *
 * Self-contained on purpose: the reference demonstrates the styling surface,
 * so a syntax highlighter from a dependency would be a second stylesheet the
 * theme cannot reach. The tokenizer is a single pass over the string and
 * nothing else — no grammar, no recovery, no recursion.
 */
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

/**
 * One balanced run from `i`: a quoted string or a brace block. Braces
 * match through the syntax owner's reader, so the viewer and the
 * compiler agree on where `{...}` ends; quotes are terminals the
 * compiler never nests.
 */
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

/**
 * Example HTML, tokenized: tags, attribute names, string values, comments and
 * the text between them. Everything the markup spells is preserved exactly,
 * whitespace included, because the code view is the markup a consumer copies.
 */
export function tokenizeHtml(html: string): CodeToken[] {
  const out: CodeToken[] = [];
  const push = (type: CodeTokenType, value: string) => {
    if (value !== "") out.push({ type, value });
  };
  let i = 0;
  // Inline expressions read as code wherever they sit: `{row.label}`
  // between tags is not prose. Runs first so the tag scan below only
  // ever sees markup.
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
    // The opening bracket is a token of its own. Without it the view read
    // `div class=…>` — a tag with no bracket, and a closer with no bracket at
    // all — so every `<`, `/` and `>` the markup spells is spent as punct.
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
      // A spread or expression is code, not an attribute name: without
      // this `{...slider.Root()}` reads as one long attr.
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

/**
 * Example markup, formatted for the code view.
 *
 * The examples are data — written to be read beside a rule, not by a
 * formatter — so they arrive with the indentation of the template literals
 * they were pieced together in: ten spaces of air before every variant, a
 * closing tag at column eight. The code view is the markup a consumer copies,
 * so it shows that markup as a consumer would write it: nested tags indented
 * one step per depth, runs of blank lines collapsed to a single break, and a
 * tag with more than two attributes spelled one attribute per line, so the
 * parts are visible instead of a wall.
 *
 * It is FORMATTING, not rewriting. The only text replaced is whitespace the
 * markup does not need; every tag, attribute name, attribute value and word
 * of content survives exactly as authored. Content whose whitespace IS its
 * meaning — a `<pre>`, a `<textarea>` — is copied through untouched, and text
 * that spells anything never moves onto a line of its own.
 */
const FORMAT_INDENT = "  ";

/** Tags whose content is whitespace: never re-indented, never re-flowed. */
const VERBATIM_TAGS: Record<string, true> = {
  pre: true,
  textarea: true,
  listing: true,
  script: true,
  style: true,
};

/** Tags that never take a close. */
const VOID_TAGS: Record<string, true> = {
  area: true,
  base: true,
  br: true,
  col: true,
  embed: true,
  hr: true,
  img: true,
  input: true,
  link: true,
  meta: true,
  param: true,
  source: true,
  track: true,
  wbr: true,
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

/**
 * Example HTML, parsed into a tree shallow enough to re-indent and no
 * deeper: an element, the text, and the two kinds of run that are copied
 * whole (comments and declarations). A close that matches nothing on the
 * stack is kept as raw text rather than guessed at.
 */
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
      // The close matches the OPENEST copy on the stack from the top down:
      // a nested `<div>` closes itself, not its ancestor of the same name.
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
    if (!selfClose && VOID_TAGS[lower] !== true) {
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

/**
 * One open tag: attributes on one line unless two or more of them run past
 * a screenful together, then one per line indented a step past the tag.
 * Expressions (`{...}`) stay whole; only `data:` URIs are elided because
 * they are payload, not reading. Copy writes the exact source.
 */
function formatOpenTag(
  tag: string,
  attrs: readonly (readonly [string, string | undefined])[],
  depth: number,
): string {
  const spelled = attrs.map(([name, value]) => {
    if (value === undefined) return name;
    return /^["']data:/.test(value)
      ? `${value[0]}data:…${value[0]}`
      : `${name}=${value}`;
  });
  if (spelled.length >= 2 && spelled.join(" ").length > 80) {
    const pad = FORMAT_INDENT.repeat(depth + 1);
    return `<${tag}\n${spelled.map((s) => `${pad}${s}`).join("\n")}\n${
      FORMAT_INDENT.repeat(depth)
    }`;
  }
  return `<${tag}${spelled.length === 0 ? "" : ` ${spelled.join(" ")}`}`;
}

/**
 * Script/style bodies are copied as authored but re-indented to column zero:
 * tabs become two spaces, wholly blank edge lines drop, and the common
 * indent of the remaining lines is removed so nested markup lines up.
 */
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
  // Text carries data blobs too (a scope line is one text node): elide
  // the same way attributes do. Copy stays exact.
  if (node.kind === "text" || node.kind === "raw") return node.text;
  const pad = FORMAT_INDENT.repeat(depth);
  const open = formatOpenTag(node.tag, node.attrs, depth);
  if (node.raw !== undefined) {
    const lower = node.tag.toLowerCase();
    if (lower === "script" || lower === "style") {
      const body = dedentBlock(node.raw);
      return body === ""
        ? `${pad}${open}></${node.tag}>`
        : `${pad}${open}>\n${body}\n${pad}</${node.tag}>`;
    }
    return `${pad}${open}>${node.raw}</${node.tag}>`;
  }
  const close = node.selfClose ? "/>" : `</${node.tag}>`;
  if (node.children.length === 0) {
    if (node.selfClose) return `${pad}${open} />`;
    return VOID_TAGS[node.tag.toLowerCase()] === true
      ? `${pad}${open}>`
      : `${pad}${open}></${node.tag}>`;
  }
  // Text that spells anything keeps its element on one line: breaking
  // `Press <kbd>Enter</kbd> to submit.` across four lines would put the
  // formatter's indentation INSIDE the sentence.
  const PROSE_INLINE: Record<string, true> = {
    p: true, h1: true, h2: true, h3: true, h4: true, h5: true, h6: true,
    span: true, a: true, em: true, strong: true, code: true,
    figcaption: true, blockquote: true, dt: true, dd: true,
  };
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

/**
 * Example HTML (or a `.spin` SFC), formatted. Idempotent: formatting what
 * was formatted changes nothing, because it replaces whitespace-only runs
 * and nothing else. Top-level `<script>`/`<style>` sections get a blank line
 * of air around them so the three parts of an SFC read apart.
 */
export function formatExampleHtml(html: string): string {
  // Roots that are only elements break between siblings; a root that spells
  // text keeps its neighbours on the same line, because a newline a
  // formatter adds beside text is text the markup did not have.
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
