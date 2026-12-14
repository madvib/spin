/**
 * DTCG JSON -> `TokenTree`. Strict (unknown `$type`, missing `$value`, or a
 * half-token object fails) and total: `parseTokens`/`parseDocument` never
 * throw, they return `{ ok: false, error }`.
 */
import {
  type ParseResult,
  TOKEN_TYPES,
  type TokenGroup,
  type TokenLeaf,
  type TokenNode,
  type TokenTree,
  type TokenType,
} from "./types.ts";
import { expandExtends } from "../extends.ts";
import { MODES, type Mode } from "../modes.ts";

const TYPE_SET: Record<TokenType, true> = Object.fromEntries(
  TOKEN_TYPES.map((type) => [type, true]),
) as Record<TokenType, true>;

/** True when `value` names a token type in the closed vocabulary. */
export function isTokenType(value: unknown): value is TokenType {
  return typeof value === "string" && Object.hasOwn(TYPE_SET, value);
}

/** Keys DTCG reserves; every other key at a level is a child token or group. */
const RESERVED: Record<string, true> = {
  $value: true,
  $type: true,
  $description: true,
  $extensions: true,
  $deprecated: true,
  // Per-mode variants beside the base value; metadata, not a child group.
  $modes: true,
};

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** The non-reserved keys of a level: the names of its children. */
function childKeys(node: Record<string, unknown>): string[] {
  return Object.keys(node).filter((key) => !Object.hasOwn(RESERVED, key));
}

/** DTCG dotted path of a node, for error messages. */
function dotted(path: string[]): string {
  return path.join(".");
}

/** `JSON.stringify` that cannot throw on BigInt/cyclic declared `$type`s. */
function show(value: unknown): string {
  try {
    return JSON.stringify(value) ?? String(value);
  } catch {
    return typeof value;
  }
}

/** The target of a whole-token alias (`"{font.style.body}"`), else null. */
function aliasTarget(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const match = /^\{([^{}]+)\}$/.exec(value.trim());
  return match === null ? null : (match[1] as string).trim();
}

type Built =
  | { ok: true; node: TokenNode; leaves: number }
  | { ok: false; error: string };

/**
 * A composite token type (`typography`, `border`): the leaf fields it fans
 * out to, in order, and each field's token type.
 */
interface CompositeSpec {
  readonly type: TokenType;
  readonly fields: readonly string[];
  readonly fieldTypes: Record<string, TokenType>;
  /** Count word for errors: "five-field", "three-field". */
  readonly countWord: string;
  /** The alias-kind noun for errors: "whole-style", "whole-border". */
  readonly aliasKind: string;
  /** Example whole-token alias for errors, without braces. */
  readonly aliasExample: string;
}

const STYLE_SPEC: CompositeSpec = {
  type: "typography",
  fields: ["family", "size", "weight", "tracking", "leading"],
  fieldTypes: {
    family: "fontFamily",
    size: "dimension",
    weight: "fontWeight",
    tracking: "dimension",
    leading: "dimension",
  },
  countWord: "five",
  aliasKind: "whole-style",
  aliasExample: "font.style.body",
};

const BORDER_SPEC: CompositeSpec = {
  type: "border",
  fields: ["width", "style", "color"],
  fieldTypes: {
    width: "dimension",
    style: "strokeStyle",
    color: "color",
  },
  countWord: "three",
  aliasKind: "whole-border",
  aliasExample: "border.style.solid",
};

/** `a, b and c` — the exact-field list in composite error messages. */
function fieldList(fields: readonly string[]): string {
  return `${fields.slice(0, -1).join(", ")} and ${fields[fields.length - 1]}`;
}

/**
 * Expand one composite token to its leaf group, whatever form authored it:
 * a composite object states the fields outright; a whole-token alias fans
 * out to the target's fields, so downstream cannot tell the two apart.
 */
function buildCompositeTuple(
  spec: CompositeSpec,
  raw: Record<string, unknown>,
  path: string[],
  description: string | undefined,
): Built {
  const here = dotted(path);
  const value = raw["$value"];
  const malformed = () =>
    `token "${here}" declares $type "${spec.type}" with a $value that is neither a ${spec.countWord}-field object nor a ${spec.aliasKind} alias like "{${spec.aliasExample}}"`;

  let composite: Record<string, unknown>;
  const target = aliasTarget(value);
  if (target !== null) {
    composite = {};
    for (const field of spec.fields) composite[field] = `{${target}.${field}}`;
  } else if (isPlainObject(value)) {
    composite = value as Record<string, unknown>;
    const complete = spec.fields.every((field) =>
      Object.hasOwn(composite, field)
    ) &&
      Object.keys(composite).every((key) =>
        Object.hasOwn(spec.fieldTypes, key)
      );
    if (!complete) {
      return {
        ok: false,
        error:
          `token "${here}" declares $type "${spec.type}" with an object $value that must hold exactly ${fieldList(spec.fields)}`,
      };
    }
  } else {
    return { ok: false, error: malformed() };
  }
  return buildCompositeGroup(spec, raw, path, description, composite);
}

function buildCompositeGroup(
  spec: CompositeSpec,
  raw: Record<string, unknown>,
  path: string[],
  description: string | undefined,
  composite: Record<string, unknown>,
): Built {
  const group: TokenGroup = {
    kind: "group",
    name: path[path.length - 1] as string,
    path,
    children: [],
  };
  group.type = spec.type;
  if (description !== undefined) group.description = description;
  // A composite tuple varies as one: `$modes` beside it belongs to every field.
  const modes = isPlainObject(raw["$modes"])
    ? raw["$modes"] as Record<string, unknown>
    : undefined;
  for (const field of spec.fields) {
    const leaf: TokenLeaf = {
      kind: "token",
      name: field,
      path: [...path, field],
      type: spec.fieldTypes[field] as TokenType,
      value: composite[field],
    };
    if (modes !== undefined) leaf.modes = modes;
    group.children.push(leaf);
  }
  return { ok: true, node: group, leaves: group.children.length };
}

/**
 * Classify one object as a leaf (`$value`) or a group (children) and build it.
 * A token with no `$type` inherits the closest ancestor group's (DTCG 2025.10
 * §6.7); a group that declares one replaces it for its subtree.
 */
function buildNode(
  raw: unknown,
  path: string[],
  inherited: TokenType | null,
): Built {
  if (!isPlainObject(raw)) {
    return {
      ok: false,
      error: `token "${dotted(path)}" must be an object`,
    };
  }

  const here = dotted(path);
  const hasValue = Object.hasOwn(raw, "$value");
  const names = childKeys(raw);

  if (hasValue && names.length > 0) {
    return {
      ok: false,
      error: `token "${here}" declares "$value" and also child tokens (${
        names.join(", ")
      })`,
    };
  }

  if (!hasValue && names.length === 0) {
    return { ok: false, error: `token "${here}" is missing "$value"` };
  }

  const declared = raw["$type"];
  if (declared !== undefined && !isTokenType(declared)) {
    return {
      ok: false,
      error: `token "${here}" has unknown $type ${
        show(declared)
      }; expected one of ${TOKEN_TYPES.join(", ")}`,
    };
  }

  const description = typeof raw["$description"] === "string"
    ? raw["$description"]
    : undefined;

  if (!hasValue) {
    const group: TokenGroup = {
      kind: "group",
      name: path[path.length - 1] as string,
      path,
      children: [],
    };
    if (declared !== undefined) group.type = declared;
    if (description !== undefined) group.description = description;

    const below = declared ?? inherited;
    let leaves = 0;
    for (const name of names) {
      const child = buildNode(raw[name] as unknown, [...path, name], below);
      if (!child.ok) return { ok: false, error: child.error };
      leaves += child.leaves;
      group.children.push(child.node);
    }
    return { ok: true, node: group, leaves };
  }

  // A typography token is always its leaf group (object, group, or alias).
  if (declared === "typography") {
    return buildCompositeTuple(STYLE_SPEC, raw, path, description);
  }

  // A border token is its leaf group only as an object or whole alias; any
  // other `$value` stays a plain leaf, as before.
  if (
    declared === "border" &&
    (isPlainObject(raw["$value"]) || aliasTarget(raw["$value"]) !== null)
  ) {
    return buildCompositeTuple(BORDER_SPEC, raw, path, description);
  }

  const type = declared ?? inherited;
  if (type === null) {
    return {
      ok: false,
      error:
        `token "${here}" is missing "$type" and no parent group declares one`,
    };
  }

  const leaf: TokenLeaf = {
    kind: "token",
    name: path[path.length - 1] as string,
    path,
    type,
    value: raw["$value"],
  };
  if (description !== undefined) leaf.description = description;
  if (isPlainObject(raw["$modes"])) {
    leaf.modes = raw["$modes"] as Record<string, unknown>;
  }

  return { ok: true, node: leaf, leaves: 1 };
}

/** Root document keys that are metadata, not tokens. */
const DOCUMENT_KEYS: Record<string, true> = { modes: true, $extends: true };

/**
 * Parse a DTCG document (JSON string or decoded object) into a token forest.
 * Malformed JSON, a non-object root, no token leaves, `$value` beside
 * children, or a `$type` outside the closed vocabulary all return
 * `{ ok: false }`. Never throws.
 */
export function parseTokens(input: string | unknown): ParseResult {
  try {
    return parseTokensInner(input);
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

function parseTokensInner(input: string | unknown): ParseResult {
  let doc: unknown = input;

  if (typeof input === "string") {
    try {
      doc = JSON.parse(input);
    } catch (err) {
      const detail = err instanceof Error ? err.message : String(err);
      return { ok: false, error: `invalid JSON: ${detail}` };
    }
  }

  if (!isPlainObject(doc)) {
    return {
      ok: false,
      error: `token document must be a JSON object, received ${
        Array.isArray(doc) ? "array" : typeof doc
      }`,
    };
  }

  // Expansion is total: every stage below sees the vendored document.
  let document: Record<string, unknown> = doc;
  if (typeof document["$extends"] === "string") {
    try {
      document = expandExtends(document);
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : String(err),
      };
    }
  }

  const names = childKeys(document).filter((key) =>
    !Object.hasOwn(DOCUMENT_KEYS, key)
  );
  if (names.length === 0) {
    return { ok: false, error: "token document contains no tokens" };
  }

  const tree: TokenTree = [];
  let leaves = 0;

  for (const name of names) {
    const built = buildNode(document[name] as unknown, [name], null);
    if (!built.ok) return { ok: false, error: built.error };
    leaves += built.leaves;
    tree.push(built.node);
  }

  if (leaves === 0) {
    return { ok: false, error: "token document contains no token leaves" };
  }

  return { ok: true, tree };
}

/** The modes a document declares, as authored: a non-empty canonical subset. */
export type DocumentModes =
  | readonly ["light"]
  | readonly ["dark"]
  | readonly [
    "light",
    "dark",
  ];

/** A document's tokens and its extensions, both from one parse. */
export type DocumentResult =
  | {
    readonly ok: true;
    readonly tree: TokenTree;
    /** Whatever the document declared under `$extensions`. */
    readonly extensions: Record<string, unknown>;
    /** Root `modes` when well-formed; `undefined` when undeclared/malformed. */
    readonly modes: DocumentModes | undefined;
  }
  | { readonly ok: false; readonly error: string };

/** Parse a document into its token tree, `$extensions`, and root `modes`. */
export function parseDocument(input: string | unknown): DocumentResult {
  try {
    return parseDocumentInner(input);
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

function parseDocumentInner(input: string | unknown): DocumentResult {
  const parsed = parseTokens(input);
  if (!parsed.ok) return { ok: false, error: parsed.error };
  const doc = typeof input === "string" ? safeParse(input) : input;
  const extensions = isPlainObject(doc) ? doc["$extensions"] : undefined;
  return {
    ok: true,
    tree: parsed.tree,
    modes: readModes(doc),
    extensions: isPlainObject(extensions)
      ? extensions as Record<string, unknown>
      : {},
  };
}

/**
 * The modes a document declares at its root, canonicalized to `MODES` order
 * with duplicates dropped; `undefined` when absent or malformed (any entry
 * outside the closed set rejects the whole value).
 */
function readModes(doc: unknown): DocumentModes | undefined {
  if (!isPlainObject(doc)) return undefined;
  const raw = doc["modes"];
  if (raw === undefined) return undefined;
  if (
    !Array.isArray(raw) || raw.length === 0 ||
    !raw.every((entry): entry is Mode =>
      typeof entry === "string" && (MODES as readonly string[]).includes(entry)
    )
  ) {
    return undefined;
  }
  const modes = MODES.filter((mode) => raw.includes(mode));
  if (modes.length === 2) return ["light", "dark"];
  return modes[0] === "light" ? ["light"] : ["dark"];
}

/** Decode without re-throwing; `parseTokens` has already reported failure. */
function safeParse(input: string): unknown {
  try {
    return JSON.parse(input);
  } catch {
    return undefined;
  }
}
