import {
  ParseError,
  type ActionUse,
  type Attr as ElementAttr,
  type ComponentIr,
  type Diagnostic,
  type EventBinding,
  type Node,
  type SpreadUse,
  type TextNode,
} from "./ir.ts";
import { matchBrace, skipLiteralOrComment } from "./braces.ts";

// HTML void elements: no closing tag, no children.
export const VOID_TAGS = new Set([
  "area",
  "base",
  "br",
  "col",
  "embed",
  "hr",
  "img",
  "input",
  "link",
  "meta",
  "param",
  "source",
  "track",
  "wbr",
]);

const P_CLOSERS = new Set([
  "address",
  "article",
  "aside",
  "blockquote",
  "details",
  "div",
  "dl",
  "fieldset",
  "figcaption",
  "figure",
  "footer",
  "form",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "header",
  "hgroup",
  "hr",
  "main",
  "menu",
  "nav",
  "ol",
  "p",
  "pre",
  "search",
  "section",
  "table",
  "ul",
]);

const ROW_GROUPS = new Set(["thead", "tbody", "tfoot"]);
const TABLE_CELL_CLOSERS = new Set(["td", "th", "tr", "thead", "tbody", "tfoot"]);

// Optional end tags are closed by the listed start tags; every optional tag
// also closes before an ancestor's closing tag or at EOF.
const OPTIONAL_END_START_CLOSERS: Readonly<Record<string, ReadonlySet<string>>> = {
  li: new Set(["li"]),
  dt: new Set(["dt", "dd"]),
  dd: new Set(["dt", "dd"]),
  p: P_CLOSERS,
  rt: new Set(["rt", "rp"]),
  rp: new Set(["rt", "rp"]),
  option: new Set(["option", "optgroup"]),
  optgroup: new Set(["optgroup"]),
  colgroup: new Set(["colgroup", "thead", "tbody", "tfoot", "tr"]),
  thead: ROW_GROUPS,
  tbody: ROW_GROUPS,
  tfoot: ROW_GROUPS,
  tr: new Set(["tr", "thead", "tbody", "tfoot"]),
  td: TABLE_CELL_CLOSERS,
  th: TABLE_CELL_CLOSERS,
  head: new Set(["body"]),
  html: new Set(),
  body: new Set(),
};

const OPTIONAL_END_TAGS: ReadonlySet<string> = new Set(Object.keys(OPTIONAL_END_START_CLOSERS));

function closesOnStart(tag: string, next: string): boolean {
  return OPTIONAL_END_START_CLOSERS[tag]?.has(next) ?? false;
}

function peekOpenTagName(p: Parser): string | undefined {
  if (p.src[p.pos] !== "<" || p.src[p.pos + 1] === "/" || p.src[p.pos + 1] === "!") {
    return undefined;
  }
  let at = p.pos + 1;
  if (at >= p.src.length || !/[A-Za-z]/.test(p.src[at]!)) return undefined;
  const start = at;
  while (at < p.src.length && /[A-Za-z0-9\-._:]/.test(p.src[at]!)) at++;
  return p.src.slice(start, at).toLowerCase();
}

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  times: "\u00d7",
  mdash: "\u2014",
  ndash: "\u2013",
  hellip: "\u2026",
  copy: "\u00a9",
};

function decodeEntities(seg: string): string {
  if (!seg.includes("&")) return seg;
  return seg.replace(/&(#[xX]?[0-9a-fA-F]+|[a-zA-Z][a-zA-Z0-9]*);/g, (m, body: string) => {
    if (body[0] === "#") {
      const isHex = body[1] === "x" || body[1] === "X";
      const code = parseInt(body.slice(isHex ? 2 : 1), isHex ? 16 : 10);
      if (Number.isNaN(code) || code < 0 || code > 0x10ffff) return m;
      try {
        return String.fromCodePoint(code);
      } catch {
        return m;
      }
    }
    return NAMED_ENTITIES[body] ?? m;
  });
}

interface Parser {
  src: string;
  pos: number;
  errors: Diagnostic[];
}

const span = (start: number, end: number) => ({ start, end });

function fail(p: Parser, code: string, message: string, start: number, end: number): void {
  p.errors.push({ code, message, span: span(start, end) });
}

function skipWs(p: Parser): void {
  while (p.pos < p.src.length && /\s/.test(p.src[p.pos]!)) p.pos++;
}

function readTagName(p: Parser): string {
  const start = p.pos;
  while (p.pos < p.src.length && /[A-Za-z0-9\-._:]/.test(p.src[p.pos]!)) p.pos++;
  return p.src.slice(start, p.pos);
}

function readAttrValue(p: Parser): { value: string; start: number; end: number } {
  const quote = p.src[p.pos];
  if (quote === '"' || quote === "'") {
    p.pos++;
    const start = p.pos;
    let value = "";
    for (;;) {
      // An unterminated quote ends at EOF: the value runs to the end.
      if (p.pos >= p.src.length) break;
      const ch = p.src[p.pos]!;
      if (ch === quote) {
        p.pos++;
        break;
      }
      if (ch === "{") {
        const close = matchBrace(p.src, p.pos, p.src.length);
        value += p.src.slice(p.pos, close + 1);
        p.pos = close + 1;
        continue;
      }
      value += ch;
      p.pos++;
    }
    return { value, start, end: p.pos };
  }
  const start = p.pos;
  if (p.src[p.pos] === "{") {
    const close = matchBrace(p.src, p.pos, p.src.length);
    const value = p.src.slice(p.pos, close + 1);
    p.pos = close + 1;
    return { value, start, end: p.pos };
  }
  while (p.pos < p.src.length && !/[\s/>]/.test(p.src[p.pos]!)) p.pos++;
  return { value: p.src.slice(start, p.pos), start, end: p.pos };
}

function attrValue(raw: string, start: number, end: number) {
  const t = raw.trim();
  if (t.startsWith("{") && t.endsWith("}")) {
    return {
      kind: "expr" as const,
      expr: t.slice(1, -1).trim(),
      span: span(start, end),
    };
  }
  return { kind: "static" as const, value: raw };
}


function parseText(p: Parser): Node {
  const start = p.pos;
  let depth = 0;
  while (p.pos < p.src.length) {
    const ch = p.src[p.pos]!;
    if (depth > 0) {
      const next = skipLiteralOrComment(p.src, p.pos, p.src.length);
      if (next !== p.pos) {
        p.pos = next;
        continue;
      }
    }
    if (ch === "<") break;
    if (ch === "{") depth++;
    else if (ch === "}" && depth > 0) depth--;
    p.pos++;
  }
  const raw = p.src.slice(start, p.pos);
  const mixed: TextNode["parts"][number][] = [];
  let last = 0;
  let i = 0;
  while (i < raw.length) {
    const open = raw.indexOf("{", i);
    if (open === -1) break;
    const close = matchBrace(raw, open, raw.length);
    if (close >= raw.length) break;
    if (open > last) {
      mixed.push({ kind: "static", value: decodeEntities(raw.slice(last, open)) });
    }
    mixed.push({
      kind: "expr",
      expr: raw.slice(open + 1, close).trim(),
      span: span(start + open, start + close + 1),
    });
    last = close + 1;
    i = close + 1;
  }
  if (last < raw.length) {
    mixed.push({ kind: "static", value: decodeEntities(raw.slice(last)) });
  }
  return { kind: "text", parts: mixed, span: span(start, p.pos) };
}

function parseElement(p: Parser): Node {
  const start = p.pos;
  p.pos++;
  if (p.src[p.pos] === "/") {
    fail(p, "stray-close", "closing tag without an opener", start, p.pos + 1);
    while (p.pos < p.src.length && p.src[p.pos] !== ">") p.pos++;
    p.pos++;
    return { kind: "text", parts: [], span: span(start, p.pos) };
  }
  const tag = readTagName(p);
  const attrs: ElementAttr[] = [];
  const events: EventBinding[] = [];
  const actions: ActionUse[] = [];
  const spreads: SpreadUse[] = [];
  for (;;) {
    skipWs(p);
    if (p.pos >= p.src.length) break;
    const aStart = p.pos;
    const ch = p.src[p.pos];
    if (ch === ">") {
      p.pos++;
      break;
    }
    if (ch === "/" && p.src[p.pos + 1] === ">") {
      p.pos += 2;
      return finishElement(p, tag, attrs, events, actions, spreads, [], start, p.pos);
    }
    if (ch === "/") {
      // Stray `/` (not `/>`): drop it, or the name reader stalls on it.
      fail(p, "stray-slash", "a `/` that closes nothing is dropped", p.pos, p.pos + 1);
      p.pos++;
      continue;
    }
    let name = "";
    if (p.src[p.pos] === "{" && p.src.slice(p.pos, p.pos + 4) === "{...") {
      // Spread runs to its balanced close — it nests `{}` and spaces.
      let depth = 0;
      let quote: string | undefined;
      while (p.pos < p.src.length) {
        const c = p.src[p.pos]!;
        if (quote !== undefined) {
          if (c === "\\" && p.pos + 1 < p.src.length) {
            name += p.src.slice(p.pos, p.pos + 2);
            p.pos += 2;
            continue;
          }
          name += c;
          if (c === quote) quote = undefined;
        } else if (c === '"' || c === "'" || c === "`") {
          quote = c;
          name += c;
        } else if (c === "{") {
          depth++;
          name += c;
        } else if (c === "}") {
          depth--;
          name += c;
          if (depth === 0) {
            p.pos++;
            break;
          }
        } else {
          name += c;
        }
        p.pos++;
      }
    } else {
      while (p.pos < p.src.length && !/[\s=/>]/.test(p.src[p.pos]!)) {
        name += p.src[p.pos];
        p.pos++;
      }
    }
    skipWs(p);
    let raw = "";
    let vStart = p.pos;
    let vEnd = p.pos;
    if (p.src[p.pos] === "=") {
      p.pos++;
      skipWs(p);
      const v = readAttrValue(p);
      raw = v.value;
      vStart = v.start;
      vEnd = v.end;
    }
    const aSpan = span(aStart, p.pos);
    if (name.startsWith("{...") && name.endsWith("}")) {
      spreads.push({ expr: name.slice(4, -1).trim(), span: aSpan });
    } else if (name.startsWith("on:")) {
      const body = raw.trim();
      const handler = body.startsWith("{") && body.endsWith("}") ? body.slice(1, -1).trim() : body;
      events.push({ event: name.slice(3), handler, span: aSpan });
    } else if (name.startsWith("use:")) {
      const body = raw.trim();
      const param = body.startsWith("{") && body.endsWith("}")
        ? body.slice(1, -1).trim()
        : body.length > 0
        ? JSON.stringify(body)
        : undefined;
      actions.push({ name: name.slice(4), param, span: aSpan });
    } else {
      attrs.push({ name, value: attrValue(raw, vStart, vEnd), span: aSpan });
    }
  }
  if (VOID_TAGS.has(tag.toLowerCase())) {
    return finishElement(p, tag, attrs, events, actions, spreads, [], start, p.pos);
  }
  if (tag === "template") {
    return parseTemplate(p, attrs, events, actions, start);
  }
  const lowerTag = tag.toLowerCase();
  const optionalEnd = OPTIONAL_END_TAGS.has(lowerTag);
  const children: Node[] = [];
  for (;;) {
    skipWs(p);
    if (p.pos >= p.src.length) {
      if (!optionalEnd) fail(p, "unclosed", `element <${tag}> is never closed`, start, p.pos);
      break;
    }
    if (p.src[p.pos] === "<" && p.src[p.pos + 1] === "/") {
      const closeStart = p.pos;
      p.pos += 2;
      const close = readTagName(p);
      skipWs(p);
      if (p.src[p.pos] === ">") p.pos++;
      if (close !== tag) {
        if (optionalEnd) {
          p.pos = closeStart;
          break;
        }
        fail(p, "mismatch", `expected </${tag}> but found </${close}>`, start, p.pos);
      }
      break;
    }
    if (p.src[p.pos] === "<") {
      const next = peekOpenTagName(p);
      if (next !== undefined && closesOnStart(lowerTag, next)) break;
      children.push(parseElement(p));
    } else {
      const t = parseText(p);
      if (t.kind === "text" && t.parts.length > 0) children.push(t);
    }
  }
  return finishElement(p, tag, attrs, events, actions, spreads, children, start, p.pos);
}

function finishElement(
  p: Parser,
  tag: string,
  attrs: ElementAttr[],
  events: EventBinding[],
  actions: ActionUse[],
  spreads: SpreadUse[],
  children: Node[],
  start: number,
  end: number,
): Node {
  // `show={expr}` is structural, not an attribute: it never reaches the DOM.
  const at = attrs.findIndex((a) => a.name === "show");
  let show: string | undefined;
  if (at !== -1) {
    const found = attrs[at]!;
    if (found.value.kind !== "expr") {
      fail(p, "show-static", "`show` needs an expression: show={cond}", found.span.start, found.span.end);
    } else {
      show = found.value.expr;
    }
    attrs.splice(at, 1);
  }
  return { kind: "element", tag, attrs, events, actions, spreads, children, ...(show !== undefined ? { show } : {}), span: span(start, end) };
}

function templateAttr(attrs: ElementAttr[], name: string): string | undefined {
  const found = attrs.find((a) => a.name === name);
  if (!found) return undefined;
  const v = found.value;
  if (v.kind === "static") return v.value;
  return `{${v.expr}}`;
}

function parseTemplate(
  p: Parser,
  attrs: ElementAttr[],
  events: EventBinding[],
  actions: ActionUse[],
  start: number,
): Node {
  void events;
  void actions;
  const rawFor = templateAttr(attrs, "for");
  const rawAs = templateAttr(attrs, "as");
  const rawKey = templateAttr(attrs, "key");
  if (rawFor === undefined) {
    fail(p, "template-for", "<template> needs a for={items} attribute", start, p.pos);
  }
  const source = rawFor !== undefined && rawFor.startsWith("{") && rawFor.endsWith("}")
    ? rawFor.slice(1, -1).trim()
    : (rawFor ?? "");
  const binding = rawAs !== undefined && rawAs.startsWith("{") && rawAs.endsWith("}")
    ? rawAs.slice(1, -1).trim()
    : (rawAs ?? "item");
  const key = rawKey !== undefined && rawKey.startsWith("{") && rawKey.endsWith("}")
    ? rawKey.slice(1, -1).trim()
    : rawKey;
  const body: Node[] = [];
  for (;;) {
    skipWs(p);
    if (p.pos >= p.src.length) {
      fail(p, "unclosed", "<template> is never closed", start, p.pos);
      break;
    }
    if (p.src[p.pos] === "<" && p.src[p.pos + 1] === "/") {
      p.pos += 2;
      const close = readTagName(p);
      skipWs(p);
      if (p.src[p.pos] === ">") p.pos++;
      if (close !== "template") {
        fail(p, "mismatch", `expected </template> but found </${close}>`, start, p.pos);
      }
      break;
    }
    if (p.src[p.pos] === "<") {
      body.push(parseElement(p));
    } else {
      const t = parseText(p);
      if (t.kind === "text" && t.parts.length > 0) body.push(t);
    }
  }
  return { kind: "for", source, binding, key, body, span: span(start, p.pos) };
}

export function parse(source: string): ComponentIr {
  const p: Parser = { src: source ?? "", pos: 0, errors: [] };
  const nodes: Node[] = [];
  for (;;) {
    skipWs(p);
    if (p.pos >= p.src.length) break;
    if (p.src[p.pos] === "<") {
      const n = parseElement(p);
      if (n.kind === "text" && n.parts.length === 0) continue;
      nodes.push(n);
    } else {
      const t = parseText(p);
      if (t.kind === "text" && t.parts.length > 0) nodes.push(t);
    }
  }
  if (p.errors.length > 0) throw new ParseError(p.errors);
  return { nodes };
}
