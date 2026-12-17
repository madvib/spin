import type { ComponentIr, Node } from "@spinjs/spinnaret/markup";

export interface EmitDiagnostic {
  readonly name: string;
  readonly expression: string;
}

export interface EmitOutput {
  readonly js: string;
  readonly bindings: number;
  readonly diagnostics: readonly EmitDiagnostic[];
}

const KEYWORDS = new Set([
  "true",
  "false",
  "null",
  "undefined",
  "this",
  "typeof",
  "void",
  "new",
  "in",
  "instanceof",
  "return",
  "const",
  "let",
  "var",
  "if",
  "else",
  "for",
  "while",
  "do",
  "switch",
  "case",
  "break",
  "continue",
  "debugger",
  "with",
  "enum",
  "static",
  "function",
  "async",
  "await",
  "try",
  "catch",
  "finally",
  "throw",
  "class",
  "extends",
  "super",
  "import",
  "export",
  "default",
  "delete",
  "yield",
  "as",
  "satisfies",
  "keyof",
  "readonly",
  "infer",
  "asserts",
  "of",
  "from",
  "declare",
  "abstract",
  "implements",
  "private",
  "protected",
  "public",
  "override",
]);
const GLOBALS = new Set([
  "Number",
  "BigInt",
  "String",
  "Boolean",
  "Symbol",
  "Math",
  "JSON",
  "Object",
  "Array",
  "Date",
  "RegExp",
  "Map",
  "Set",
  "WeakMap",
  "WeakSet",
  "Intl",
  "parseInt",
  "parseFloat",
  "isNaN",
  "isFinite",
  "decodeURI",
  "encodeURI",
  "decodeURIComponent",
  "encodeURIComponent",
  "Infinity",
  "NaN",
]);

const escapeRe = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const IDENT_RE = /^[A-Za-z_$][A-Za-z0-9_$]*$/;

const REGEX_PRECEDERS = new Set([
  "", "(", "[", "{", ",", ";", ":", "=", "!", "?", "&", "|", "+", "-", "*", "%", "^", "~", "<", ">",
]);
const REGEX_KEYWORDS = new Set([
  "return", "throw", "case", "typeof", "void", "delete", "in", "instanceof", "new", "of", "await", "yield",
]);

/** Whether a `/` at this point starts a regex literal rather than division. */
function regexCanStart(text: string): boolean {
  let i = text.length - 1;
  while (i >= 0 && /\s/.test(text[i]!)) i--;
  if (i < 0) return true;
  const ch = text[i]!;
  if (REGEX_PRECEDERS.has(ch)) return true;
  if (/[A-Za-z0-9_$]/.test(ch)) {
    let start = i;
    while (start > 0 && /[A-Za-z0-9_$]/.test(text[start - 1]!)) start--;
    return REGEX_KEYWORDS.has(text.slice(start, i + 1));
  }
  return false;
}

/** Read a `/.../flags` literal at `i`; returns the end offset without a newline. */
function regexLiteralEnd(expr: string, start: number): number {
  let i = start + 1;
  let inClass = false;
  while (i < expr.length) {
    const ch = expr[i]!;
    if (ch === "\\") {
      i += 2;
      continue;
    }
    if (ch === "\n") return i;
    if (ch === "[") inClass = true;
    else if (ch === "]") inClass = false;
    else if (ch === "/" && !inClass) {
      i += 1;
      while (i < expr.length && /[a-z]/i.test(expr[i]!)) i += 1;
      return i;
    }
    i += 1;
  }
  return i;
}

/** Map expression code without rewriting literals or comments. */
function mapCode(expr: string, fn: (code: string) => string): string {
  let i = 0;
  const n = expr.length;
  let chunk = "";
  let out = "";
  const flush = (): void => {
    if (chunk !== "") out += fn(chunk);
    chunk = "";
  };
  const readQuoted = (quote: string): string => {
    let j = i + 1;
    while (j < n) {
      if (expr[j] === "\\") {
        j += 2;
        continue;
      }
      if (expr[j] === quote) {
        j += 1;
        break;
      }
      j += 1;
    }
    const text = expr.slice(i, j);
    i = j;
    return text;
  };
  const readTemplate = (): string => {
    let s = "`";
    i += 1;
    while (i < n) {
      const t = expr[i]!;
      if (t === "\\") {
        s += expr.slice(i, i + 2);
        i += 2;
        continue;
      }
      if (t === "`") {
        s += "`";
        i += 1;
        break;
      }
      if (t === "$" && expr[i + 1] === "{") {
        s += "${";
        i += 2;
        let depth = 1;
        let inner = "";
        while (i < n && depth > 0) {
          const k = expr[i]!;
          if (k === "'" || k === '"') {
            inner += readQuoted(k);
            continue;
          }
          if (k === "`") {
            inner += readTemplate();
            continue;
          }
          if (k === "/" && expr[i + 1] !== "/" && expr[i + 1] !== "*" && regexCanStart(inner)) {
            const end = regexLiteralEnd(expr, i);
            inner += expr.slice(i, end);
            i = end;
            continue;
          }
          if (k === "/" && expr[i + 1] === "/") {
            const start = i;
            while (i < n && expr[i] !== "\n") i += 1;
            inner += expr.slice(start, i);
            continue;
          }
          if (k === "/" && expr[i + 1] === "*") {
            const end = expr.indexOf("*/", i + 2);
            const stop = end === -1 ? n : end + 2;
            inner += expr.slice(i, stop);
            i = stop;
            continue;
          }
          if (k === "{") depth += 1;
          if (k === "}") {
            depth -= 1;
            if (depth === 0) {
              i += 1;
              break;
            }
          }
          inner += k;
          i += 1;
        }
        s += mapCode(inner, fn);
        s += "}";
        continue;
      }
      s += t;
      i += 1;
    }
    return s;
  };
  while (i < n) {
    const c = expr[i]!;
    if (c === "'" || c === '"') {
      flush();
      out += readQuoted(c);
      continue;
    }
    if (c === "`") {
      flush();
      out += readTemplate();
      continue;
    }
    if (
      c === "/" && expr[i + 1] !== "/" && expr[i + 1] !== "*" &&
      regexCanStart(out + chunk)
    ) {
      flush();
      const end = regexLiteralEnd(expr, i);
      out += expr.slice(i, end);
      i = end;
      continue;
    }
    if (c === "/" && expr[i + 1] === "/") {
      flush();
      const start = i;
      while (i < n && expr[i] !== "\n") i += 1;
      out += expr.slice(start, i);
      continue;
    }
    if (c === "/" && expr[i + 1] === "*") {
      flush();
      const end = expr.indexOf("*/", i + 2);
      const stop = end === -1 ? n : end + 2;
      out += expr.slice(i, stop);
      i = stop;
      continue;
    }
    chunk += c;
    i += 1;
  }
  flush();
  return out;
}

interface CodeSpan {
  readonly start: number;
  readonly end: number;
}

function inSpan(spans: readonly CodeSpan[], index: number): boolean {
  return spans.some((span) => index >= span.start && index < span.end);
}

function splitTopLevel(text: string, separator = ","): string[] {
  const out: string[] = [];
  let start = 0;
  let depth = 0;
  let angle = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]!;
    if (ch === "(" || ch === "[" || ch === "{") depth++;
    else if (ch === ")" || ch === "]" || ch === "}") depth = Math.max(0, depth - 1);
    else if (ch === "<") angle++;
    else if (ch === ">" && angle > 0) angle--;
    if (ch === separator && depth === 0 && angle === 0) {
      out.push(text.slice(start, i));
      start = i + 1;
    }
  }
  out.push(text.slice(start));
  return out;
}

function topLevelIndex(text: string, needle: string): number {
  let depth = 0;
  let angle = 0;
  for (let i = 0; i <= text.length - needle.length; i++) {
    const ch = text[i]!;
    if (ch === "(" || ch === "[" || ch === "{") depth++;
    else if (ch === ")" || ch === "]" || ch === "}") depth = Math.max(0, depth - 1);
    else if (ch === "<") angle++;
    else if (ch === ">" && angle > 0) angle--;
    if (depth === 0 && angle === 0 && text.startsWith(needle, i)) {
      if (needle === "=" && (text[i + 1] === "=" || text[i + 1] === ">")) continue;
      return i;
    }
  }
  return -1;
}

function bindingIdentifiers(pattern: string, out: Set<string>): void {
  let text = pattern.trim();
  if (text === "") return;
  if (text.startsWith("...")) text = text.slice(3).trim();
  const eq = topLevelIndex(text, "=");
  if (eq >= 0) text = text.slice(0, eq).trim();
  const colon = topLevelIndex(text, ":");
  if (colon >= 0) text = text.slice(0, colon).trim();
  if (text.endsWith("?")) text = text.slice(0, -1).trim();
  if (text.startsWith("{") && text.endsWith("}")) {
    for (const part of splitTopLevel(text.slice(1, -1))) {
      const entry = part.trim();
      if (entry === "") continue;
      if (entry.startsWith("...")) {
        bindingIdentifiers(entry, out);
        continue;
      }
      const at = topLevelIndex(entry, ":");
      if (at >= 0) bindingIdentifiers(entry.slice(at + 1), out);
      else bindingIdentifiers(entry, out);
    }
    return;
  }
  if (text.startsWith("[") && text.endsWith("]")) {
    for (const part of splitTopLevel(text.slice(1, -1))) {
      if (part.trim() !== "") bindingIdentifiers(part, out);
    }
    return;
  }
  if (IDENT_RE.test(text)) out.add(text);
}

function parameterNames(list: string): string[] {
  const out = new Set<string>();
  for (const part of splitTopLevel(list)) {
    if (part.trim() === "") continue;
    bindingIdentifiers(part, out);
  }
  return [...out];
}

function arrowParameterRange(
  code: string,
  arrowIndex: number,
): { readonly start: number; readonly end: number; readonly params: string } | null {
  let i = arrowIndex - 1;
  while (i >= 0 && /\s/.test(code[i]!)) i--;
  if (i < 0) return null;
  if (code[i] === ")") {
    let depth = 0;
    let j = i;
    for (; j >= 0; j--) {
      const ch = code[j]!;
      if (ch === ")") depth++;
      else if (ch === "(") {
        depth--;
        if (depth === 0) break;
      }
    }
    if (j < 0) return null;
    return { start: j, end: i + 1, params: code.slice(j + 1, i) };
  }
  if (/[A-Za-z0-9_$]/.test(code[i]!)) {
    let j = i;
    while (j >= 0 && /[A-Za-z0-9_$]/.test(code[j]!)) j--;
    return { start: j + 1, end: i + 1, params: code.slice(j + 1, i + 1) };
  }
  return null;
}

function collectArrowParams(code: string): { readonly names: string[]; readonly spans: CodeSpan[] } {
  const names = new Set<string>();
  const spans: CodeSpan[] = [];
  let at = 0;
  while ((at = code.indexOf("=>", at)) !== -1) {
    const range = arrowParameterRange(code, at);
    if (range !== null) {
      spans.push({ start: range.start, end: range.end });
      for (const name of parameterNames(range.params)) names.add(name);
    }
    at += 2;
  }
  return { names: [...names], spans };
}

function skipTypeExpression(code: string, from: number): number {
  let paren = 0;
  let bracket = 0;
  let brace = 0;
  let angle = 0;
  let i = from;
  while (i < code.length) {
    const ch = code[i]!;
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (paren === 0 && bracket === 0 && brace === 0 && angle === 0) {
      if (",;)]}".includes(ch)) return i;
      if (ch === "=" || ch === "+" || ch === "-" || ch === "*" || ch === "/" ||
        ch === "%" || ch === "^" || ch === "~" || ch === "!" || ch === "?" || ch === ":" ||
        ch === ">") return i;
      if ((ch === "&" && code[i + 1] === "&") || (ch === "|" && code[i + 1] === "|") ||
        (ch === "?" && code[i + 1] === "?")) return i;
    }
    if (ch === "(") paren++;
    else if (ch === ")") paren = Math.max(0, paren - 1);
    else if (ch === "[") bracket++;
    else if (ch === "]") bracket = Math.max(0, bracket - 1);
    else if (ch === "{") brace++;
    else if (ch === "}") brace = Math.max(0, brace - 1);
    else if (ch === "<") angle++;
    else if (ch === ">" && angle > 0) angle--;
    i++;
  }
  return i;
}

function typeAssertionSpans(code: string): CodeSpan[] {
  const spans: CodeSpan[] = [];
  const re = /\b(as|satisfies)\b/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(code)) !== null) {
    const before = code.slice(0, match.index);
    const after = code.slice(match.index + match[0].length);
    if (/[{,]\s*$/.test(before) && /^\s*:/.test(after)) continue;
    if (match.index > 0 && code[match.index - 1] === ".") continue;
    const start = match.index + match[0].length;
    spans.push({ start, end: skipTypeExpression(code, start) });
  }
  return spans;
}

function freeNames(expr: string, bound: Set<string>, script: ReadonlySet<string>): string[] {
  const found = new Set<string>();
  const arrowBound = new Set<string>();
  mapCode(expr, (code) => {
    const arrows = collectArrowParams(code);
    for (const name of arrows.names) arrowBound.add(name);
    const skip = [...arrows.spans, ...typeAssertionSpans(code)];
    const re = /[A-Za-z_$][A-Za-z0-9_$]*/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(code)) !== null) {
      if (inSpan(skip, m.index)) continue;
      const name = m[0]!;
      if (m.index > 0 && code[m.index - 1] === ".") continue;
      const behind = code.slice(0, m.index);
      const ahead = code.slice(m.index + name.length);
      if (/[{,]\s*$/.test(behind) && /^\s*:/.test(ahead)) continue;
      if (KEYWORDS.has(name)) continue;
      if (bound.has(name)) continue;
      if (GLOBALS.has(name) && !script.has(name)) continue;
      found.add(name);
    }
    return code;
  });
  for (const param of arrowBound) found.delete(param);
  return [...found];
}

function handlerParams(handler: string): string[] {
  const at = handler.indexOf("=>");
  if (at < 0) return [];
  const range = arrowParameterRange(handler, at);
  return range === null ? [] : parameterNames(range.params);
}

/** Rename one identifier outside literals, keeping object keys intact. */
function renameIdent(expr: string, from: string, to: string): string {
  if (!expr || !IDENT_RE.test(from ?? "")) return expr ?? "";
  const re = new RegExp(`(?<![A-Za-z0-9_$.])${escapeRe(from)}(?![A-Za-z0-9_$])`, "g");
  return mapCode(expr, (code) =>
    code.replace(re, (match, offset: number, str: string) => {
      const behind = str.slice(0, offset);
      const ahead = str.slice(offset + match.length);
      if (/[{,]\s*$/.test(behind) && /^\s*:/.test(ahead)) return match;
      return to;
    }),
  );
}

function scopeExpr(expr: string, bound: Set<string>, script: ReadonlySet<string>): string {
  if (!expr) return expr ?? "";
  const names = freeNames(expr, bound, script);
  if (names.length === 0) return expr;
  const targets = new Set(names);
  return mapCode(expr, (code) => {
    const arrows = collectArrowParams(code);
    const skip = [...arrows.spans, ...typeAssertionSpans(code)];
    const re = /[A-Za-z_$][A-Za-z0-9_$]*/g;
    let out = "";
    let last = 0;
    let m: RegExpExecArray | null;
    while ((m = re.exec(code)) !== null) {
      if (inSpan(skip, m.index)) continue;
      const name = m[0]!;
      if (!targets.has(name)) continue;
      if (m.index > 0 && code[m.index - 1] === ".") continue;
      const behind = code.slice(0, m.index);
      const ahead = code.slice(m.index + name.length);
      if (/[{,]\s*$/.test(behind) && /^\s*:/.test(ahead)) continue;
      out += code.slice(last, m.index);
      if (/[{,]\s*$/.test(behind) && /^\s*[,}]/.test(ahead)) {
        out += `${name}: values.${name}`;
      } else {
        out += `values.${name}`;
      }
      last = m.index + name.length;
    }
    return out + code.slice(last);
  });
}

const pad = (depth: number): string => "  ".repeat(depth);

export function emit(ir: ComponentIr, scriptBindings: readonly string[] = []): EmitOutput {
  let bindings = 0;
  let seq = 0;
  const wired = new Set(scriptBindings);
  const diagnostics: EmitDiagnostic[] = [];
  const seenDiagnostics = new Set<string>();
  const scope = (expr: string, bound: Set<string>): string => {
    for (const name of freeNames(expr, bound, wired)) {
      if (wired.has(name) || GLOBALS.has(name)) continue;
      const key = `${name}\u0000${expr}`;
      if (seenDiagnostics.has(key)) continue;
      seenDiagnostics.add(key);
      diagnostics.push({ name, expression: expr });
    }
    return scopeExpr(expr, bound, wired);
  };

  const emitNodes = (
    nodes: readonly Node[],
    depth: number,
    host: string,
    parts = "parts",
    bound: Set<string> = new Set(),
  ): string[] => {
    const out: string[] = [];
    for (const node of nodes ?? []) {
      if (!node) continue;
      if (node.kind === "text") {
        const hasExpr = (node.parts ?? []).some((part) => part?.kind === "expr");
        if (!hasExpr) {
          const text = (node.parts ?? []).map((part) =>
            part.kind === "static" ? part.value : ""
          ).join("");
          if (text.length === 0) continue;
          out.push(
            `${pad(depth)}{ const t = document.createTextNode(${
              JSON.stringify(text)
            }); ${host}.appendChild(t); }`,
          );
        } else {
          bindings++;
          const id = `t${seq++}`;
          const reads = node.parts.map((part) => {
            if (part.kind === "static") return JSON.stringify(part.value);
            return `String((${scope(part.expr, bound)}) ?? "")`;
          }).join(" + ");
          out.push(
            `${
              pad(depth)
            }{ const ${id} = document.createTextNode(""); const ${id}Fresh = signal(0); effect(() => { ${id}Fresh(); ${id}.data = (${reads}); }); ${parts}.push(() => ${id}Fresh(${id}Fresh() + 1)); ${host}.appendChild(${id}); }`,
          );
        }
        continue;
      }
      if (node.kind === "for") {
        bindings++;
        const id = `l${seq++}`;
        const keyScope = new Set([...bound, node.binding, "item", "i"]);
        const withRow = new Set([...bound, node.binding, "item", "i"]);
        const key = node.key !== undefined
          ? `(item, i) => (${renameIdent(scope(node.key, keyScope), node.binding, "item")})`
          : `(_item, i) => i`;
        out.push(
          `${
            pad(depth)
          }{ const ${id} = document.createComment("for"); ${host}.appendChild(${id});`,
        );
        out.push(`${pad(depth + 1)}const view${id} = bindFor({ anchor: ${id},`);
        out.push(
          `${pad(depth + 2)}items: () => ((${
            scope(node.source, bound)
          }) ?? []),`,
        );
        out.push(`${pad(depth + 2)}key: ${key},`);
        out.push(`${pad(depth + 2)}render: (item, i) => {`);
        // Rebindable: `update` repoints the binding before re-running row effects.
        out.push(`${pad(depth + 3)}let ${node.binding} = item;`);
        out.push(`${pad(depth + 3)}const rowParts = [];`);
        out.push(
          `${pad(depth + 3)}const frag = document.createDocumentFragment();`,
        );
        for (
          const line of emitNodes(
            node.body ?? [],
            depth + 3,
            "frag",
            "rowParts",
            withRow,
          )
        ) out.push(line);
        out.push(
          `${
            pad(depth + 3)
          }return { nodes: [...frag.childNodes], update(item) { ${node.binding} = item; for (const u of rowParts) u(); } };`,
        );
        out.push(`${pad(depth + 2)}}});`);
        out.push(`${pad(depth)}}`);
        continue;
      }
      if (node.tag === "slot") {
        // placeSlot moves (never clones) the named assigned group; own children are fallback.
        const nameAttr = (node.attrs ?? []).find((a) => a.name === "name");
        const nameExpr = nameAttr?.value === undefined
          ? `""`
          : nameAttr.value.kind === "static"
          ? JSON.stringify(nameAttr.value.value)
          : `String((${scope(nameAttr.value.expr, bound)}) ?? "")`;
        const anchor = `s${seq++}`;
        const fragId = `sf${seq++}`;
        const fb = `f${seq++}`;
        out.push(
          `${
            pad(depth)
          }{ const ${anchor} = document.createComment("slot"); ${host}.appendChild(${anchor});`,
        );
        out.push(
          `${
            pad(depth + 1)
          }const ${fragId} = document.createDocumentFragment();`,
        );
        for (
          const line of emitNodes(
            node.children,
            depth + 1,
            fragId,
            parts,
            bound,
          )
        ) out.push(line);
        out.push(`${pad(depth + 1)}const ${fb} = [...${fragId}.childNodes];`);
        out.push(
          `${
            pad(depth + 1)
          }${parts}.push(() => placeSlot(${host}, ${anchor}, (values["@@slots"] || new Map()).get(${
            nameExpr
          }), ${fb}));`,
        );
        out.push(`${pad(depth)}}`);
        continue;
      }
      const el = `e${seq++}`;
      // `show={expr}` mounts through bindIf only while the expression holds.
      const showTest = node.kind === "element" && node.show !== undefined
        ? `() => ((${scope(node.show, bound)}) ? 0 : 1)`
        : undefined;
      // Branch-local frag/parts: named once, threaded through the subtree.
      const bid = showTest !== undefined ? `b${seq++}` : undefined;
      if (showTest !== undefined) {
        bindings++;
        const aid = `a${seq++}`;
        out.push(
          `${
            pad(depth)
          }{ const ${aid} = document.createComment("show"); ${host}.appendChild(${aid});`,
        );
        out.push(
          `${
            pad(depth + 1)
          }bindIf({ anchor: ${aid}, test: ${showTest}, branches: [() => {`,
        );
        out.push(
          `${pad(depth + 2)}const ${bid}f = document.createDocumentFragment();`,
        );
        out.push(`${pad(depth + 2)}const ${bid}p = [];`);
      }
      const iDepth = showTest !== undefined ? depth + 2 : depth;
      const iParts = bid !== undefined ? `${bid}p` : parts;
      // The SVG namespace inherits down from an `svg` ancestor (`@@svg` in bound).
      const inSvg = node.tag === "svg" || (bound as Set<string>).has("@@svg");
      if (node.tag === "host") {
        out.push(`${pad(iDepth)}{ const ${el} = _host;`);
      } else if (inSvg) {
        out.push(
          `${
            pad(iDepth)
          }{ const ${el} = document.createElementNS("http://www.w3.org/2000/svg", ${
            JSON.stringify(node.tag)
          });`,
        );
      } else {
        out.push(
          `${pad(iDepth)}{ const ${el} = document.createElement(${
            JSON.stringify(node.tag)
          });`,
        );
      }
      for (const attr of node.attrs ?? []) {
        const av = attr?.value ?? { kind: "static" as const, value: "" };
        if (av.kind === "static") {
          out.push(
            `${pad(iDepth + 1)}${el}.setAttribute(${
              JSON.stringify(attr.name)
            }, ${JSON.stringify(av.value)});`,
          );
        } else {
          bindings++;
          // A class attribute takes a LIST: the classes are the strings,
          // the conditions are the objects' keys. The merge is ours.
          const merge =
            attr.name === "class" && /^\s*[[{]/.test(av.expr ?? "")
              ? "classOf("
              : "";
          const close = merge === "" ? "" : ")";
          out.push(
            `${pad(iDepth + 1)}bindAttr(${el}, ${
              JSON.stringify(attr.name)
            }, () => (${merge}${scope(av.expr, bound)}${close}));`,
          );
        }
      }
      for (const ev of node.events ?? []) {
        bindings++;
        const shadowed = new Set([...bound, ...handlerParams(ev.handler)]);
        out.push(
          `${pad(iDepth + 1)}on(${el}, ${
            JSON.stringify(ev.event)
          }, (...args) => (${scope(ev.handler, shadowed)})(...args));`,
        );
      }
      for (const use of node.actions ?? []) {
        bindings++;
        let param = "undefined";
        if (use.param !== undefined) {
          const expr = scope(use.param, bound);
          if (bound.has("i")) {
            const fresh = `${el}Action${seq++}`;
            out.push(`${pad(iDepth + 1)}const ${fresh} = signal(0);`);
            out.push(`${pad(iDepth + 1)}${iParts}.push(() => ${fresh}(${fresh}() + 1));`);
            param = `() => (${fresh}(), (${expr}))`;
          } else {
            param = `() => (${expr})`;
          }
        }
        out.push(
          `${pad(iDepth + 1)}runAction(${el}, actions[${
            JSON.stringify(use.name)
          }], ${param});`,
        );
      }
      for (const spread of node.spreads ?? []) {
        bindings++;
        out.push(
          `${pad(iDepth + 1)}${iParts}.push(bindSpread(${el}, () => (${
            scope(spread.expr, bound)
          })));`,
        );
      }
      const childBound = inSvg ? new Set([...bound, "@@svg"]) : bound;
      for (
        const line of emitNodes(
          node.children,
          iDepth + 1,
          el,
          iParts,
          childBound,
        )
      ) out.push(line);
      if (node.tag !== "host") {
        out.push(
          `${pad(iDepth + 1)}${
            bid !== undefined ? `${bid}f` : host
          }.appendChild(${el});`,
        );
      }
      out.push(`${pad(iDepth)}}`);
      if (showTest !== undefined && bid !== undefined) {
        out.push(`${pad(depth + 2)}for (const u of ${bid}p) u();`);
        out.push(
          `${
            pad(depth + 2)
          }return { nodes: [...${bid}f.childNodes], update() { for (const u of ${bid}p) u(); } };`,
        );
        out.push(`${pad(depth + 1)}}, () => ({ nodes: [], update() {} })]});`);
        out.push(`${pad(depth)}}`);
      }
    }
    return out;
  };

  const inner = emitNodes(ir?.nodes ?? [], 2, "frag", "parts", new Set());
  const js = [
    `import { runAction, on, bindAttr, classOf, bindFor, bindIf, bindSpread, placeSlot, signal, effect } from "@spinjs/spin";`,
    `export function create(actions, values, _host) {`,
    `  const parts = [];`,
    `  const frag = document.createDocumentFragment();`,
    ...inner,
    `  for (const u of parts) u();`,
    `  return { nodes: [...frag.childNodes], update() { for (const u of parts) u(); } };`,
    `}`,
  ].join("\n");
  return { js, bindings, diagnostics };
}
