/** The script block: real TypeScript the checker sees.
 *
 * The script is a module the checker checks — not text the compiler
 * parses for types. The compiler's job is the allowlist: only type and
 * interface declarations, imports, and machine-factory calls survive.
 * Everything else is stripped before the check, and a stripped script
 * that leaves nothing meaningful behind is an empty component, not an
 * error somewhere else.
 *
 *   <script lang="ts">
 *     import { slider } from "../slider.machine.ts";
 *     const ctl = slider({ value: [50] });
 *   </script>
 *
 * The call's semantics are the factory's semantics: called here, fresh
 * instance, caller owns lifecycle. The template references the binding
 * (`ctl.Root()`); the compiler wires it.
 */

import { skipQuoted } from "./braces.ts";

export interface ScriptCall {
  readonly name: string;
  readonly factory: string;
  readonly args: string;
  /** `export const` in the script: the SFC hands this machine's controller to its host. */
  readonly exported?: boolean;
}

export interface ScriptConsume {
  readonly name: string;
  readonly handle: string;
}

/** One declared SFC prop: name, plus its interface type text when known. */
export interface PropFieldDecl {
  readonly name: string;
  readonly type?: string;
}

/** A `const x = props<Props>({...})` declaration: the SFC's own props. */
export interface PropsDecl {
  readonly name: string;
  readonly typeName?: string;
  readonly fields: readonly PropFieldDecl[];
  readonly defaultsSource: string;
}

export interface StrippedScript {
  /** The module text the checker sees. */
  readonly module: string;
  /** The binding names the template may reference. */
  readonly bindings: readonly string[];
  /** The parsed machine-factory calls, including multi-line args. */
  readonly calls: readonly ScriptCall[];
  /** Factory calls from non-controller imports (`ui({...})` bags): plain bindings, never bridged. */
  readonly plainCalls: readonly ScriptCall[];
  /** The `const x = props<Props>({...})` declaration, when present. */
  readonly propsDecl?: PropsDecl;
  /** `consume(handle)` ancestor lookups the template may reference. */
  readonly consumes: readonly ScriptConsume[];
  /** Value import specifiers, wired into template scope. Type imports never are. */
  readonly imports: readonly string[];
  /** What was stripped, for diagnostics. */
  readonly stripped: readonly string[];
}

/** The value names an import statement binds: default, namespace, and named
 *  (aliased to the local name). Type-only imports and specifiers bind none. */
function importNames(statement: string): readonly string[] {
  if (/^\s*import\s+type\b/.test(statement)) return [];
  const from = statement.lastIndexOf(" from ");
  const head = (from < 0 ? statement : statement.slice(0, from)).replace(/^\s*import\s+/, "");
  if (!head.includes("{") && !head.includes("*") && !/^[A-Za-z_$][\w$]*$/.test(head.trim())) return [];
  const out: string[] = [];
  const star = /^\s*\*\s*as\s+([A-Za-z_$][\w$]*)\s*$/.exec(head);
  if (star !== null) return [star[1]!];
  const braced = head.match(/\{([\s\S]*)\}/);
  const named = braced !== null ? braced[1]! : "";
  const rest = braced !== null ? head.slice(0, braced.index) : head;
  const def = /^\s*([A-Za-z_$][\w$]*)\s*,?\s*$/.exec(rest);
  if (def !== null) out.push(def[1]!);
  for (const part of named.split(",")) {
    const spec = part.trim();
    if (spec === "" || spec.startsWith("type ")) continue;
    const local = /^(?:([A-Za-z_$][\w$]*)\s+as\s+)?([A-Za-z_$][\w$]*)$/.exec(spec);
    if (local !== null) out.push(local[2]!);
  }
  return out;
}

const IMPORT_START = /^import(?:\s|\{|\*)/;
const TYPE_START = /^(?:export\s+)?(?:type|interface)\b/;
const MACHINE_CALL_START =
  /^(export\s+)?const\s+([A-Za-z_$][\w$]*)\s*=\s*([A-Za-z_$][\w$]*)\s*\(/;

/** Find the matching `)` for the `(` at `openParen`, skipping strings and comments. */
function matchParen(source: string, openParen: number): number {
  const end = source.length;
  let depth = 0;
  let i = openParen;
  while (i < end) {
    const c = source[i]!;
    if (c === '"' || c === "'" || c === "`") {
      i = skipQuoted(source, i, end);
      continue;
    }
    if (c === "/" && source[i + 1] === "/") {
      const nl = source.indexOf("\n", i + 2);
      i = nl < 0 ? end : nl + 1;
      continue;
    }
    if (c === "/" && source[i + 1] === "*") {
      const close = source.indexOf("*/", i + 2);
      i = close < 0 ? end : close + 2;
      continue;
    }
    if (c === "(") depth += 1;
    else if (c === ")") {
      depth -= 1;
      if (depth === 0) return i;
    }
    i += 1;
  }
  return -1;
}

/** Scan a balanced top-level statement (`import`, `type`, `interface`) to its line end. */
function scanStatementEnd(source: string, start: number): number {
  const end = source.length;
  let depth = 0;
  let i = start;
  while (i < end) {
    const c = source[i]!;
    if (c === '"' || c === "'" || c === "`") {
      i = skipQuoted(source, i, end);
      continue;
    }
    if (c === "/" && source[i + 1] === "/") {
      const nl = source.indexOf("\n", i + 2);
      if (depth === 0) return nl < 0 ? end : nl;
      i = nl < 0 ? end : nl + 1;
      continue;
    }
    if (c === "/" && source[i + 1] === "*") {
      const close = source.indexOf("*/", i + 2);
      i = close < 0 ? end : close + 2;
      continue;
    }
    if (c === "{" || c === "(" || c === "[") depth += 1;
    else if (c === "}" || c === ")" || c === "]") {
      depth = Math.max(0, depth - 1);
    } else if (c === "\n" && depth === 0) {
      // Multi-line union/intersection types (`| Foo` on the next line) continue.
      const rest = source.slice(i + 1).trimStart();
      if (rest.startsWith("|") || rest.startsWith("&")) {
        i += 1;
        continue;
      }
      return i;
    }
    i += 1;
  }
  return end;
}

/** Member types of `interface <typeName> { ... }` in the script body. */
function interfaceFields(body: string, typeName: string): PropFieldDecl[] {
  const head = new RegExp(`interface\\s+${typeName}\\b`).exec(body);
  if (head === null) return [];
  const open = body.indexOf("{", head.index + head[0].length);
  if (open < 0) return [];
  let depth = 0;
  let close = -1;
  for (let i = open; i < body.length; i++) {
    const c = body[i]!;
    if (c === '"' || c === "'" || c === "`") {
      i = skipQuoted(body, i, body.length) - 1;
      continue;
    }
    if (c === "{") depth++;
    else if (c === "}") {
      depth--;
      if (depth === 0) {
        close = i;
        break;
      }
    }
  }
  if (close < 0) return [];
  const inner = body.slice(open + 1, close);
  const members: string[] = [];
  let segStart = 0;
  for (let i = 0; i < inner.length; i++) {
    const c = inner[i]!;
    if (c === '"' || c === "'" || c === "`") {
      i = skipQuoted(inner, i, inner.length) - 1;
      continue;
    }
    if (c === "{" || c === "[" || c === "(") depth++;
    else if (c === "}" || c === "]" || c === ")") depth--;
    else if ((c === ";" || c === "\n") && depth === 0) {
      members.push(inner.slice(segStart, i));
      segStart = i + 1;
    }
  }
  members.push(inner.slice(segStart));
  const fields: PropFieldDecl[] = [];
  for (const line of members) {
    const m = /^\s*(?:readonly\s+)?([A-Za-z_$][\w$]*)\?*\s*:\s*(.+?)\s*$/.exec(line);
    if (m !== null) fields.push({ name: m[1]!, type: m[2]!.trim() });
  }
  return fields;
}

/** Top-level keys of a defaults object literal, types inferred from kinds. */
function defaultsFields(source: string): PropFieldDecl[] {
  const fields: PropFieldDecl[] = [];
  let depth = 0;
  let segStart = -1;
  const flush = (end: number): void => {
    const seg = source.slice(segStart, end).trim();
    if (seg === "") return;
    const colon = seg.indexOf(":");
    const key = (colon >= 0 ? seg.slice(0, colon) : seg).trim().replace(/^["']|["']$/g, "");
    if (!/^[A-Za-z_$][\w$]*$/.test(key)) return;
    const value = colon >= 0 ? seg.slice(colon + 1).trim() : "";
    const type = value.startsWith('"') || value.startsWith("'") || value.startsWith("`")
      ? "string"
      : /^-?[\d.]/.test(value)
        ? "number"
        : value.startsWith("true") || value.startsWith("false")
          ? "boolean"
          : value.startsWith("[")
            ? (value.trimStart().startsWith("[{") ? "object[]" : "string[]")
            : value.startsWith("{")
              ? "object"
              : undefined;
    fields.push(type === undefined ? { name: key } : { name: key, type });
  };
  for (let i = 0; i < source.length; i++) {
    const c = source[i]!;
    if (c === '"' || c === "'" || c === "`") {
      i = skipQuoted(source, i, source.length) - 1;
      continue;
    }
    if (c === "{" || c === "[" || c === "(") {
      depth++;
      if (depth === 2 && segStart < 0) segStart = i;
      if (depth === 1) segStart = i + 1;
    } else if (c === "}" || c === "]" || c === ")") {
      if (depth === 1) flush(i);
      depth--;
    } else if (c === "," && depth === 1) {
      flush(i);
      segStart = i + 1;
    }
  }
  return fields;
}

/** Strip a script body to what the checker sees. */
export function stripScript(body: string): StrippedScript {
  const kept: string[] = [];
  const bindings: string[] = [];
  const imports: string[] = [];
  const calls: ScriptCall[] = [];
  const plainCalls: ScriptCall[] = [];
  const importSources = new Map<string, string>();
  const consumes: ScriptConsume[] = [];
  const stripped: string[] = [];
  const len = body.length;
  let pos = 0;

  let pendingProps: { name: string; typeName?: string; defaultsSource: string } | undefined;
  while (pos < len) {
    const lineStart = pos;
    while (
      pos < len &&
      (body[pos] === " " || body[pos] === "\t" || body[pos] === "\r")
    ) pos += 1;
    if (pos >= len) {
      kept.push(body.slice(lineStart));
      break;
    }
    if (body[pos] === "\n") {
      kept.push(body.slice(lineStart, pos));
      pos += 1;
      continue;
    }
    const rest = body.slice(pos);
    if (rest.startsWith("//")) {
      const nl = body.indexOf("\n", pos);
      const end = nl < 0 ? len : nl;
      kept.push(body.slice(lineStart, end));
      pos = nl < 0 ? len : nl + 1;
      continue;
    }
    if (rest.startsWith("/*")) {
      const close = body.indexOf("*/", pos + 2);
      const after = close < 0 ? len : close + 2;
      const nl = body.indexOf("\n", after);
      const end = nl < 0 ? len : nl;
      kept.push(body.slice(lineStart, end));
      pos = nl < 0 ? len : nl + 1;
      continue;
    }
    if (IMPORT_START.test(rest) || TYPE_START.test(rest)) {
      const stmtEnd = scanStatementEnd(body, pos);
      const statement = body.slice(lineStart, stmtEnd);
      kept.push(statement);
      if (IMPORT_START.test(rest)) {
        const specifier = /from\s*["']([^"']+)["']/.exec(statement)?.[1];
        for (const imported of importNames(statement)) {
          imports.push(imported);
          if (specifier !== undefined) importSources.set(imported, specifier);
        }
      }
      pos = stmtEnd < len && body[stmtEnd] === "\n" ? stmtEnd + 1 : stmtEnd;
      continue;
    }
    const propsMatch =
      /^const\s+([A-Za-z_$][\w$]*)\s*=\s*props\s*(?:<([^>]*)>)?\s*\(/.exec(rest);
    if (propsMatch !== null) {
      const openParen = pos + propsMatch[0].length - 1;
      const closeParen = matchParen(body, openParen);
      if (closeParen >= 0) {
        const nl = body.indexOf("\n", closeParen);
        const lineEnd = nl < 0 ? len : nl;
        const tail = body.slice(closeParen + 1, lineEnd).trim();
        if (tail === "" || tail === ";" || tail.startsWith("//")) {
          kept.push(body.slice(lineStart, lineEnd));
          bindings.push(propsMatch[1]!);
          if (pendingProps === undefined) {
            const typeText = propsMatch[2]?.trim();
            pendingProps = {
              name: propsMatch[1]!,
              typeName:
                typeText !== undefined && /^[A-Za-z_$][\w$]*$/.test(typeText)
                  ? typeText
                  : undefined,
              defaultsSource: body.slice(openParen + 1, closeParen).trim() || "{}",
            };
          }
          pos = nl < 0 ? len : nl + 1;
          continue;
        }
      }
    }
    const callMatch = MACHINE_CALL_START.exec(rest);
    if (callMatch !== null) {
      const name = callMatch[2] ?? "";
      const factory = callMatch[3] ?? "";
      const openParen = pos + callMatch[0].length - 1;
      const closeParen = matchParen(body, openParen);
      if (closeParen >= 0) {
        const nl = body.indexOf("\n", closeParen);
        const lineEnd = nl < 0 ? len : nl;
        const tail = body.slice(closeParen + 1, lineEnd).trim();
        if (tail === "" || tail === ";" || tail.startsWith("//")) {
          if (factory === "consume") {
            kept.push(body.slice(lineStart, lineEnd));
            bindings.push(name);
            consumes.push({
              name,
              handle: body.slice(openParen + 1, closeParen).trim(),
            });
          } else {
            kept.push(body.slice(lineStart, lineEnd));
            bindings.push(name);
            // A factory is a machine factory unless its import is a style
            // package (`ui`, primitives, icons): machine presentations are
            // imported from relative paths and from `@spinjs/components`
            // package subpaths alike, so bridging must not key on those.
            // Style factories stay plain bindings — bridging them calls
            // `.attach` on a style bag.
            const specifier = importSources.get(factory);
            const isMachine =
              specifier === undefined ||
              !/(?:^|\/)(styles|primitives|icons)$/.test(specifier);
            const record = {
              name,
              factory,
              args: body.slice(openParen + 1, closeParen).trim(),
              exported: callMatch[1] !== undefined,
            };
            if (isMachine) calls.push(record);
            else plainCalls.push(record);
          }
          pos = nl < 0 ? len : nl + 1;
          continue;
        }
      }
    }
    const nl = body.indexOf("\n", pos);
    const lineEnd = nl < 0 ? len : nl;
    stripped.push(body.slice(lineStart, lineEnd));
    pos = nl < 0 ? len : nl + 1;
  }

  let propsDecl: PropsDecl | undefined;
  if (pendingProps !== undefined) {
    const fromDefaults = defaultsFields(pendingProps.defaultsSource);
    const fromInterface = pendingProps.typeName !== undefined
      ? interfaceFields(body, pendingProps.typeName)
      : [];
    const fields = fromInterface.length > 0
      ? [
        ...fromInterface,
        ...fromDefaults.filter((f) => !fromInterface.some((x) => x.name === f.name)),
      ]
      : fromDefaults;
    propsDecl = {
      name: pendingProps.name,
      typeName: pendingProps.typeName,
      fields,
      defaultsSource: pendingProps.defaultsSource,
    };
  }
  return { module: kept.join("\n"), bindings, calls, plainCalls, propsDecl, consumes, imports, stripped };
}

/** Extract the script block from markup source, if it has one. */
export function extractScript(source: string): string | undefined {
  const open = /<script(\s[^>]*)?>/.exec(source);
  if (open === null || open.index === undefined) return undefined;
  const bodyStart = open.index + open[0].length;
  const close = source.indexOf("</script>", bodyStart);
  if (close < 0) return undefined;
  return source.slice(bodyStart, close);
}
