/**
 * The named typography styles a theme declares under `font.style.<name>`.
 * Invariant: the owned names are the baseline's style names, in baseline
 * order — a theme that renames one breaks every consumer of that name.
 */

import { parseTokens } from "../pipeline/parse.ts";
import type { TokenTree } from "../pipeline/types.ts";
import { minimalLanguage } from "../languages/index.ts";

/**
 * What one named style is made of. `ink` is a permitted field; it is not
 * one of the fields the baseline styles carry, so it is not owed.
 */
export type NamedStyleField =
  | "family"
  | "size"
  | "weight"
  | "tracking"
  | "leading"
  | "ink";

/** The fields every owned style carries. */
const OWNED_STYLE_FIELDS = [
  "family",
  "size",
  "weight",
  "tracking",
  "leading",
] as const satisfies readonly NamedStyleField[];

/** The group whose children are the owned style names. */
const STYLE_GROUP_PATH = "font.style";

let ownedNames: readonly string[] | undefined;

/** How the owned names are read from the baseline tree. */
function styleNamesOf(tree: TokenTree): readonly string[] | undefined {
  for (const node of tree) {
    if (node.kind !== "group") continue;
    if (node.path.join(".") === STYLE_GROUP_PATH) {
      return node.children.map((child) => child.name);
    }
    const nested = styleNamesOf(node.children);
    if (nested !== undefined) return nested;
  }
  return undefined;
}

/** The owned style names, in the order the baseline states them. */
export function ownedStyleNames(): readonly string[] {
  if (ownedNames === undefined) {
    const parsed = parseTokens(minimalLanguage);
    if (!parsed.ok) throw new Error(`contract: baseline does not parse: ${parsed.error}`);
    ownedNames = styleNamesOf(parsed.tree) ?? [];
  }
  return ownedNames;
}

/** The fields every owned style carries: the complete tuple. */
export function ownedStyleFields(): readonly NamedStyleField[] {
  return [...OWNED_STYLE_FIELDS];
}
