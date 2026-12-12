/**
 * The prop grammar's coercion, owned by the syntax.
 *
 * One implementation serves every boundary: the parser calls in at build
 * time to turn a declared prop's text into a value, and the element bridge
 * builds its attribute parsers here. No other module parses a prop's text
 * form — the scalar and object-array branches below are the only ones.
 *
 * The module is deliberately pure (no signals, no DOM) so the runtime can
 * depend on it without a cycle back.
 */


/**
 * bool: presence (`""`, `"true"`) is true, `"false"` is false, absence
 * (attribute removed) is the fallback, anything else is the fallback.
 */
/**
 * The initial-value twin of a prop: `value` -> `defaultValue`.
 *
 * The convention is the framework's: a host that writes `value` owns the
 * value, and a host that writes only `defaultValue` seeds it. Resolving
 * the twin before the machine's factory is called means the machine's
 * arguments are the live values, and the machine never sees the twin.
 */
export function defaultTwin(prop: string): string {
  return `default${prop.charAt(0).toUpperCase()}${prop.slice(1)}`;
}

/**
 * Resolve the twins in a prop bag: for each `defaultX`, the prop `X`
 * falls back to it.
 *
 * The fallback applies only when the host did not write `X`: a host
 * that writes the live prop owns the value, and a host that writes only
 * the twin seeds it. The bag is read live, so the resolution is a copy
 * — the host's own bag is never mutated.
 */
export function resolveTwins(
  props: Record<string, unknown>,
  authored?: (name: string) => boolean,
): Record<string, unknown> {
  const out: Record<string, unknown> = { ...props };
  for (const key of Object.keys(props)) {
    if (!key.startsWith("default")) continue;
    const twin = key.charAt(7).toLowerCase() + key.slice(8);
    // The live prop wins when the HOST wrote it: a host that writes
    // `value` owns the value. Otherwise the twin seeds it — whether the
    // host wrote the twin or the element merely DECLARED it as the
    // channel's default. A scope decl that says
    // `defaultValue: string = "[50]"` IS the channel's default; the
    // machine's own default stands only when the element declares no
    // twin at all.
    if (authored !== undefined && authored(twin)) continue;
    out[twin] = props[key];
  }
  return out;
}

/**
 * Whether a value is a plain record: an object, not null, not an array.
 * The components' props arrive as records; the framework's grammar
 * speaks in records, so the test belongs here.
 */
export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function coerceBool(
  raw: string | null | undefined,
  fallback: boolean | undefined,
): boolean | undefined {
  if (raw === null || raw === undefined) return fallback;
  if (raw === "" || raw === "true") return true;
  if (raw === "false") return false;
  return fallback;
}

/** string: absent is empty. */
export function coerceString(raw: string | null | undefined): string {
  return raw ?? "";
}

/** int: absent or malformed is the fallback, never NaN. */
export function coerceInt(
  raw: string | null | undefined,
  fallback: number | undefined,
): number | undefined {
  if (raw === null || raw === undefined) return fallback;
  const n = parseInt(raw, 10);
  return Number.isNaN(n) ? fallback : n;
}

/**
 * string[] from scope text: a bare comma list, or a bracketed one (`[a, b]`).
 * The grammar reserves top-level commas for prop separation, so the brackets
 * are optional.
 */
export function coerceList(raw: string | null | undefined): string[] {
  if (raw === null || raw === undefined || raw === "") return [];
  const trimmed = raw.trim();
  const inner = trimmed.startsWith("[") && trimmed.endsWith("]")
    ? trimmed.slice(1, -1)
    : trimmed;
  return inner.split(",").map((part) => part.trim()).filter((part) =>
    part.length > 0
  );
}

/** A JSON-encoded array; malformed or non-array is the fallback. */
export function coerceJsonArray(
  raw: string | null | undefined,
  fallback: unknown[],
): unknown[] {
  if (raw === null || raw === undefined || raw === "") return fallback;
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

/**
 * Object-array items: plain objects survive, the rest drop; declared `int`
 * fields coerce, malformed becoming `undefined`.
 */
export function coerceObjectArrayItems(
  value: unknown,
  fallback: unknown[],
  fields?: readonly { readonly name: string; readonly type: string }[],
): Record<string, unknown>[] {
  if (!Array.isArray(value)) return fallback as Record<string, unknown>[];
  const out: Record<string, unknown>[] = [];
  for (const item of value) {
    if (item === null || typeof item !== "object" || Array.isArray(item)) {
      continue;
    }
    const obj: Record<string, unknown> = {
      ...(item as Record<string, unknown>),
    };
    if (fields) {
      for (const field of fields) {
        if (field.type === "int") {
          const v = obj[field.name];
          const n = typeof v === "number" ? v : parseInt(String(v), 10);
          obj[field.name] = Number.isNaN(n) ? undefined : n;
        }
      }
    }
    out.push(obj);
  }
  return out;
}

/** An HTML attribute to a prop value: JSON when bracketed, raw otherwise. */
export function coerceAttrValue(raw: string | null): unknown {
  if (raw === null) return undefined;
  if (raw === "") return "";
  const first = raw[0];
  if (first === "[" || first === "{") {
    try {
      return JSON.parse(raw) as unknown;
    } catch {
      return raw;
    }
  }
  return raw;
}

/** One declared SFC prop: name plus its declared type text, when known. */
export interface SfcPropDecl {
  readonly name: string;
  readonly type?: string;
}

/**
 * The `props()` script binding's runtime half: hosts write element props,
 * the element reads them merged over the script's declared defaults.
 * Reads stay live — each declared key is a getter over the host bag, so
 * template expressions subscribe to the same signals the bridge reads.
 * String values written through attributes coerce by declared type;
 * property writes (already typed) pass through.
 */
export function resolveSfcProps(
  decl: readonly SfcPropDecl[],
  defaults: Record<string, unknown>,
  read: () => Record<string, unknown>,
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const field of decl) {
    if (Object.prototype.hasOwnProperty.call(out, field.name)) continue;
    Object.defineProperty(out, field.name, {
      enumerable: true,
      configurable: true,
      get: () => {
        const bag = resolveTwins(read());
        const raw = bag[field.name];
        const fallback = defaults[field.name];
        if (raw === undefined) return fallback;
        if (typeof raw !== "string") return raw;
        const type = field.type ?? "";
        if (type === "boolean") return coerceBool(raw, fallback === true);
        if (type === "number") return coerceInt(raw, fallback as number | undefined);
        if (type === "string") return raw;
        if (type.endsWith("[]")) {
          const arr = coerceJsonArray(raw, []);
          return arr.length > 0 || raw.trim().startsWith("[") ? arr : coerceList(raw);
        }
        return raw;
      },
    });
  }
  return out;
}

/**
 * Script-binding face of `const props = props<Props>({ ...defaults })`.
 * Never called at runtime: the compiler wires the binding itself.
 */
export function props<T extends object>(defaults?: T): T {
  void defaults;
  throw new Error(
    "[spin] props() is a <script> binding compiled by spin-components; the element wires it from host props",
  );
}

