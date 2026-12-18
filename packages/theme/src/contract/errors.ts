/**
 * Closed vocabulary of mutation-refusal codes, read by the contract's wire
 * schema: a code cannot exist here and not on the wire. `path` names the
 * token; `detail` (on the refusal, not here) carries the readable sentence.
 */
export const MUTATION_ERROR_CODES = [
  "empty-path",
  "group-not-token",
  "missing-token",
  "occupied-target",
  // The path names a token the contract requires; removing it leaves a
  // theme that does not build.
  "required-token",
  "type-mismatch",
  "type-required",
] as const;

export type MutationErrorCode = (typeof MUTATION_ERROR_CODES)[number];
