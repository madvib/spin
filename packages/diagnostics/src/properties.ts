/**
 * Invariant: decisions are stated here, not imported from the engine, so a
 * decision the primitives stop knowing fails visibly in one place.
 */
export type Decision =
  | "background"
  | "ink"
  | "edge"
  | "corner"
  | "elevation"
  | "face"
  | "weight"
  | "size"
  | "tracking"
  | "case"
  | "decoration"
  | "opacity";

/** The decisions that are the text's own shape, not the painted box's. */
export const TYPOGRAPHY: ReadonlySet<Decision> = new Set([
  "size",
  "weight",
  "face",
  "tracking",
  "case",
]);

/** Whether a decision is about the text rather than about the painted box. */
export function isTypography(decision: Decision): boolean {
  return TYPOGRAPHY.has(decision);
}

/** Margin/padding longhands in both physical and logical spellings. */
const SPACING: ReadonlySet<string> = new Set([
  "margin-top",
  "margin-right",
  "margin-bottom",
  "margin-left",
  "margin-block-start",
  "margin-block-end",
  "margin-inline-start",
  "margin-inline-end",
  "padding-top",
  "padding-right",
  "padding-bottom",
  "padding-left",
  "padding-block-start",
  "padding-block-end",
  "padding-inline-start",
  "padding-inline-end",
]);

/** Whether a property holds spacing. */
export function isSpacing(property: string): boolean {
  return SPACING.has(property);
}

const ZERO_LENGTH = /^(-?0+(?:\.0+)?)(px|r?em|%|vh|vw|vmin|vmax|ch|ex|cap|ic|lh|rlh|vi|vb|svw|svh|lvw|lvh|dvw|dvh|cqw|cqh|cqi|cqb|cqmin|cqmax)?$/;

/** Resolve `var()` refs against `values`, following fallbacks to `depth`. */
function resolve(
  value: string,
  values: ReadonlyMap<string, string>,
  depth = 8,
): string {
  if (depth <= 0 || typeof value !== "string") return value;
  return value.replace(
    /var\(\s*(--[a-z0-9-]+)\s*(?:,\s*([^()]*(?:\([^()]*\)[^()]*)*))?\)/gi,
    (whole, name: string, fallback?: string) => {
      const resolved = values?.get(name);
      if (resolved !== undefined) return resolve(resolved, values, depth - 1);
      if (fallback !== undefined) return resolve(fallback.trim(), values, depth - 1);
      return whole;
    },
  );
}

/** Whether two values resolve to the same value; any zero length equals `0`. */
export function sameValue(
  a: string,
  b: string,
  values: ReadonlyMap<string, string>,
): boolean {
  const canon = (value: string): string => {
    const resolved = resolve(value, values);
    return ZERO_LENGTH.test(resolved.trim()) ? "0" : resolved;
  };
  return canon(a) === canon(b);
}
