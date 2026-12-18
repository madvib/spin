/** Prop-text coercion: the one implementation every boundary calls. Pure — no signals, no DOM. */

/** The initial-value twin of a prop: `value` -> `defaultValue`. Host writing `value` owns it; writing only `defaultValue` seeds it. */
export function defaultTwin(prop: string): string {
  return `default${prop.charAt(0).toUpperCase()}${prop.slice(1)}`;
}

/** Resolve twins in a prop bag: each `defaultX` seeds `X` unless the host wrote `X`. Returns a copy. */
export function resolveTwins(
  props: Record<string, unknown>,
  authored?: (name: string) => boolean,
): Record<string, unknown> {
  const out: Record<string, unknown> = { ...props };
  for (const key of Object.keys(props)) {
    if (!key.startsWith("default")) continue;
    const twin = key.charAt(7).toLowerCase() + key.slice(8);
    if (authored !== undefined && authored(twin)) continue;
    out[twin] = props[key];
  }
  return out;
}

/** A plain record: an object, not null, not an array. */
export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** bool: `""`/`"true"` is true, `"false"` is false, anything else (incl. absence) is the fallback. */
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
 * Not the attribute grammar — attributes are JSON (`attrParsers["string[]"]`).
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
        // Same JSON grammar as `attrParsers`: malformed is `[]`, never a comma split.
        if (type === "string[]") return coerceJsonArray(raw, []);
        if (type.endsWith("[]")) {
          return coerceObjectArrayItems(coerceJsonArray(raw, []), []);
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

