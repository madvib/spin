import type { ThemeDocument } from "./pipeline/types.ts";

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Layer `override` over `base`, without mutating either.
 *
 * Groups recurse; a leaf carrying `$value` replaces in full; `$extensions`
 * always merges; `$extends` is skipped (never carried forward).
 */
export function mergeThemeDocuments(
  base: ThemeDocument,
  override: ThemeDocument,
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
    if (
      isPlainObject(current) &&
      isPlainObject(value) &&
      (key === "$extensions" || !Object.hasOwn(value, "$value"))
    ) {
      out[key] = mergeThemeDocuments(
        current as ThemeDocument,
        value as ThemeDocument,
      );
    } else {
      out[key] = structuredClone(value);
    }
  }
  return out;
}
