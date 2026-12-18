/**
 * Modes: the root `modes` field is the set a theme serves; `$modes` on a
 * token is how that token varies. A served mode with no override falls
 * back to the base value in every consumer.
 */

import type {
  ThemeDocument,
  TokenLeaf,
  TokenNode,
  TokenTree,
} from "./pipeline/types.ts";

/** Every mode the system serves. The `Mode` union derives from this list. */
export const MODES = ["light", "dark"] as const;

export type Mode = (typeof MODES)[number];

const MODE_SET: ReadonlySet<string> = new Set(MODES);

/** The modes a theme serves, read from its root `modes` field. */
export function themeModes(theme: ThemeDocument): readonly Mode[] {
  if (typeof theme !== "object" || theme === null) return [];
  const raw = theme["modes"];
  if (!Array.isArray(raw)) return [];
  return raw.filter(
    (entry): entry is Mode =>
      typeof entry === "string" && MODE_SET.has(entry),
  );
}

/** Whether a theme renders dark. */
export function supportsDark(theme: ThemeDocument): boolean {
  return themeModes(theme).includes("dark");
}

/** A leaf's worth in one mode: its `$modes` override, else its base value. */
function valueInMode(leaf: TokenLeaf, mode: string): unknown {
  return leaf.modes?.[mode] ?? leaf.value;
}

/** Every leaf in a tree, depth-first. */
function leavesOf(tree: TokenTree): readonly TokenLeaf[] {
  const out: TokenLeaf[] = [];
  const walk = (node: TokenTree[number]): void => {
    if (node.kind === "token") {
      out.push(node);
      return;
    }
    for (const child of node.children) walk(child);
  };
  for (const node of tree) walk(node);
  return out;
}

/** Every token's value in one mode, keyed by its dotted path. */
export function valuesInMode(
  tree: TokenTree,
  mode: string,
): Map<string, unknown> {
  const out = new Map<string, unknown>();
  for (const leaf of leavesOf(tree)) {
    out.set(leaf.path.join("."), valueInMode(leaf, mode));
  }
  return out;
}

/** The tree in one mode: every leaf wearing that mode's value. */
export function treeInMode(tree: TokenTree, mode: string): TokenTree {
  const walk = (node: TokenNode): TokenNode => {
    if (node.kind === "token") {
      return { ...node, value: valueInMode(node, mode) };
    }
    return { ...node, children: node.children.map(walk) };
  };
  return tree.map(walk);
}
