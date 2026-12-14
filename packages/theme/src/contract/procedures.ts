/**
 * Implements {@link themeContract}: parse text, run the pure pipeline op,
 * serialise. No fs, cwd, or env — project access lives in the daemon.
 */

import { implement } from "@orpc/server";
import { parseDocument, parseTokens } from "../pipeline/parse.ts";
import {
  removeToken,
  renameToken,
  setToken,
  treeToJson,
} from "../authoring/mutate.ts";
import type { MutationResult } from "../authoring/mutate.ts";
import type { Mode } from "../modes.ts";
import type { TokenTree } from "../pipeline/types.ts";
import { themeContract } from "./contract.ts";
import { themeGates } from "./battery.ts";

const os = implement(themeContract);

/**
 * `validateTheme` owns the judgement; the handler only supplies caller-stated
 * `required`/`modes` overrides, defaulting to the document's own.
 */
function analyze(
  text: string,
  required?: readonly string[],
  modes?: readonly Mode[],
) {
  const parsed = parseDocument(text);
  const battery = themeGates(text, {
    ...(required !== undefined ? { required } : {}),
    ...(modes !== undefined ? { modes } : {}),
  });
  return {
    error: parsed.ok ? null : parsed.error,
    issues: [...battery.issues],
    tree: parsed.ok ? parsed.tree : null,
  };
}

function mutate(
  text: string,
  op: (tree: TokenTree) => MutationResult,
) {
  const parsed = parseTokens(text);
  if (!parsed.ok) return { error: parsed.error, code: null, text: null };
  const result = op(parsed.tree);
  // Wire keeps code (for branching) beside `error` (the rendered sentence).
  if (!result.ok) {
    return {
      error: result.path ? `${result.path}: ${result.detail}` : result.detail,
      code: result.code,
      text: null,
    };
  }
  return { error: null, code: null, text: treeToJson(result.tree) };
}

const analyzeTheme = os.theme.analyze.handler(({ input }) =>
  analyze(input.text, input.required, input.modes)
);

const setTokenValue = os.theme.tokens.set.handler(({ input }) =>
  mutate(input.text, (tree) =>
    setToken(
      tree,
      input.path,
      input.value,
      input.type,
      input.mode,
    ))
);

const removeTokenValue = os.theme.tokens.remove.handler(({ input }) =>
  mutate(input.text, (tree) => removeToken(tree, input.path))
);

const renameTokenValue = os.theme.tokens.rename.handler(({ input }) =>
  mutate(input.text, (tree) => renameToken(tree, input.from, input.to))
);

/** Text→text only: no filesystem procedures live in this router. */
export const themeRouter = os.router({
  theme: {
    analyze: analyzeTheme,
    tokens: {
      set: setTokenValue,
      remove: removeTokenValue,
      rename: renameTokenValue,
    },
  },
});
