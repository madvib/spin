/**
 * Token tree mutations. Ops return a result rather than throwing; inputs are
 * never mutated. Callers parse once, mutate, then serialise via `treeToJson`.
 */

import { requiredPaths } from "../contract/roles.ts";
import type { MutationErrorCode } from "../contract/errors.ts";
import { isTokenType } from "../pipeline/parse.ts";
import { asRecord } from "../json.ts";
import type {
  TokenGroup,
  TokenLeaf,
  TokenNode,
  TokenTree,
  TokenType,
} from "../pipeline/types.ts";


export interface MutationError {
  readonly ok: false;
  readonly code: MutationErrorCode;
  /** The token the failure concerns, dotted. Empty when the path itself is wrong. */
  readonly path: string;
  /** Human-readable specifics for this occurrence. */
  readonly detail: string;
}

export type MutationResult =
  | { ok: true; tree: TokenTree }
  | MutationError;

function fail(
  code: MutationErrorCode,
  path: readonly string[],
  detail: string,
): MutationError {
  return { ok: false, code, path: path.join("."), detail };
}

/** Optional leaf fields, copied: dropping `modes` would silently delete a document's dark values. */
function leafExtras(node: TokenLeaf): Partial<TokenLeaf> {
  return {
    ...(node.modes !== undefined ? { modes: { ...node.modes } } : {}),
    ...(node.description !== undefined
      ? { description: node.description }
      : {}),
  };
}

function cloneNode(node: TokenNode): TokenNode {
  if (node.kind === "token") {
    return {
      kind: "token",
      name: node.name,
      path: [...node.path],
      type: node.type,
      value: node.value,
      ...leafExtras(node),
    };
  }
  return {
    kind: "group",
    name: node.name,
    path: [...node.path],
    ...(node.type !== undefined ? { type: node.type } : {}),
    ...(node.description !== undefined
      ? { description: node.description }
      : {}),
    children: node.children.map(cloneNode),
  };
}

function cloneTree(tree: TokenTree): TokenTree {
  return tree.map(cloneNode);
}

/** Walk to the parent of `path`, creating missing groups. Callers pass a clone; it writes. */
function resolveParentForWrite(
  roots: TokenTree,
  path: string[],
): { ok: true; parent: TokenNode[]; name: string } | MutationError {
  if (path.length === 0) {
    return fail("empty-path", path, "path must name at least one segment");
  }
  let level: TokenNode[] = roots;
  for (const segment of path.slice(0, -1)) {
    let next = level.find((node) => node.name === segment);
    if (next === undefined) {
      const group: TokenGroup = {
        kind: "group",
        name: segment,
        path: [],
        children: [],
      };
      level.push(group);
      next = group;
    }
    if (next.kind !== "group") {
      return fail(
        "group-not-token",
        path,
        `passes through token "${next.path.join(".")}"`,
      );
    }
    level = next.children;
  }
  return { ok: true, parent: level, name: path[path.length - 1] as string };
}

function repath(nodes: TokenNode[], prefix: string[]): void {
  for (const node of nodes) {
    if (node.kind === "group") {
      node.path = [...prefix, node.name];
      repath(node.children, node.path);
    } else if (prefix.length > 0) {
      // Leaves sit flat under their root group while their paths nest:
      // `neutral.50` lives in `color` with path `[color, neutral, 50]`.
      // Only the root follows the parent; the rest is the leaf's own.
      node.path = [prefix[0] as string, ...node.path.slice(1)];
    } else {
      node.path = [node.name];
    }
  }
}

/**
 * Set a token's `$value` by DTCG path. Creates the token (and any missing
 * parent groups) when absent; the declared `$type` is required on creation
 * and must match when present.
 *
 * With `mode`, the value is written as that mode's override (`$modes.<mode>`);
 * equal to the base it removes the slot. A missing token cannot gain only an
 * override: set a base value first.
 */
export function setToken(
  tree: TokenTree,
  path: string[],
  value: unknown,
  type?: TokenType,
  mode?: string,
): MutationResult {
  const next = cloneTree(tree);
  const found = resolveParentForWrite(next, path);
  if (!found.ok) return found;
  const { parent, name } = found;
  const existing = parent.find((node) => node.name === name);
  if (existing !== undefined && existing.kind === "group") {
    return fail("group-not-token", path, "names a group, not a token");
  }
  if (existing !== undefined) {
    if (type !== undefined && type !== existing.type) {
      return fail(
        "type-mismatch",
        path,
        `is $${existing.type}, not $${type}`,
      );
    }
    if (mode !== undefined) {
      const modes = { ...existing.modes };
      if (JSON.stringify(value) === JSON.stringify(existing.value)) {
        delete modes[mode];
      } else {
        modes[mode] = value;
      }
      if (Object.keys(modes).length === 0) {
        delete existing.modes;
      } else {
        existing.modes = modes;
      }
      return { ok: true, tree: next };
    }
    existing.value = value;
    return { ok: true, tree: next };
  }
  if (mode !== undefined) {
    return fail(
      "missing-token",
      path,
      "has no base value to override — set the base value first",
    );
  }
  if (type === undefined || !isTokenType(type)) {
    return fail(
      "type-required",
      path,
      `needs a $type from the closed vocabulary`,
    );
  }
  const prefix = path.slice(0, -1);
  parent.push({
    kind: "token",
    name,
    path: [...prefix, name],
    type,
    value,
  });
  return { ok: true, tree: next };
}

/** Remove the token at `path`. Removing a group is refused: that is deletion, not editing. */
export function removeToken(
  tree: TokenTree,
  path: string[],
): MutationResult {
  // Invariant: a required token cannot be removed.
  const required = new Set(requiredPaths());
  if (required.has(path.join("."))) {
    return fail(
      "required-token",
      path,
      "this token is required; a theme without it does not build",
    );
  }
  const next = cloneTree(tree);
  const found = resolveParentForWrite(next, path);
  if (!found.ok) return found;
  const { parent, name } = found;
  const at = parent.findIndex((node) => node.name === name);
  if (at === -1) return fail("missing-token", path, "no token at this path");
  if (parent[at]?.kind === "group") {
    return fail("group-not-token", path, "names a group, not a token");
  }
  parent.splice(at, 1);
  return { ok: true, tree: next };
}

/** Move or rename the token at `from` to `to`, preserving `$type` and description. */
export function renameToken(
  tree: TokenTree,
  from: string[],
  to: string[],
): MutationResult {
  const next = cloneTree(tree);
  const source = resolveParentForWrite(next, from);
  if (!source.ok) return source;
  const moving = source.parent.find((node) => node.name === source.name);
  if (moving === undefined) {
    return fail("missing-token", from, "no token at this path");
  }
  if (moving.kind === "group") {
    return fail("group-not-token", from, "names a group, not a token");
  }
  const target = resolveParentForWrite(next, to);
  if (!target.ok) return target;
  if (target.parent.some((node) => node.name === target.name)) {
    return fail("occupied-target", to, "a token already exists here");
  }
  source.parent.splice(source.parent.indexOf(moving), 1);
  const leaf: TokenLeaf = {
    kind: "token",
    name: target.name,
    path: [...to],
    type: moving.type,
    value: moving.value,
    ...leafExtras(moving),
  };
  target.parent.push(leaf);
  repath(next, []);
  return { ok: true, tree: next };
}

/** Serialise a tree back to DTCG JSON text a theme file can store. */
export function treeToJson(tree: TokenTree): string {
  const doc: Record<string, unknown> = {};
  for (const node of tree) insertNode(doc, node);
  return JSON.stringify(doc, null, 2);
}

/** Walk `segments` into `record`, creating intermediate plain objects. */
function descend(
  record: Record<string, unknown>,
  segments: readonly string[],
): Record<string, unknown> {
  let level = record;
  for (const segment of segments) {
    const next = asRecord(level[segment]);
    if (next === undefined) {
      const fresh: Record<string, unknown> = {};
      level[segment] = fresh;
      level = fresh;
    } else {
      level = next;
    }
  }
  return level;
}

/**
 * Insert one node at its full path, creating intermediate objects. Invariant:
 * duplicate groups merge deeply and last token wins (a tree may hold two
 * groups of the same name; assigning would discard the first).
 */
function insertNode(doc: Record<string, unknown>, node: TokenNode): void {
  const level = descend(doc, node.path.slice(0, -1));
  const existing = asRecord(level[node.name]);
  if (node.kind === "group" && existing !== undefined) {
    deepMerge(existing, nodeToJson(node));
    return;
  }
  level[node.name] = nodeToJson(node);
}

/** Merge serialized groups: plain objects recurse, tokens (`$value`) replace. Last token wins. */
function deepMerge(
  into: Record<string, unknown>,
  from: unknown,
): void {
  const source = asRecord(from);
  if (source === undefined) return;
  for (const [key, value] of Object.entries(source)) {
    const current = into[key];
    const currentRecord = asRecord(current);
    const valueRecord = asRecord(value);
    if (
      currentRecord !== undefined && valueRecord !== undefined &&
      valueRecord["$value"] === undefined
    ) {
      deepMerge(currentRecord, value);
    } else {
      into[key] = value;
    }
  }
}

// Field order mirrors the parser's lists by test, not by shared constant.
const STYLE_FIELDS: readonly string[] = [
  "family",
  "size",
  "weight",
  "tracking",
  "leading",
];

/** Whether a group is a composite tuple: exactly `fields`, in order, one level below the group. */
function isTuple(node: TokenGroup, fields: readonly string[]): boolean {
  if (node.children.length !== fields.length) return false;
  return node.children.every((child, index) =>
    child.kind === "token" &&
    child.name === fields[index] &&
    child.path.length === node.path.length + 1 &&
    child.path[child.path.length - 1] === fields[index]
  );
}

/** The common target of a tuple's field aliases (`{x.a}`…`{x.c}` → `x`), when all share one. */
function sharedTarget(
  node: TokenGroup,
  fields: readonly string[],
): string | undefined {
  const targets: string[] = [];
  for (let i = 0; i < node.children.length; i++) {
    const field = fields[i];
    const child = node.children[i];
    if (field === undefined || child?.kind !== "token" || typeof child.value !== "string") return undefined;
    const match = /^\{([^{}]+)\}$/.exec(child.value.trim());
    if (match === null) return undefined;
    const target = (match[1] as string).trim();
    if (!target.endsWith(`.${field}`)) return undefined;
    targets.push(target.slice(0, target.length - field.length - 1));
  }
  const first = targets[0];
  if (first === undefined || first.length === 0) return undefined;
  return targets.every((target) => target === first) ? first : undefined;
}

/** Serialize a tuple as one composite `$type` token, or the whole-tuple alias when leaves share a target. */
function tupleToJson(
  node: TokenGroup,
  fields: readonly string[],
  type: string,
): unknown {
  const out: Record<string, unknown> = {
    $type: type,
  };
  if (node.description !== undefined) out.$description = node.description;
  const target = sharedTarget(node, fields);
  if (target !== undefined) {
    out.$value = `{${target}}`;
    return out;
  }
  const value: Record<string, unknown> = {};
  for (const child of node.children) {
    if (child.kind !== "token") continue;
    value[child.name] = child.value;
  }
  out.$value = value;
  // A `$modes` shared by all leaves is stated once beside the value.
  const modes = node.children[0]?.kind === "token"
    ? node.children[0].modes
    : undefined;
  if (
    modes !== undefined &&
    node.children.every((child) =>
      child.kind === "token" &&
      JSON.stringify(child.modes) === JSON.stringify(modes)
    )
  ) {
    out.$modes = modes;
  }
  return out;
}

const BORDER_FIELDS: readonly string[] = ["width", "style", "color"];

function nodeToJson(node: TokenNode): unknown {
  if (node.kind === "token") {
    const out: Record<string, unknown> = {
      $type: node.type,
      $value: node.value,
    };
    if (node.modes !== undefined) out.$modes = node.modes;
    if (node.description !== undefined) out.$description = node.description;
    return out;
  }
  // Tuples round-trip as the compact composite the parser expanded.
  if (isTuple(node, STYLE_FIELDS)) return tupleToJson(node, STYLE_FIELDS, "typography");
  if (isTuple(node, BORDER_FIELDS)) return tupleToJson(node, BORDER_FIELDS, "border");
  const out: Record<string, unknown> = {};
  if (node.type !== undefined) out.$type = node.type;
  for (const child of node.children) {
    // Children nest by full path relative to this group; the path is trusted.
    const rel = child.path.slice(node.path.length);
    const segments = rel.length > 0 ? rel : [child.name];
    descend(out, segments.slice(0, -1))[
      segments[segments.length - 1] as string
    ] = nodeToJson(child);
  }
  return out;
}
