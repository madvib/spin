/**
 * Invariant: expansion is lazy over the language registry (the parser
 * reads the registry back); module evaluation must stay side-effect free.
 */

import type { ThemeDocument } from "./pipeline/types.ts";
import { baseDocument } from "./base-document.ts";
import { asRecord } from "./json.ts";
import { mergeThemeDocuments } from "./merge.ts";
import { designLanguages } from "./languages/index.ts";

export { mergeThemeDocuments } from "./merge.ts";

/**
 * Resolve `$extends` to the full named document, repeating until none
 * remains; `$extends` never survives into the result. Unknown names
 * throw. A non-object document is returned as written.
 */
export function expandExtends(
  doc: ThemeDocument,
  builtins: Readonly<Record<string, ThemeDocument>> = {
    ...designLanguages,
    base: baseDocument,
  },
): ThemeDocument {
  // Function-local: the registry calls this during module evaluation,
  // before any module-level binding here is initialized.
  const maxExpansionDepth = 10;
  const table = asRecord(builtins) ?? {};
  let current = doc;
  for (let depth = 0; depth < maxExpansionDepth; depth++) {
    const record = asRecord(current);
    if (record === undefined) return current;
    const name = record["$extends"];
    if (typeof name !== "string") return current;
    const base = Object.hasOwn(table, name) ? table[name] : undefined;
    if (base === undefined) {
      throw new Error(
        `unknown design language "${name}" in $extends — expected one of ${
          Object.keys(table).join(", ")
        }`,
      );
    }
    current = mergeThemeDocuments(base as ThemeDocument, current);
  }
  throw new Error(
    `"$extends" chain never ends — expected a document, found a cycle`,
  );
}
