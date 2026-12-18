import { validateTheme } from "@spinjs/theme";
import type { Mode, ThemeReport } from "@spinjs/theme";

/** Serialize a document as edited. */
function stringify(doc: unknown): string {
  return JSON.stringify(doc, null, 2);
}

/** Visit every record in a parsed document, depth-capped. */
function walkJson(
  node: unknown,
  visit: (record: Record<string, unknown>) => void,
  maxDepth: number,
  depth = 0,
): void {
  if (depth > maxDepth || typeof node !== "object" || node === null) return;
  if (Array.isArray(node)) {
    for (const item of node) walkJson(item, visit, maxDepth, depth + 1);
    return;
  }
  const record = node as Record<string, unknown>;
  visit(record);
  for (const key of Object.keys(record)) {
    if (key.startsWith("$")) continue;
    walkJson(record[key], visit, maxDepth, depth + 1);
  }
}

/** Coerce a control's string to the JSON type `type` names. */
function coerceByType(type: string, value: string): unknown {
  if (type === "boolean") {
    if (value.trim() === "true") return true;
    if (value.trim() === "false") return false;
  }
  if (
    type === "number" && value.trim() !== "" &&
    !Number.isNaN(Number(value))
  ) {
    return Number(value);
  }
  return value;
}

/** Ask the theme module what is wrong with this document. */
export function analyzeTheme(text: string): ThemeReport {
  return validateTheme(text);
}

/** Count `$value` nodes — the tokens the author wrote, before expansion. */
export function authoredLeafCount(text: string): number {
  let doc: unknown;
  try {
    doc = JSON.parse(text) as unknown;
  } catch {
    return 0;
  }
  let count = 0;
  walkJson(doc, (record) => {
    if ("$value" in record) count += 1;
  }, 64);
  return count;
}

/**
 * Modes the document declares: its root `modes`, else both if any token
 * carries a `$modes.dark` override, else light only.
 */
export function declaredModes(text: string): Mode[] {
  let doc: Record<string, unknown>;
  try {
    doc = JSON.parse(text) as Record<string, unknown>;
  } catch {
    return ["light", "dark"];
  }
  const modes = doc["modes"];
  if (
    Array.isArray(modes) &&
    modes.length > 0 &&
    modes.every((mode) => mode === "light" || mode === "dark")
  ) {
    return modes as Mode[];
  }
  let hasDark = false;
  walkJson(doc, (record) => {
    const modesNode = record["$modes"];
    if (
      typeof modesNode === "object" &&
      modesNode !== null &&
      !Array.isArray(modesNode) &&
      Object.prototype.hasOwnProperty.call(modesNode, "dark")
    ) {
      hasDark = true;
    }
  }, 24);
  return hasDark ? ["light", "dark"] : ["light"];
}

export function addMode(text: string, mode: "light" | "dark"): string {
  const doc = JSON.parse(text) as Record<string, unknown>;
  const current = declaredModes(text);
  const next = current.includes(mode) ? current : [...current, mode];
  doc["modes"] = next;
  return stringify(doc);
}

export function removeMode(text: string, mode: "light" | "dark"): string {
  const doc = JSON.parse(text) as Record<string, unknown>;
  const current = declaredModes(text);
  const next = current.filter((m) => m !== mode);
  if (next.length === 0) throw new Error("cannot remove the last mode");
  doc["modes"] = next;
  walkJson(doc, (record) => {
    const modesNode = record["$modes"];
    if (
      typeof modesNode === "object" &&
      modesNode !== null &&
      !Array.isArray(modesNode)
    ) {
      delete (modesNode as Record<string, unknown>)[mode];
      if (Object.keys(modesNode as Record<string, unknown>).length === 0) {
        delete record["$modes"];
      }
    }
  }, 24);
  return stringify(doc);
}

/** Wanted mode if served, else the theme's first mode. */
export function resolveMode(
  modes: readonly Mode[],
  wanted: Mode,
): Mode {
  if (modes.includes(wanted)) return wanted;
  return modes[0] ?? "light";
}

export type FileState = "saved" | "unsaved" | "changed";

/**
 * File moved under the studio (`changed`) outranks unsaved edits: the save
 * that would overwrite it is refused either way.
 */
export function fileState(
  edited: string | undefined,
  written: string | undefined,
  onDisk: string | undefined,
): FileState {
  if (onDisk !== undefined && written !== undefined && onDisk !== written) {
    return "changed";
  }
  if (edited !== written) return "unsaved";
  return "saved";
}

/** True when the file holds something other than the studio's last write. */
export function fileMoved(
  written: string | undefined,
  onDisk: string | undefined,
): boolean {
  if (written === undefined || onDisk === undefined) return false;
  return written !== onDisk;
}

/** The words the studio's status line reads for a state. */
export function stateLabel(state: FileState): string {
  if (state === "unsaved") return "unsaved changes";
  if (state === "changed") return "changed on disk";
  return "saved";
}

/** Where a value can live on a token: its `$value`, or a mode's `$modes` entry. */
export type EditSlot = "base" | "light" | "dark";

/**
 * Set one token's value in one slot. A mode value equal to the base is
 * dropped rather than stored.
 */
export function setToken(
  text: string,
  path: string[],
  value: string,
  mode: EditSlot,
): string {
  const doc = JSON.parse(text) as Record<string, unknown>;
  let node: unknown = doc;
  for (const segment of path) {
    if (typeof node !== "object" || node === null) {
      throw new Error(`token ${path.join(".")} does not resolve to a value`);
    }
    node = (node as Record<string, unknown>)[segment];
  }
  if (typeof node !== "object" || node === null || !("$value" in node)) {
    throw new Error(`token ${path.join(".")} has no editable value`);
  }
  const leaf = node as Record<string, unknown>;
  const next = coerceByType(typeof leaf["$value"], value);

  if (mode === "base") {
    leaf["$value"] = next;
    return stringify(doc);
  }

  const modes = (leaf["$modes"] ?? {}) as Record<string, unknown>;
  if (next === leaf["$value"]) {
    delete modes[mode];
  } else {
    modes[mode] = next;
  }
  if (Object.keys(modes).length === 0) {
    delete leaf["$modes"];
  } else {
    leaf["$modes"] = modes;
  }
  return stringify(doc);
}

/**
 * Apply several edits as one document; a failing path refuses the batch.
 */
export function applyEdits(
  text: string,
  edits: readonly { path: readonly string[]; value: string }[],
  mode: EditSlot,
): string {
  let doc = text;
  for (const edit of edits) {
    doc = setToken(doc, [...edit.path], edit.value, mode);
  }
  return doc;
}

/**
 * Insert a token at a missing path, building groups on the way down.
 * Refuses (throws) when a token already stands at or across the path.
 */
export function createToken(
  text: string,
  path: readonly string[],
  type: string,
  value: string,
): string {
  const doc = JSON.parse(text) as Record<string, unknown>;
  let node = doc;
  for (const segment of path.slice(0, -1)) {
    const next = node[segment];
    if (next === undefined) {
      const group: Record<string, unknown> = {};
      node[segment] = group;
      node = group;
    } else if (
      typeof next === "object" && next !== null && !("$value" in next)
    ) {
      node = next as Record<string, unknown>;
    } else {
      throw new Error(
        `token ${path.join(".")} cannot stand inside token ${
          path.slice(0, -1).join(".")
        }`,
      );
    }
  }
  const last = path[path.length - 1];
  if (last === undefined) {
    throw new Error("createToken needs a path to create at");
  }
  if (node[last] !== undefined) {
    throw new Error(`token ${path.join(".")} already exists`);
  }
  node[last] = { $type: type, $value: coerceByType(type, value) };
  return stringify(doc);
}

/** Remove a token leaf, and any group along its path that now holds nothing. */
export function deleteToken(
  text: string,
  path: readonly string[],
): string {
  const doc = JSON.parse(text) as Record<string, unknown>;
  function removeAt(
    node: Record<string, unknown>,
    segments: readonly string[],
  ): boolean {
    const [head, ...tail] = segments;
    if (head === undefined) return false;
    const child = node[head];
    if (typeof child !== "object" || child === null) return false;
    if (tail.length === 0) {
      if (!("$value" in child)) return false;
      delete node[head];
      return true;
    }
    if ("$value" in child) return false;
    const group = child as Record<string, unknown>;
    if (!removeAt(group, tail)) return false;
    const remaining = Object.keys(group).filter((k) => !k.startsWith("$"));
    if (remaining.length === 0) {
      delete node[head];
    }
    return true;
  }
  removeAt(doc, path);
  return stringify(doc);
}
