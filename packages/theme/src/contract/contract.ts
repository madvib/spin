/**
 * @spinjs/dev/theme procedures — typed oRPC contract only; `procedures.ts`
 * implements it. Invariant: validation reports incompleteness, never
 * rejects the document. Absent `required` means the base surface.
 */

import { oc } from "@orpc/contract";
import * as v from "valibot";

import { TOKEN_TYPES } from "../pipeline/types.ts";
import { MUTATION_ERROR_CODES } from "./errors.ts";
import { MODES } from "../modes.ts";
const ThemeText = v.pipe(
  v.string(),
  v.description("A DTCG theme document as JSON text."),
);
const DottedPath = v.pipe(
  v.array(v.pipe(v.string(), v.minLength(1))),
  v.minLength(1),
  v.description('DTCG path segments, e.g. ["color", "primary"].'),
);

const ValidationIssue = v.object({
  path: v.string(),
  message: v.string(),
});

const Analysis = v.object({
  /** Null when the text is not a parseable, well-formed token document. */
  error: v.nullable(v.string()),
  issues: v.array(ValidationIssue),
  /** The parsed tree, when there is one; null with `error`. */
  tree: v.nullable(v.unknown()),
});

const MutationOutput = v.object({
  error: v.nullable(v.string()),
  /** Refusal code from {@link MUTATION_ERROR_CODES}; null on success. */
  code: v.nullable(v.picklist(MUTATION_ERROR_CODES)),
  /** The mutated document as JSON text. Null when the mutation was refused. */
  text: v.nullable(v.string()),
});

/** The closed `$type` vocabulary, derived from the pipeline's single list. */
const TokenType = v.picklist(TOKEN_TYPES);

/** Shared route shape for every procedure here. */
const route = (path: `/${string}`, summary: string) =>
  ({ method: "POST" as const, path, summary });

/** Parse + validate + legibility in one round-trip. The studio overview page. */
export const analyzeTheme = oc
  .input(
    v.object({
      text: ThemeText,
      required: v.optional(v.array(v.string())),
      /** Modes served. Absent: the document's root `modes` field. */
      modes: v.optional(v.array(v.picklist(MODES))),
    }),
  )
  .output(Analysis)
  .route(route("/theme/analyze", "Parse and validate a theme document"));

/** Set a token's base `$value` (or a mode override), creating it when absent. */
export const setToken = oc
  .input(
    v.object({
      text: ThemeText,
      path: DottedPath,
      value: v.unknown(),
      type: v.optional(TokenType),
      /**
       * Write the value as this mode's override (`$modes.<mode>`) instead of
       * the base `$value`. A value equal to the base removes the override.
       */
      mode: v.optional(v.picklist(MODES)),
    }),
  )
  .output(MutationOutput)
  .route(route("/theme/tokens/set", "Set a token value"));

/** Remove the token at `path`. Groups are refused. */
export const removeToken = oc
  .input(v.object({ text: ThemeText, path: DottedPath }))
  .output(MutationOutput)
  .route(route("/theme/tokens/remove", "Remove a token"));

/** Move or rename the token at `from` to `to`, preserving `$type`. */
export const renameToken = oc
  .input(
    v.object({
      text: ThemeText,
      from: DottedPath,
      to: DottedPath,
    }),
  )
  .output(MutationOutput)
  .route(route("/theme/tokens/rename", "Rename a token"));

export const themeContract = {
  theme: {
    analyze: analyzeTheme,
    tokens: {
      set: setToken,
      remove: removeToken,
      rename: renameToken,
    },
  },
};
