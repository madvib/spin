/**
 * The composed document, judged — the build's single gate: required
 * paths plus legibility floors only (not the wider battery).
 */

import { requiredPaths } from "./roles.ts";
import { validateLegibility } from "./schema.ts";
import { validateTokens } from "../pipeline/validate.ts";
import type { TokenTree } from "../pipeline/types.ts";

/** Every debt a composed tree still owes, in the judge's own words. */
export function judgeComposedTree(tree: TokenTree): string[] {
  if (!Array.isArray(tree)) return ["invalid token tree"];
  const report = validateTokens(tree, { required: [...requiredPaths()] });
  const issues = [...report.issues, ...validateLegibility(tree)];
  return issues.map((issue) =>
    issue.path ? `${issue.path}: ${issue.message}` : issue.message
  );
}
