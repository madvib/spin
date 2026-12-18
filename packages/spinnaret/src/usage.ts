// Usage proof: primitive + pattern call sites parsed with oxc. Dynamic
// arguments are dropped (reported by the caller), dynamic values marked per
// key — never guessed.
import { isValueObject } from "./values.ts";

/** Injected oxc parser; this module never loads the native binding. */
export type ParseSyncImpl = (filename: string, source: string) => unknown;

let parseImpl: ParseSyncImpl | undefined;

/** Install the parser every parse in this process runs through. */
export function setParseSync(impl: ParseSyncImpl): void {
  parseImpl = impl;
}

function parse(filename: string, source: string): Oxc {
  if (parseImpl === undefined) {
    throw new Error(
      "spin: no oxc parser installed. Node entries call installNativeOxcParser() (@spinjs/spinnaret/node-parser); browser hosts pass a wasm parseSync via setParseSync().",
    );
  }
  return parseImpl(filename, source) as Oxc;
}

export type CallValue =
  | string
  | number
  | { token: string }
  | { pct: number }
  | { rem: number }
  | { em: number }
  | { vw: number }
  | { vh: number }
  | { dvh: number }
  | { ch: number }
  | MixValue
  | { blur: CallValue }
  | { autoFill: CallValue }
  | { autoFit: CallValue }
  | { neg: CallValue }
  | { translate: readonly [CallValue, CallValue] }
  | { axisFn: readonly ["x" | "y", CallValue] }
  | { scaleFn: readonly (number | CallValue)[] }
  | { side: readonly unknown[] }
  | { calc: readonly [string, ...CallValue[]] }
  | { clip: unknown }
  | { text: string }
  | { keyframes: unknown }
  | { flexTriple: readonly unknown[] }
  | { shadowLayer: unknown }
  | { gradient: unknown }
  | { radialGradient: unknown }
  | { varRef: string; fallback?: CallValue }
  | readonly CallValue[]
  | { [key: string]: CallValue }
  | { oneOf: readonly CallValue[] }
  | { dynamic: true }
  | { unknownHelper: string }
  | { absent: true };

export interface CallSite {
  readonly fn: string;
  readonly arg: Record<string, CallValue>;
  /** 1-based call-site location, when the site was captured from source. */
  readonly line?: number;
  readonly column?: number;
  /** 1-based property-key locations captured from direct object literals, by key name. */
  readonly positions?: Readonly<Record<string, { readonly line: number; readonly column: number }>>;
}

export interface CallOrigin {
  readonly line: number;
  readonly binding?: string;
  readonly part?: string;
  readonly branch?: string;
}

export type Oxc = Record<string, unknown>;

export interface MixValue {
  readonly mix: readonly [
    { token: string } | { varRef: string; fallback?: unknown } | "transparent" | "currentColor",
    { token: string } | { varRef: string; fallback?: unknown } | "transparent" | "currentColor",
    number,
  ];
}

export type Scope = ReadonlyMap<string, Oxc>;

const NO_SCOPE: Scope = new Map();

const asLiteral = (node: Oxc | undefined): string | number | null => {
  if (
    node?.type === "Literal" &&
    (typeof node.value === "string" || typeof node.value === "number")
  ) {
    return node.value;
  }
  if (
    node?.type === "UnaryExpression" &&
    node.operator === "-" &&
    (node.argument as Oxc)?.type === "Literal" &&
    typeof (node.argument as Oxc).value === "number"
  ) {
    return -((node.argument as Oxc).value as number);
  }
  return null;
};

/** Marker guards: expansion directives readValue leaves for expandArg. */
const isOneOfMarker = (value: unknown): value is { oneOf: readonly CallValue[] } =>
  typeof value === "object" &&
  value !== null &&
  !Array.isArray(value) &&
  Array.isArray((value as Record<string, unknown>)["oneOf"]);
const isDynamicMarker = (value: unknown): value is { dynamic: true } =>
  typeof value === "object" &&
  value !== null &&
  (value as Record<string, unknown>)["dynamic"] === true;
const isUnknownHelperMarker = (value: unknown): value is { unknownHelper: string } =>
  typeof value === "object" &&
  value !== null &&
  typeof (value as Record<string, unknown>)["unknownHelper"] === "string";
const isAbsentMarker = (value: unknown): value is { absent: true } =>
  typeof value === "object" &&
  value !== null &&
  (value as Record<string, unknown>)["absent"] === true;

/** A non-array object value: the record shape call arguments must have. */
const isRecordValue = (value: unknown): value is Record<string, CallValue> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** Every callee readCall expands: a bare use of one is a missing import, not a dynamic. */
const HELPER_NAMES: ReadonlySet<string> = new Set([
  "pct",
  "rem",
  "em",
  "vw",
  "vh",
  "dvh",
  "ch",
  "blur",
  "neg",
  "autoFill",
  "autoFit",
  "translate",
  "translateX",
  "translateY",
  "scale",
  "side",
  "add",
  "sub",
  "mul",
  "div",
  "min",
  "max",
  "polygon",
  "inset",
  "text",
  "animate",
  "flex",
  "outset",
  "insetShadow",
  "linearGradient",
  "radialGradient",
  "v",
  "mix",
  "dotGrid",
]);

/** What a helper callee resolves against: shadowing bindings plus the file's imports. */
export interface HelperEnv {
  readonly shadowed: ReadonlySet<string>;
  readonly aliases: ReadonlyMap<string, ImportAlias>;
  readonly prefix?: readonly string[];
}

/** Helper sources the compiler reads: our packages and virtuals, or a path beside the importer. */
function isAcceptedHelperSource(source: string, prefixes: readonly string[] = []): boolean {
  return (
    source.startsWith("@spinjs/") ||
    prefixes.some((prefix) => source === prefix || source.startsWith(`${prefix}/`)) ||
    source.startsWith(".")
  );
}

/** The primitives specifiers whose imported names must be known primitives. */
function isPrimitivesSource(source: string, prefixes: readonly string[] = []): boolean {
  return (
    prefixes.some((prefix) => source === `${prefix}/primitives`) ||
    source === "@spinjs/spin/primitives" ||
    source === "@spinjs/primitives"
  );
}

/** Static outcomes of one value: absent contributes none, oneOf its members. */
const outcomesOf = (value: CallValue): CallValue[] => {
  if (isAbsentMarker(value)) return [];
  if (isOneOfMarker(value)) return [...value.oneOf];
  return [value];
};

/** Outcomes back to one value: none absent, one single, many oneOf. */
const single = (outcomes: CallValue[]): CallValue =>
  outcomes.length === 0
    ? { absent: true }
    : outcomes.length === 1
      ? outcomes[0]!
      : { oneOf: outcomes };

/** Static falsiness for logic: absent, empty string, zero. */
const isFalsyStatic = (value: CallValue): boolean =>
  isAbsentMarker(value) || value === "" || value === 0;

/** Value reader shared by call sites and definition parsing. */
export function readValue(
  node: Oxc,
  scope: Scope = NO_SCOPE,
  seen: ReadonlySet<string> = new Set(),
  tokens?: (segments: string[]) => string | null,
  helpers?: HelperEnv,
): CallValue | null {
  // Missing nodes (sparse holes, absent arguments) read as unreadable.
  if (typeof node !== "object" || node === null) return null;
  if (
    node.type === "Literal" &&
    (typeof node.value === "string" || typeof node.value === "number")
  ) {
    return node.value;
  }
  if (node.type === "Literal" && node.value === null) return { absent: true };
  if (
    (node.type === "TSAsExpression" ||
      node.type === "TSSatisfiesExpression" ||
      node.type === "ParenthesizedExpression") &&
    node.expression !== undefined
  ) {
    return readValue(node.expression as Oxc, scope, seen, tokens, helpers);
  }
  if (node.type === "UnaryExpression" && node.operator === "-") {
    const negated = asLiteral(node.argument as Oxc);
    if (typeof negated === "number") return -negated;
    return null;
  }
  if (node.type === "TemplateLiteral") {
    let out = "";
    const quasis = node.quasis as Oxc[];
    const exprs = node.expressions as Oxc[];
    for (let i = 0; i < quasis.length; i++) {
      const cooked = ((quasis[i].value as Oxc)?.cooked ?? (quasis[i].value as Oxc)?.raw) as
        | string
        | undefined;
      if (typeof cooked !== "string") return null;
      out += cooked;
      if (i < exprs.length) {
        const value = readValue(exprs[i], scope, seen, tokens, helpers);
        if (typeof value !== "string" && typeof value !== "number") return null;
        out += String(value);
      }
    }
    return out;
  }
  if (node.type === "BinaryExpression" && node.operator === "+") {
    const left = readValue(node.left as Oxc, scope, seen, tokens, helpers);
    const right = readValue(node.right as Oxc, scope, seen, tokens, helpers);
    if (typeof left !== "string" && typeof left !== "number") return null;
    if (typeof right !== "string" && typeof right !== "number") return null;
    return typeof left === "number" && typeof right === "number" ? left + right : `${left}${right}`;
  }
  if (node.type === "Identifier" && typeof node.name === "string") {
    if (seen.has(node.name)) return null;
    const bound = scope.get(node.name);
    if (bound === undefined) return node.name === "undefined" ? { absent: true } : null;
    return readValue(bound, scope, new Set([...seen, node.name]), tokens, helpers);
  }
  if (node.type === "MemberExpression") {
    return readTokenChain(node, scope, tokens);
  }
  if (node.type === "CallExpression") {
    return readCall(node, scope, seen, tokens, helpers);
  }
  if (node.type === "ArrayExpression") {
    const out: CallValue[] = [];
    for (const element of node.elements as Oxc[]) {
      if (element?.type === "SpreadElement") {
        const spread = readValue(element.argument as Oxc, scope, seen, tokens, helpers);
        if (!Array.isArray(spread)) return null;
        out.push(...spread);
        continue;
      }
      const value = readValue(element as Oxc, scope, seen, tokens, helpers);
      if (value === null || isAbsentMarker(value)) return null;
      out.push(value);
    }
    return out;
  }
  if (node.type === "ObjectExpression") {
    const out: Record<string, CallValue> = {};
    for (const property of node.properties as Oxc[]) {
      if (property.type === "SpreadElement") {
        const spread = readValue(property.argument as Oxc, scope, seen, tokens, helpers);
        if (isAbsentMarker(spread)) continue;
        if (!isRecordValue(spread) || isOneOfMarker(spread)) return null;
        Object.assign(out, spread);
        continue;
      }
      if (property.type !== "Property" || property.computed === true) return null;
      const key = property.key as Oxc;
      const name =
        key.type === "Identifier"
          ? (key.name as string)
          : key.type === "Literal" && typeof key.value === "string"
            ? key.value
            : null;
      if (name === null) return null;
      const value = readValue(property.value as Oxc, scope, seen, tokens, helpers);
      if (value === null) {
        out[name] = { dynamic: true };
        continue;
      }
      if (isAbsentMarker(value)) continue;
      out[name] = value;
    }
    return out;
  }
  if (node.type === "ConditionalExpression") {
    const out: CallValue[] = [];
    for (const branch of [node.consequent, node.alternate]) {
      const resolved = readValue(branch as Oxc, scope, seen, tokens, helpers);
      if (resolved === null) return null;
      out.push(...outcomesOf(resolved));
    }
    return single(out);
  }
  if (node.type === "LogicalExpression") {
    const op = node.operator as string;
    if (op !== "&&" && op !== "||" && op !== "??") return null;
    const boolOf = (n: unknown): boolean | undefined =>
      typeof n === "object" &&
      n !== null &&
      (n as Oxc).type === "Literal" &&
      typeof (n as Oxc).value === "boolean"
        ? ((n as Oxc).value as boolean)
        : undefined;
    const leftBool = boolOf(node.left);
    const rightBool = boolOf(node.right);
    if (op === "&&") {
      if (leftBool === false) return { absent: true };
      if (leftBool === undefined) {
        const left = readValue(node.left as Oxc, scope, seen, tokens, helpers);
        if (left === null) return null;
        const outcomes = outcomesOf(left);
        const unknown = outcomes.find(isUnknownHelperMarker);
        if (unknown !== undefined) return unknown;
        if (outcomes.every(isFalsyStatic)) return { absent: true };
      }
      if (rightBool !== undefined) return null;
      const right = readValue(node.right as Oxc, scope, seen, tokens, helpers);
      if (right === null) return null;
      return single(outcomesOf(right));
    }
    if (op === "||") {
      if (leftBool === true) return null;
      if (leftBool === false) {
        if (rightBool !== undefined) return null;
        const right = readValue(node.right as Oxc, scope, seen, tokens, helpers);
        return right === null ? null : single(outcomesOf(right));
      }
      const left = readValue(node.left as Oxc, scope, seen, tokens, helpers);
      if (left === null) return null;
      const found = outcomesOf(left);
      const kept = found.filter((o) => !isFalsyStatic(o));
      if (kept.length === found.length && !isAbsentMarker(left)) return single(kept);
      if (rightBool !== undefined) return null;
      const right = readValue(node.right as Oxc, scope, seen, tokens, helpers);
      if (right === null) return null;
      return single([...kept, ...outcomesOf(right)]);
    }
    if (leftBool !== undefined) return null;
    const left = readValue(node.left as Oxc, scope, seen, tokens, helpers);
    if (left === null) return null;
    if (!isAbsentMarker(left)) return left;
    if (rightBool !== undefined) return null;
    const right = readValue(node.right as Oxc, scope, seen, tokens, helpers);
    if (right === null) return null;
    return single(outcomesOf(right));
  }
  return null;
}

/**
 * `tokens.color.primary` (and bracket equivalents) to its DTCG path. The
 * root must be the `tokens` binding — a local of the same name shadows it.
 */
function readTokenChain(
  node: Oxc,
  scope: Scope,
  tokens?: (segments: string[]) => string | null,
): CallValue | null {
  const segments: string[] = [];
  let current: Oxc = node;
  while (current.type === "MemberExpression") {
    const prop = current.property as Oxc;
    if (current.computed === true) {
      const key = asLiteral(prop);
      if (typeof key !== "string" && typeof key !== "number") return null;
      segments.unshift(String(key));
    } else if (prop.type === "Identifier" && typeof prop.name === "string") {
      segments.unshift(prop.name);
    } else {
      return null;
    }
    current = current.object as Oxc;
  }
  if (current.type !== "Identifier" || current.name !== "tokens" || segments.length === 0) {
    return null;
  }
  if (scope.has("tokens")) return null;
  return { token: tokens?.(segments) ?? segments.join(".") };
}

function readCall(
  node: Oxc,
  scope: Scope,
  seen: ReadonlySet<string>,
  tokens?: (segments: string[]) => string | null,
  helpers?: HelperEnv,
): CallValue | null {
  const callee = node.callee as Oxc;
  if (callee?.type !== "Identifier") return null;
  const raw = callee.name as string;
  // Without file context every name reads as ours.
  let effective = raw;
  if (helpers !== undefined) {
    if (helpers.shadowed.has(raw)) return null;
    const alias = helpers.aliases.get(raw);
    if (alias === undefined) {
      if (HELPER_NAMES.has(raw)) return { unknownHelper: raw };
      return null;
    }
    if (!isAcceptedHelperSource(alias.source, helpers.prefix)) return null;
    effective = alias.name;
  }
  const args = node.arguments as Oxc[];
  const value = (index: number): CallValue | null => {
    const arg = args[index];
    return arg === undefined ? null : readValue(arg, scope, seen, tokens, helpers);
  };
  const literal = (index: number): string | number | null => asLiteral(args[index]);
  const allValues = (from = 0): CallValue[] | null => {
    const parts: CallValue[] = [];
    for (let i = from; i < args.length; i++) {
      const part = value(i);
      if (part === null) return null;
      parts.push(part);
    }
    return parts;
  };
  switch (effective) {
    case "pct":
    case "rem":
    case "em":
    case "vw":
    case "vh":
    case "dvh":
    case "ch": {
      const n = literal(0);
      return typeof n === "number" ? ({ [effective]: n } as CallValue) : null;
    }
    case "blur":
    case "neg":
    case "autoFill":
    case "autoFit": {
      const inner = value(0);
      return inner === null ? null : ({ [effective]: inner } as CallValue);
    }
    case "translate": {
      const x = value(0);
      const y = value(1);
      return x === null || y === null ? null : { translate: [x, y] };
    }
    case "translateX":
      return axis("x", value(0));
    case "translateY":
      return axis("y", value(0));
    case "scale": {
      if (args.length < 1 || args.length > 2) return null;
      const parts = allValues();
      return parts === null ? null : { scaleFn: parts };
    }
    case "side": {
      const width = value(0);
      const style = literal(1);
      const color = args.length > 2 ? value(2) : undefined;
      if (width === null || typeof style !== "string") return null;
      if (color === null) return null;
      return color === undefined ? { side: [width, style] } : { side: [width, style, color] };
    }
    case "add":
    case "sub":
    case "mul":
    case "div":
    case "min":
    case "max": {
      const parts = allValues();
      return parts === null ? null : { calc: [effective, ...parts] };
    }
    case "polygon": {
      const points = value(0);
      return points === null ? null : { clip: { kind: "polygon", points } };
    }
    case "inset": {
      const parts = allValues();
      return parts === null ? null : { clip: { kind: "inset", args: parts } };
    }
    case "text": {
      const s = literal(0);
      return typeof s === "string" ? { text: s } : null;
    }
    case "animate": {
      const keyframe = literal(0);
      const duration = value(1);
      const easing = value(2);
      const iteration = args.length > 3 ? literal(3) : "infinite";
      if (
        typeof keyframe !== "string" ||
        duration === null ||
        easing === null ||
        iteration === null
      )
        return null;
      return { keyframes: { name: keyframe, duration, easing, iteration } };
    }
    case "flex": {
      const triple = [value(0), value(1), value(2)];
      if (triple.some((v) => v === null)) return null;
      return { flexTriple: triple as [CallValue, CallValue, CallValue] };
    }
    case "outset":
    case "insetShadow": {
      const parts = [value(0), value(1), value(2), value(3), value(4)];
      if (parts.some((v) => v === null)) return null;
      const [x, y, blur, spread, color] = parts as [
        CallValue,
        CallValue,
        CallValue,
        CallValue,
        CallValue,
      ];
      return { shadowLayer: { inset: effective === "insetShadow", x, y, blur, spread, color } };
    }
    case "linearGradient": {
      const angle = literal(0);
      if (typeof angle !== "number" && typeof angle !== "string") return null;
      const stops = allValues(1);
      return stops === null ? null : { gradient: { angle, stops } };
    }
    case "radialGradient": {
      const stops = allValues();
      return stops === null || stops.length === 0 ? null : { radialGradient: { stops } };
    }
    case "dotGrid": {
      const color = value(0);
      const size = value(1);
      if (color === null || size === null) return null;
      return {
        backgroundImage: { radialGradient: { stops: [[color, 1], ["transparent", 2]] } },
        backgroundSize: [size, size],
      };
    }
    case "v": {
      const name = literal(0);
      if (typeof name !== "string") return null;
      if (args.length === 1) return { varRef: name };
      const fallback = value(1);
      return fallback === null ? null : { varRef: name, fallback };
    }
    case "mix": {
      const sides = [value(0), value(1)];
      const percent = literal(2);
      if (typeof percent !== "number") return null;
      const endpoint = (
        side: CallValue | null,
      ): { token: string } | { varRef: string; fallback?: unknown } | "transparent" | "currentColor" | null => {
        if (side === "transparent" || side === "currentColor") return side;
        const token = (side as { token?: unknown })?.token;
        if (typeof token === "string") return { token };
        const varRef = (side as { varRef?: unknown })?.varRef;
        return typeof varRef === "string"
          ? (side as { varRef: string; fallback?: unknown })
          : null;
      };
      const a = endpoint(sides[0] ?? null);
      const b = endpoint(sides[1] ?? null);
      if (a === null || b === null) return null;
      return { mix: [a, b, percent] };
    }
    default:
      return null;
  }
}

function axis(which: "x" | "y", value: CallValue | null): CallValue | null {
  return value === null ? null : { axisFn: [which, value] };
}

/** One parsed file: the AST plus the source it came from, for line numbers. */
export interface ParsedSource {
  readonly ast: Oxc;
  readonly source: string;
  readonly filename: string;
}

/** Parse once: every scan of a file shares this, so cost is files, not scans. */
export function parseSource(source: string, filename = "source.ts"): ParsedSource {
  return { ast: parse(filename, source), source, filename };
}

/** Export-unwrapped statement: the declaration inside an export, else itself. */
const unwrapExport = (statement: Oxc): Oxc =>
  statement.type === "ExportNamedDeclaration" ? (statement.declaration as Oxc) : statement;

/** Top-level const initializers in a file, for identifier resolution. */
export function scopeOf(parsed: ParsedSource): Scope {
  const out = new Map<string, Oxc>();
  const program = (parsed.ast as Oxc).program as Oxc;
  for (const statement of program.body as Oxc[]) {
    const inner = unwrapExport(statement);
    if (inner?.type !== "VariableDeclaration") continue;
    for (const declarator of inner.declarations as Oxc[]) {
      const id = declarator.id as Oxc;
      if (
        id?.type === "Identifier" &&
        declarator.init !== null &&
        typeof declarator.init === "object"
      ) {
        out.set(id.name as string, declarator.init as Oxc);
      }
    }
  }
  return out;
}

export function fileScope(source: string, filename = "scope.ts"): Scope {
  return scopeOf(parseSource(source, filename));
}

/** One named import: the exported name and the module it comes from. */
export interface ImportAlias {
  readonly name: string;
  readonly source: string;
}

/** How a callee resolves to a primitive: per-file bindings, local shadows, imports. */
export interface CallResolution {
  /** The design-system specifier prefixes (per-brand `<brand>-ui` by default). */
  readonly prefix?: readonly string[];
  readonly files: readonly string[];
  readonly bindings: ReadonlyMap<string, ReadonlyMap<string, string>>;
  readonly file: string;
  readonly locals: ReadonlySet<string>;
  readonly aliases: ReadonlyMap<string, ImportAlias>;
  readonly sources: ReadonlySet<string>;
  readonly tokens?: (segments: string[]) => string | null;
  /** Pre-merged bindings across files, later winning; skips the per-call file loop. */
  readonly global?: ReadonlyMap<string, string>;
}

/** `const X = definePrimitive("y", …)` pairs in a file: export binding -> primitive name. */
export function primitiveBindings(source: string, filename = "bindings.ts"): Map<string, string> {
  const out = new Map<string, string>();
  const ast = parse(filename, source);
  const program = ast.program as Oxc;
  for (const statement of program.body as Oxc[]) {
    const inner = unwrapExport(statement);
    if (inner?.type !== "VariableDeclaration") continue;
    for (const declarator of inner.declarations as Oxc[]) {
      const id = declarator.id as Oxc;
      const init = declarator.init as Oxc;
      if (id?.type !== "Identifier" || init?.type !== "CallExpression") continue;
      const callee = init.callee as Oxc;
      if (callee?.type !== "Identifier") continue;
      if (callee.name !== "definePrimitive" && callee.name !== "defineSlotPrimitive") continue;
      const nameNode = (init.arguments as Oxc[])[0];
      if (nameNode?.type === "Literal" && typeof nameNode.value === "string") {
        out.set(id.name as string, nameNode.value);
      }
    }
  }
  return out;
}

/**
 * Top-level locals (shadow primitives), import aliases (local -> name +
 * module), and every imported module (including side-effect imports).
 */
export interface FileLocals {
  readonly locals: Set<string>;
  readonly aliases: Map<string, ImportAlias>;
  readonly sources: Set<string>;
}

/** Locals over a parsed file. */
export function localsOf(parsed: ParsedSource): FileLocals {
  const locals = new Set<string>();
  const aliases = new Map<string, ImportAlias>();
  const sources = new Set<string>();
  const program = (parsed.ast as Oxc).program as Oxc;
  for (const statement of program.body as Oxc[]) {
    const inner = unwrapExport(statement);
    if (inner?.type === "VariableDeclaration") {
      for (const declarator of inner.declarations as Oxc[]) {
        const id = declarator.id as Oxc;
        if (id?.type === "Identifier") locals.add(id.name as string);
      }
    } else if (inner?.type === "FunctionDeclaration" || inner?.type === "ClassDeclaration") {
      const id = inner.id as Oxc;
      if (id?.type === "Identifier") locals.add(id.name as string);
    } else if (statement.type === "ImportDeclaration") {
      const from = statement.source as Oxc;
      const module = from?.type === "Literal" && typeof from.value === "string" ? from.value : "";
      if (module !== "") sources.add(module);
      for (const specifier of statement.specifiers as Oxc[]) {
        const local = specifier.local as Oxc;
        if (local?.type !== "Identifier") continue;
        if (specifier.type === "ImportSpecifier") {
          const imported = specifier.imported as Oxc;
          if (imported?.type === "Identifier")
            aliases.set(local.name as string, { name: imported.name as string, source: module });
        } else {
          locals.add(local.name as string);
        }
      }
    }
  }
  return { locals, aliases, sources };
}

export function fileLocals(source: string, filename = "locals.ts"): FileLocals {
  return localsOf(parseSource(source, filename));
}

const matchCall = (
  name: string,
  fns: readonly string[],
  resolve: CallResolution | undefined,
): string | null => {
  if (resolve === undefined) return fns.includes(name) ? name : null;
  if (resolve.locals.has(name)) return null;
  const alias = resolve.aliases.get(name);
  const imported = alias?.name ?? name;
  // Bindings prove primitives; the name fallback proves our own fns, which
  // arrive by import — a bare or foreign `ui` is someone else's call.
  const fallback =
    alias !== undefined && isAcceptedHelperSource(alias.source, resolve.prefix) && fns.includes(imported)
      ? imported
      : null;
  const bound = resolveBinding(name, resolve) ?? fallback;
  return bound !== null && fns.includes(bound) ? bound : null;
};

/** Function boundaries for the scan's shadow stack: declarations, expressions, arrows. */
const isFunctionNode = (node: Oxc): boolean =>
  node.type === "FunctionDeclaration" ||
  node.type === "FunctionExpression" ||
  node.type === "ArrowFunctionExpression";

/**
 * Names one function binds: its params plus every declaration in its body.
 * Nested function bodies are their own frames, so the collector stops at
 * their boundary — but their declared name binds here and is kept.
 */
function functionBindings(fn: Oxc): Set<string> {
  const bound = new Set<string>();
  const collectPattern = (node: unknown): void => {
    if (Array.isArray(node)) {
      for (const child of node) collectPattern(child);
      return;
    }
    if (typeof node !== "object" || node === null) return;
    const n = node as Oxc;
    if (n.type === "Identifier" && typeof n.name === "string") bound.add(n.name);
    for (const value of Object.values(n)) collectPattern(value);
  };
  const collectBody = (node: unknown, root: boolean): void => {
    if (Array.isArray(node)) {
      for (const child of node) collectBody(child, false);
      return;
    }
    if (typeof node !== "object" || node === null) return;
    const n = node as Oxc;
    if (!root && isFunctionNode(n)) {
      const id = n.id as Oxc | undefined;
      if (id?.type === "Identifier" && typeof id.name === "string") bound.add(id.name);
      return;
    }
    if (n.type === "VariableDeclarator") collectPattern(n.id);
    else if (
      (n.type === "FunctionDeclaration" || n.type === "ClassDeclaration") &&
      (n.id as Oxc)?.type === "Identifier"
    ) {
      bound.add((n.id as Oxc).name as string);
    } else if (n.type === "CatchClause") collectPattern(n.param);
    for (const value of Object.values(n)) collectBody(value, false);
  };
  collectPattern(fn.params);
  collectBody(fn.body, true);
  return bound;
}

/** One lookup set for a call site: file locals plus every enclosing frame. */
function unionShadows(top: ReadonlySet<string>, stack: readonly Set<string>[]): Set<string> {
  const out = new Set(top);
  for (const frame of stack) for (const name of frame) out.add(name);
  return out;
}

/** A call's target when it is a bare identifier: method calls never name primitives. */
const calleeName = (callee: Oxc | undefined): string | null =>
  callee?.type === "Identifier" ? (callee.name as string) : null;

/**
 * A callee to its primitive through the importing file's imports: same binding
 * imported from two modules resolves to two primitives. Import-less and
 * unresolvable references fall back to the global map, later files winning.
 */
function resolveBinding(name: string, resolve: CallResolution): string | null {
  const alias = resolve.aliases.get(name);
  if (alias !== undefined) {
    const target = resolveModule(resolve.file, alias.source, resolve.files);
    if (target !== null) return resolve.bindings.get(target)?.get(alias.name) ?? null;
  } else {
    const own = resolve.bindings.get(resolve.file)?.get(name);
    if (own !== undefined) return own;
  }
  if (resolve.global !== undefined) return resolve.global.get(name) ?? null;
  let found: string | null = null;
  for (const file of resolve.files) {
    const hit = resolve.bindings.get(file)?.get(name);
    if (hit !== undefined) found = hit;
  }
  return found;
}

/** An import specifier to its file key: relative paths walked, packages matched by stem. */
function resolveModule(
  fromFile: string,
  spec: string,
  files: readonly string[],
): string | null {
  if (spec.startsWith(".")) {
    const segs = fromFile.split("/");
    segs.pop();
    for (const part of spec.split("/")) {
      if (part === "." || part === "") continue;
      else if (part === "..") segs.pop();
      else segs.push(part);
    }
    const base = segs.join("/");
    const candidates = [base, `${base}.ts`, `${base}/index.ts`];
    return files.find((f) => candidates.includes(f)) ?? null;
  }
  const last = spec.split("/").pop() ?? "";
  if (last === "") return null;
  return files.find((f) => f === `${last}.ts` || f.endsWith(`/${last}.ts`)) ?? null;
}

/** File context as a helper env: locals shadow, aliases resolve. */
const helpersOf = (resolve: CallResolution | undefined): HelperEnv | undefined =>
  resolve === undefined
    ? undefined
    : { shadowed: resolve.locals, aliases: resolve.aliases };

/** 1-based line of a byte offset in `source`. */
const lineAt = (source: string, offset: number): number =>
  source.slice(0, offset).split("\n").length;

/** 1-based line and column of a byte offset in `source`. */
const positionAt = (source: string, offset: number): { line: number; column: number } => {
  const last = source.lastIndexOf("\n", Math.max(0, offset - 1));
  return { line: lineAt(source, offset), column: offset - last };
};

/** Property-key locations in object literals under one call argument. */
function propertyPositions(
  node: unknown,
  source: string,
): Record<string, { readonly line: number; readonly column: number }> {
  const out: Record<string, { readonly line: number; readonly column: number }> = {};
  const seen = new Set<object>();
  const walk = (value: unknown): void => {
    if (Array.isArray(value)) {
      for (const item of value) walk(item);
      return;
    }
    if (typeof value !== "object" || value === null || seen.has(value)) return;
    seen.add(value);
    const n = value as Oxc;
    if (n.type === "ObjectExpression") {
      for (const property of n.properties as Oxc[]) {
        if (property.type !== "Property" || property.computed === true) continue;
        const key = property.key as Oxc;
        const name =
          key?.type === "Identifier"
            ? (key.name as string)
            : key?.type === "Literal" && typeof key.value === "string"
              ? key.value
              : null;
        const at = key?.start ?? property.start;
        if (name !== null && typeof at === "number" && out[name] === undefined) {
          out[name] = positionAt(source, at);
        }
        walk(property.value);
      }
      return;
    }
    for (const [key, child] of Object.entries(n)) {
      if (key === "parent" || key === "loc" || key === "range" || key === "start" || key === "end") continue;
      walk(child);
    }
  };
  walk(node);
  return out;
}

/**
 * Depth-first AST walk: `visit` runs before children; a cleanup it returns
 * runs after them.
 */
function walkAst(node: unknown, visit: (n: Oxc) => void | (() => void)): void {
  if (Array.isArray(node)) {
    for (const child of node) walkAst(child, visit);
    return;
  }
  if (typeof node !== "object" || node === null) return;
  const n = node as Oxc;
  const cleanup = visit(n);
  for (const value of Object.values(n)) walkAst(value, visit);
  if (typeof cleanup === "function") cleanup();
}

/** Call sites with statically readable object arguments, over a parsed file. */
function callSitesIn(
  parsed: ParsedSource,
  scope: Scope,
  fns: readonly string[],
  resolve?: CallResolution,
): CallSite[] {
  const out: CallSite[] = [];
  const visit = (n: Oxc): void => {
    if (n.type === "CallExpression") {
      const raw = calleeName(n.callee as Oxc);
      const fn = raw === null ? null : matchCall(raw, fns, resolve);
      if (fn !== null) {
        const arg = (n.arguments as Oxc[])[0];
        if (arg !== undefined) {
          const value = readValue(arg, scope, new Set(), resolve?.tokens, helpersOf(resolve));
          if (isRecordValue(value) && !isAbsentMarker(value)) {
            if (isOneOfMarker(value)) {
              for (const outcome of value.oneOf) {
                if (
                  isRecordValue(outcome) &&
                  !isOneOfMarker(outcome) &&
                  !isAbsentMarker(outcome)
                ) {
                  out.push({ fn, arg: outcome });
                }
              }
            } else {
              out.push({ fn, arg: value });
            }
          }
        } else {
          out.push({ fn, arg: {} });
        }
      }
    }
  };
  walkAst((parsed.ast as Oxc).program, visit);
  return out;
}

/** Call sites with statically readable object arguments. Dynamic calls are skipped. */
export function callSites(
  source: string,
  fns: readonly string[],
  resolve?: CallResolution,
  filename = "source.ts",
): CallSite[] {
  const parsed = parseSource(source, filename);
  return callSitesIn(parsed, scopeOf(parsed), fns, resolve);
}

/** Calls whose selection cannot be proven, over a parsed file. */
function dynamicCallsIn(
  parsed: ParsedSource,
  scope: Scope,
  fns: readonly string[],
  resolve?: CallResolution,
): { fn: string; callee: string; line: number }[] {
  const out: { fn: string; callee: string; line: number }[] = [];
  const visit = (n: Oxc): void => {
    if (n.type === "CallExpression") {
      const raw = calleeName(n.callee as Oxc);
      const fn = raw === null ? null : matchCall(raw, fns, resolve);
      if (fn !== null) {
        const arg = (n.arguments as Oxc[])[0];
        if (arg !== undefined) {
          const value = readValue(arg, scope, new Set(), resolve?.tokens, helpersOf(resolve));
          if (!isRecordValue(value)) {
            out.push({
              fn,
              callee: raw ?? fn,
              line: typeof n.start === "number" ? lineAt(parsed.source, n.start) : 0,
            });
          }
        }
      }
    }
  };
  walkAst((parsed.ast as Oxc).program, visit);
  return out;
}

/** Calls whose selection cannot be proven: present but unreadable arguments. */
export function dynamicCalls(
  source: string,
  fns: readonly string[],
  resolve?: CallResolution,
  filename = "source.ts",
): { fn: string; callee: string; line: number }[] {
  const parsed = parseSource(source, filename);
  return dynamicCallsIn(parsed, scopeOf(parsed), fns, resolve);
}

/** The pattern calls: layout composition, closed set. */
const PATTERN_FNS: readonly string[] = ["Stack", "Row", "Box", "Grid"];

/** Every style call a file holds, grouped: one walk, one read per call. */
export interface ScannedFile {
  readonly unknownPrimitives: { name: string; source: string; line: number }[];
  readonly primitiveCalls: CallSite[];
  readonly primitiveDynamics: { fn: string; callee: string; line: number }[];
  readonly patternCalls: CallSite[];
  readonly patternDynamics: { fn: string; callee: string; line: number }[];
  readonly uiCalls: (CallSite & { origin?: CallOrigin })[];
  readonly uiDynamics: { fn: string; callee: string; line: number }[];
  readonly iconCalls: CallSite[];
  readonly iconDynamics: { fn: string; callee: string; line: number }[];
}

/**
 * One pass over a file for every call group: primitives, patterns, `ui()`, `icon()`.
 * Resolution and value reads run once per call.
 */
export function scanFile(
  parsed: ParsedSource,
  scope: Scope,
  primitiveNames: readonly string[],
  resolve?: CallResolution,
  trace = false,
): ScannedFile {
  const out: ScannedFile = {
    unknownPrimitives: [],
    primitiveCalls: [],
    primitiveDynamics: [],
    patternCalls: [],
    patternDynamics: [],
    uiCalls: [],
    uiDynamics: [],
    iconCalls: [],
    iconDynamics: [],
  };
  // Patterns resolve without primitive bindings: a shadowed Stack is still
  // a Stack, never a primitive by another file's naming.
  const patternResolve: CallResolution | undefined =
    resolve === undefined ? undefined : { ...resolve, bindings: new Map(), global: new Map() };
  type ReadStatus = "pushed" | "dropped" | "failed";
  const readSites = (
    arg: Oxc | undefined,
    fn: string,
    into: CallSite[],
    helpers?: HelperEnv,
    where?: Pick<CallSite, "line" | "column" | "positions">,
  ): ReadStatus => {
    const annotated = where === undefined ? {} : where;
    if (arg === undefined) {
      into.push({ fn, arg: {}, ...annotated });
      return "pushed";
    }
    const value = readValue(arg, scope, new Set(), resolve?.tokens, helpers);
    if (!isRecordValue(value)) return "failed";
    // Static `undefined` drops the selection silently; dynamic markers
    // ride through for `expandArg` to report downstream.
    if (isAbsentMarker(value)) return "dropped";
    if (isOneOfMarker(value)) {
      for (const outcome of value.oneOf) {
        if (isRecordValue(outcome) && !isOneOfMarker(outcome) && !isAbsentMarker(outcome)) {
          into.push({ fn, arg: outcome, ...annotated });
        }
      }
      return "pushed";
    }
    into.push({ fn, arg: value, ...annotated });
    return "pushed";
  };
  // Bindings enclosing the walk's current node, innermost last. Function
  // granularity, over-approximated: a sibling block's `const` shadows too,
  // downgrading a would-be import error to a dynamic — safe, never false.
  const shadowStack: Set<string>[] = [];
  const helperEnv = (): HelperEnv | undefined =>
    resolve === undefined
      ? undefined
      : {
          shadowed: unionShadows(resolve.locals, shadowStack),
          aliases: resolve.aliases,
          prefix: resolve.prefix,
        };
  const parts = trace && parsed.filename.endsWith(".spin")
    ? new WeakMap<Oxc, Omit<CallOrigin, "line">>() : undefined;
  let owner: Omit<CallOrigin, "line"> | undefined;
  let offset = 0;
  let line = 1;
  const originAt = (start: number): CallOrigin => {
    while (offset < start) if (parsed.source.charCodeAt(offset++) === 10) line++;
    return { line, ...owner };
  };
  const visit = (n: Oxc): (() => void) | undefined => {
    if (parts && n.type === "Property") {
      const part = parts.get(n);
      if (part) {
        const previous = owner;
        owner = part;
        return () => { owner = previous; };
      }
    }
    let pushed = false;
    if (isFunctionNode(n)) {
      const bound = functionBindings(n);
      if (bound.size > 0) {
        shadowStack.push(bound);
        pushed = true;
      }
    }
    if (n.type === "CallExpression") {
      const callee = n.callee as Oxc;
      if (parts && callee.type === "MemberExpression" && !callee.computed) {
        const binding = calleeName(callee.object as Oxc);
        const part = calleeName(callee.property as Oxc);
        const bag = (n.arguments as Oxc[]).at(-1);
        if (binding && part && /^[A-Z]/.test(part) && bag?.type === "ObjectExpression") {
          for (const prop of bag.properties as Oxc[]) {
            if (prop.type !== "Property" || prop.computed) continue;
            const key = prop.key as Oxc;
            const branch = calleeName(key) ?? asLiteral(key);
            if (typeof branch === "string") parts.set(prop, { binding, part, branch });
          }
        }
      }
      const raw = calleeName(callee);
      const nested = raw !== null && shadowStack.some((frame) => frame.has(raw));
      if (raw !== null && !nested) {
        const prim = matchCall(raw, primitiveNames, resolve);
        const pat = prim === null ? matchCall(raw, PATTERN_FNS, patternResolve) : null;
        const uiFn = prim === null && pat === null ? matchCall(raw, ["ui"], resolve) : null;
        const iconFn =
          prim === null && pat === null && uiFn === null ? matchCall(raw, ["icon"], resolve) : null;
        if (
          prim === null &&
          pat === null &&
          uiFn === null &&
          iconFn === null &&
          resolve !== undefined
        ) {
          const alias = resolve.aliases.get(raw);
          if (
            alias !== undefined &&
            isPrimitivesSource(alias.source, resolve.prefix) &&
            !primitiveNames.includes(alias.name)
          ) {
            out.unknownPrimitives.push({
              name: alias.name,
              source: alias.source,
              line: typeof n.start === "number" ? lineAt(parsed.source, n.start) : 0,
            });
          }
        }
        const matched: [string, CallSite[], { fn: string; callee: string; line: number }[]] | null =
          prim !== null
            ? [prim, out.primitiveCalls, out.primitiveDynamics]
            : pat !== null
              ? [pat, out.patternCalls, out.patternDynamics]
              : uiFn !== null
                ? [uiFn, out.uiCalls, out.uiDynamics]
                : null;
        if (matched !== null) {
          const helpers = helperEnv();
          const arg = (n.arguments as Oxc[])[0];
          const [fn, into, dynamics] = matched;
          const first = into.length;
          const site = typeof n.start === "number" ? positionAt(parsed.source, n.start) : undefined;
          const where = site === undefined
            ? undefined
            : {
                line: site.line,
                column: site.column,
                positions: propertyPositions(arg, parsed.source),
              };
          if (readSites(arg, fn, into, helpers, where) === "failed") {
            dynamics.push({
              fn,
              callee: raw,
              line: site?.line ?? 0,
            });
          } else if (trace && into === out.uiCalls && typeof n.start === "number") {
            const origin = originAt(n.start);
            for (let i = first; i < into.length; i++) out.uiCalls[i]!.origin = origin;
          }
        }
        // `icon()` takes its name positionally; the options object merges beside it.
        if (iconFn !== null) {
          const helpers = helperEnv();
          const args = n.arguments as Oxc[];
          const name = readValue(args[0], scope, new Set(), resolve?.tokens, helpers);
          const opts = args[1] === undefined
            ? {}
            : readValue(args[1], scope, new Set(), resolve?.tokens, helpers);
          const optsOk = isRecordValue(opts);
          if (typeof name !== "string" || !optsOk) {
            out.iconDynamics.push({
              fn: iconFn,
              callee: raw,
              line: typeof n.start === "number" ? lineAt(parsed.source, n.start) : 0,
            });
          } else {
            const site = typeof n.start === "number" ? positionAt(parsed.source, n.start) : undefined;
            out.iconCalls.push({
              fn: iconFn,
              arg: { name, ...((opts ?? {}) as Record<string, CallValue>) },
              ...(site === undefined ? {} : { line: site.line, column: site.column }),
            });
          }
        }
      }
    }
    return pushed
      ? () => {
          shadowStack.pop();
        }
      : undefined;
  };
  walkAst((parsed.ast as Oxc).program, visit);
  return out;
}

/** One call argument fanned out: static outcome objects plus unproven paths. */
export interface ExpandedArg {
  readonly outcomes: Record<string, CallValue>[];
  readonly dynamic: string[];
  readonly bare: { readonly path: string; readonly name: string }[];
}

/**
 * Cartesian expansion over oneOf markers, nested included. Dynamic markers
 * drop their key and report its path; the caller decides per key (variant
 * axes fan out, open positions diagnose). Identical outcomes emit once.
 */
export function expandArg(arg: Record<string, CallValue>): ExpandedArg {
  const dynamic: string[] = [];
  const bare: { path: string; name: string }[] = [];
  const expandValue = (value: CallValue, path: string): CallValue[] => {
    if (isOneOfMarker(value)) return value.oneOf.flatMap((m) => expandValue(m, path));
    if (isDynamicMarker(value)) {
      dynamic.push(path);
      return [];
    }
    if (isUnknownHelperMarker(value)) {
      bare.push({ path, name: value.unknownHelper });
      return [];
    }
    if (isAbsentMarker(value)) return [];
    if (Array.isArray(value)) {
      let outs: CallValue[][] = [[]];
      for (let i = 0; i < value.length; i++) {
        const opts = expandValue(value[i]!, `${path}[${i}]`);
        outs = outs.flatMap((o) => opts.map((x) => [...o, x]));
      }
      return outs as CallValue[];
    }
    if (typeof value === "object" && value !== null && !isValueObject(value)) {
      let outs: Record<string, CallValue>[] = [{}];
      for (const [key, entry] of Object.entries(value)) {
        const opts = expandValue(entry, path === "" ? key : `${path}.${key}`);
        if (opts.length === 0) continue;
        outs = outs.flatMap((o) => opts.map((x) => ({ ...o, [key]: x })));
      }
      return outs as CallValue[];
    }
    return [value];
  };
  const seen = new Set<string>();
  const outcomes: Record<string, CallValue>[] = [];
  for (const outcome of expandValue(arg, "")) {
    const key = JSON.stringify(outcome);
    if (seen.has(key)) continue;
    seen.add(key);
    outcomes.push(outcome as Record<string, CallValue>);
  }
  return { outcomes, dynamic, bare };
}
