// Shared diagnostic shape: every failure names its fix.
export type DiagnosticCode =
  | "unknown-variant"
  | "unknown-primitive"
  | "unknown-value"
  | "raw-value"
  | "unknown-token"
  | "bad-keyword"
  | "bad-geometry"
  | "low-contrast"
  | "bad-selector"
  | "var-clash"
  | "not-analyzable"
  | "dynamic-selection"
  | "unknown-helper"
  | "bad-font"
  | "font-collision"
  | "zone";

export interface Diagnostic {
  readonly code: DiagnosticCode;
  readonly severity: "error" | "violation";
  readonly message: string;
  readonly fix: string;
}

/** Suggestions must be within this edit distance; beyond it, candidates are noise. */
const MAX_SUGGESTION_DISTANCE = 3;

export function closest(candidates: readonly string[], typo: string): string | null {
  let best: string | null = null;
  let bestDistance = MAX_SUGGESTION_DISTANCE;
  for (const candidate of candidates) {
    const distance = levenshtein(candidate, typo);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = candidate;
    }
  }
  return best;
}

function levenshtein(a: string, b: string): number {
  const matrix = Array.from({ length: a.length + 1 }, (_, i) =>
    Array.from({ length: b.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)),
  );
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      matrix[i]![j] = Math.min(
        matrix[i - 1]![j]! + 1,
        matrix[i]![j - 1]! + 1,
        matrix[i - 1]![j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    }
  }
  return matrix[a.length]![b.length]!;
}
