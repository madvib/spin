import type { ThemeDocument } from "./pipeline/types.ts";

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function fontWeightOf(entry: Record<string, unknown>): string {
  return typeof entry["weight"] === "string" ? entry["weight"] : "400";
}

function fontStyleOf(entry: Record<string, unknown>): string {
  return typeof entry["style"] === "string" ? entry["style"] : "normal";
}

function fontSubsetOf(entry: Record<string, unknown>): string {
  const source = isPlainObject(entry["source"]) ? entry["source"] : undefined;
  if (typeof source?.["subset"] === "string") return `source:${source["subset"]}`;
  return typeof entry["unicodeRange"] === "string"
    ? `range:${entry["unicodeRange"]}`
    : "";
}

function fontFaceKey(entry: Record<string, unknown>): string | null {
  if (typeof entry["family"] !== "string") return null;
  return `${entry["family"]}\0${fontWeightOf(entry)}\0${fontStyleOf(entry)}\0${fontSubsetOf(entry)}`;
}

function isFontRemoval(entry: unknown): entry is Record<string, unknown> {
  return isPlainObject(entry) && entry["remove"] === true && typeof entry["family"] === "string";
}

function removalMatches(removal: Record<string, unknown>, entry: Record<string, unknown>): boolean {
  if (removal["family"] !== entry["family"]) return false;
  if (removal["weight"] !== undefined && removal["weight"] !== fontWeightOf(entry)) return false;
  if (removal["style"] !== undefined && removal["style"] !== fontStyleOf(entry)) return false;
  if (removal["unicodeRange"] !== undefined && removal["unicodeRange"] !== entry["unicodeRange"]) {
    return false;
  }
  if (isPlainObject(removal["source"]) && typeof removal["source"]["subset"] === "string") {
    const entrySource = isPlainObject(entry["source"]) ? entry["source"] : undefined;
    if (removal["source"]["subset"] !== entrySource?.["subset"]) return false;
  }
  return true;
}

/**
 * Merge the font list a child declares over its parent's. Faces replace by
 * identity (`family`, weight, style, subset), removals use `{ family, remove: true }`
 * with optional selectors, and sibling faces survive.
 */
function mergeFontLists(base: readonly unknown[], override: readonly unknown[]): unknown[] {
  const out: unknown[] = base
    .filter((entry) => !isFontRemoval(entry))
    .map((entry) => structuredClone(entry));
  for (const entry of override) {
    if (isFontRemoval(entry)) {
      for (let i = out.length - 1; i >= 0; i--) {
        const held = out[i];
        if (isPlainObject(held) && removalMatches(entry, held)) out.splice(i, 1);
      }
      continue;
    }
    if (!isPlainObject(entry)) {
      out.push(structuredClone(entry));
      continue;
    }
    const key = fontFaceKey(entry);
    let placed = false;
    if (key !== null) {
      for (let i = 0; i < out.length; i++) {
        const held = out[i];
        if (isPlainObject(held) && fontFaceKey(held) === key) {
          out[i] = structuredClone(entry);
          placed = true;
          break;
        }
      }
    }
    if (!placed) out.push(structuredClone(entry));
  }
  return out;
}

function isFontListPath(path: readonly string[], key: string): boolean {
  return key === "fonts" && path.length === 2 && path[0] === "$extensions" && path[1] === "spin";
}

function mergeAt(
  base: ThemeDocument,
  override: ThemeDocument,
  path: readonly string[],
): ThemeDocument {
  const out: Record<string, unknown> = structuredClone(
    isPlainObject(base) ? base : {},
  );
  const over: Record<string, unknown> = isPlainObject(override)
    ? override
    : {};
  for (const [key, value] of Object.entries(over)) {
    if (key === "$extends") continue;
    const current = out[key];
    if (isFontListPath(path, key) && Array.isArray(value)) {
      out[key] = mergeFontLists(Array.isArray(current) ? current : [], value);
      continue;
    }
    if (
      isPlainObject(current) &&
      isPlainObject(value) &&
      (key === "$extensions" || !Object.hasOwn(value, "$value"))
    ) {
      out[key] = mergeAt(
        current as ThemeDocument,
        value as ThemeDocument,
        [...path, key],
      );
    } else {
      out[key] = structuredClone(value);
    }
  }
  return out;
}

/**
 * Layer `override` over `base`, without mutating either.
 *
 * Groups recurse; a leaf carrying `$value` replaces in full; `$extensions`
 * always merges (font lists merge by face identity); `$extends` is skipped
 * (never carried forward).
 */
export function mergeThemeDocuments(
  base: ThemeDocument,
  override: ThemeDocument,
): ThemeDocument {
  return mergeAt(base, override, []);
}
