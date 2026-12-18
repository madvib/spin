/** Invariant: a malformed document throws; an unresolved alias is reported, not thrown. */
import { MODES, treeInMode } from "./modes.ts";
import { parseTokens } from "./pipeline/parse.ts";
import { resolveAliases } from "./pipeline/resolve.ts";
import type { ThemeDocument, TokenNode } from "./pipeline/types.ts";

export { expandExtends, mergeThemeDocuments } from "./extends.ts";

export interface ResolvedTheme {
  /** The mode the values describe. */
  readonly mode: string;
  /** Token path (`color.primary`, `font.family.heading`) to its value. */
  readonly values: Readonly<Record<string, unknown>>;
  /** Aliases that pointed at nothing; empty when the document is whole. */
  readonly unresolved: readonly string[];
}

export function resolveTheme(
  document: ThemeDocument | string,
  mode: string = MODES[0],
): ResolvedTheme {
  const parsed = parseTokens(document);
  if (!parsed.ok) throw new Error(`spin: ${parsed.error}`);
  const resolved = resolveAliases(treeInMode(parsed.tree, mode));
  const values: Record<string, unknown> = {};
  const visit = (nodes: readonly TokenNode[]): void => {
    for (const node of nodes) {
      if (node.kind === "token") {
        values[node.path.join(".")] = node.value;
      } else {
        visit(node.children);
      }
    }
  };
  visit(resolved.tree);
  return { mode, values, unresolved: resolved.unresolved };
}
