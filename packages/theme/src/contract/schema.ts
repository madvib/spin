import { contrastRatio } from "../pipeline/color.ts";
import { indexTree, resolveAliases, type TokenIndex } from "../pipeline/resolve.ts";
import type { TokenTree, ValidationIssue } from "../pipeline/types.ts";
import { legibilityFloors, stateLegibilityFloors, themeSchema } from "./roles.ts";

/**
 * The JSON Schema for a theme document, derived from the role declarations:
 * a role added to `BASE_ROLES` is required by the schema and validated by
 * the contract in the same change.
 */
export function spinThemeJsonSchema(): Record<string, unknown> {
  return themeSchema();
}

const COLOR_PREFIX = "color.";

/** Index of the alias-resolved tree; a malformed (non-array) tree indexes empty. */
function resolveIndex(tree: TokenTree): TokenIndex {
  if (!Array.isArray(tree)) return { nodes: {}, leaves: {}, vars: {} };
  return indexTree(resolveAliases(tree).tree);
}

function shortPath(path: string): string {
  return path.startsWith(COLOR_PREFIX) ? path.slice(COLOR_PREFIX.length) : path;
}

/** Resolved ratio for a floor, or undefined when either side is missing, non-string, unparsable, or at/above the floor. */
function failingRatio(
  index: TokenIndex,
  fg: string,
  bg: string,
  min: number,
): number | undefined {
  const fgValue = index.leaves[fg]?.value;
  const bgValue = index.leaves[bg]?.value;
  if (typeof fgValue !== "string" || typeof bgValue !== "string") return undefined;
  let ratio: number;
  try {
    ratio = contrastRatio(fgValue, bgValue);
  } catch {
    return undefined;
  }
  return ratio < min ? ratio : undefined;
}

/** Contrast of every declared floor against the resolved base values. */
export function validateLegibility(tree: TokenTree): ValidationIssue[] {
  const index = resolveIndex(tree);
  const issues: ValidationIssue[] = [];
  for (const { fg, bg, min } of legibilityFloors()) {
    const ratio = failingRatio(index, fg, bg, min);
    if (ratio === undefined) continue;
    issues.push({
      path: fg,
      message: `${shortPath(fg)} on ${shortPath(bg)} is ${
        ratio.toFixed(2)
      }:1 — text needs ${min}:1`,
    });
  }
  return issues;
}

/** Contrast of every interactive-state floor against the resolved values. */
export function validateStateLegibility(tree: TokenTree): ValidationIssue[] {
  const index = resolveIndex(tree);
  const issues: ValidationIssue[] = [];
  for (const { primitive, variant, state, fg, bg, min } of stateLegibilityFloors()) {
    const ratio = failingRatio(index, fg, bg, min);
    if (ratio === undefined) continue;
    issues.push({
      path: fg,
      message: `${primitive}.${variant}:${state} — ${shortPath(fg)} on ${shortPath(bg)} is ${ratio.toFixed(2)}:1, needs ${min}:1`,
    });
  }
  return issues;
}
