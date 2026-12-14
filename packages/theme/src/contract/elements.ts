/**
 * Per-element token groups: a theme may omit every one (primitives then
 * fall back per `ElementDeclaration.fallback`); a language states all.
 */

import elements from "../base/elements.json" with { type: "json" };
import reference from "../base/reference.json" with { type: "json" };
import { aliasTarget } from "../pipeline/resolve.ts";
import { asRecord } from "../json.ts";
import type { TokenType } from "../pipeline/types.ts";

/** One thing an element owns, and everything a language states for it. */
export interface ElementDeclaration {
  /** The group the token lives in — `card`, `alert`, `field`. */
  readonly group: string;
  /** The element that spends it. The same name as the group, always. */
  readonly element: string;
  /** The dotted path, e.g. `card.padding`. */
  readonly path: string;
  readonly type: TokenType;
  /** Language literal value: never an alias string. */
  readonly value: string | number | boolean;
  readonly doc: string;
  /** Global path used when omitted; absent when the browser default is right. */
  readonly fallback?: string;
}

/** One scalar leaf the documents state: its path, raw value, type, and doc. */
interface ScalarLeaf {
  readonly path: string[];
  readonly value: unknown;
  readonly type: TokenType;
  readonly doc: string;
}

/** Non-typography `$value` leaves under `groups`, in document order. */
function scalarLeaves(doc: unknown, groups: readonly string[]): ScalarLeaf[] {
  const out: ScalarLeaf[] = [];
  const root = asRecord(doc) ?? {};
  for (const group of groups) {
    const top = asRecord(root[group]);
    if (top === undefined) continue;
    walkScalar(top, [group], undefined, docOf(top), out);
  }
  return out;
}

/** The `$description` a raw node states, when it states one. */
function docOf(node: Record<string, unknown>): string | undefined {
  return typeof node.$description === "string" ? node.$description : undefined;
}

/** Depth-first: groups recurse with their `$type`, scalar leaves collect. */
function walkScalar(
  node: Record<string, unknown>,
  path: string[],
  inherited: TokenType | undefined,
  groupDoc: string | undefined,
  out: ScalarLeaf[],
): void {
  const type = typeof node.$type === "string"
    ? (node.$type as TokenType)
    : inherited;
  if (Object.hasOwn(node, "$value")) {
    if (type !== undefined && type !== "typography") {
      out.push({
        path,
        value: node.$value,
        type,
        doc: docOf(node) ?? groupDoc ?? path.join("."),
      });
    }
    return;
  }
  for (const key of Object.keys(node)) {
    if (key.startsWith("$")) continue;
    const child = asRecord(node[key]);
    if (child === undefined) continue;
    walkScalar(child, [...path, key], type, groupDoc, out);
  }
}

/**
 * Literals for alias targets the reference scales do not state (ink and
 * elevation live in the languages, not the reference).
 */
const LANGUAGE_LITERALS: Record<string, string> = {
  "color.border": "#e5e5e5",
  "color.border-strong": "#999999",
  "color.primary": "#2563eb",
  "color.surface-sunken": "#f0f0f0",
};

/** Whether `value` is a scalar token value. */
function isScalar(value: unknown): value is string | number | boolean {
  return (
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean"
  );
}

/** Max alias hops followed when resolving a reference target. */
const MAX_ALIAS_HOPS = 8;

/** Follow an alias target through the reference scales to its literal. */
function resolveReference(
  target: string,
): string | number | boolean | undefined {
  let current: string | undefined = target;
  for (let hop = 0; hop < MAX_ALIAS_HOPS && current !== undefined; hop += 1) {
    let node: unknown = reference;
    for (const segment of current.split(".")) {
      const record = asRecord(node);
      if (record === undefined) {
        node = undefined;
        break;
      }
      node = record[segment];
    }
    const value = asRecord(node)?.$value;
    if (!isScalar(value)) return undefined;
    const next = aliasTarget(value);
    if (next === null) return value;
    current = next;
  }
  return undefined;
}

/**
 * The literal a language states for a raw `$value`. Shadow values rest at
 * `none`: the languages state no ladder to spend.
 */
function languageValue(
  type: TokenType,
  raw: unknown,
): string | number | boolean {
  const target = aliasTarget(raw);
  if (target === null) {
    if (type === "shadow") return "none";
    if (isScalar(raw)) return raw;
    throw new Error(`contract: no language literal for ${JSON.stringify(raw)}`);
  }
  if (type === "shadow" || target.startsWith("shadow.")) return "none";
  const literal = LANGUAGE_LITERALS[target] ?? resolveReference(target);
  if (literal !== undefined) return literal;
  throw new Error(
    `contract: element token aliases an unknown target {${target}}`,
  );
}

/** Per-element groups, derived from the shipped DTCG (icon ladder, link). */
export const ELEMENT_ROLES: readonly ElementDeclaration[] = [
  ...scalarLeaves(reference, ["icon"]),
  ...scalarLeaves(elements, ["link"]),
].map((leaf) => {
  const target = aliasTarget(leaf.value);
  return {
    group: leaf.path[0] as string,
    element: leaf.path[0] as string,
    path: leaf.path.join("."),
    type: leaf.type,
    value: languageValue(leaf.type, leaf.value),
    doc: leaf.doc,
    ...(target === null ? {} : { fallback: target }),
  };
});

/** The paths of every per-element token. */
export function elementPaths(): readonly string[] {
  return ELEMENT_ROLES.map((role) => role.path);
}

