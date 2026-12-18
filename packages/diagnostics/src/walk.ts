/** Linter-style walk: each node once, in source order, with `parent` set before visiting. */

/** The node fields the walk and rules read; everything else is left alone. */
export interface WalkNode {
  type: string;
  name?: { name?: string } | null;
  value?: unknown;
  parent?: WalkNode | null;
  loc?: { start: { line: number; column: number } } | null;
  [key: string]: unknown;
}

/** Whether a value in the tree is a node. */
function isNode(value: unknown): value is WalkNode {
  return typeof value === "object" && value !== null &&
    typeof (value as { type?: unknown }).type === "string";
}

/** Visit every node of the tree, in source order. */
export function walk(root: WalkNode, visit: (node: WalkNode) => void): void {
  if (!isNode(root)) return;
  const seen = new Set<unknown>();
  const step = (node: WalkNode, parent?: WalkNode): void => {
    if (seen.has(node)) return;
    seen.add(node);
    if (parent !== undefined) node.parent = parent;
    visit(node);
    for (const key of Object.keys(node)) {
      if (key === "parent") continue;
      const value = node[key];
      if (Array.isArray(value)) {
        for (const item of value) {
          if (isNode(item)) step(item, node);
        }
      } else if (isNode(value)) {
        step(value, node);
      }
    }
  };
  step(root);
}
