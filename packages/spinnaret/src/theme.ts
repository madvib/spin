// Theme packaging for primitive consumers: existence checks, composite
// lookup, and breakpoint widths from one loaded document.
import { indexTree, parseTokens } from "@spinjs/theme";
import { aliasTarget } from "@spinjs/theme/resolve";
import type { TokenLeaf, TokenNode, TokenTree } from "@spinjs/theme";

export interface LoadedTheme {
  readonly exists: (path: string) => boolean;
  readonly composites: () => Record<string, Record<string, Record<string, string>>>;
  readonly breakpoints: () => Record<string, string>;
  readonly tree: TokenTree;
}

/** Index a theme document once; consumers query without deep imports. */
export function loadTheme(document: unknown): LoadedTheme {
  const parsed = parseTokens(document);
  if (!parsed.ok) throw new Error(`unparseable theme document: ${parsed.error}`);
  const leaves = indexTree(parsed.tree).leaves;
  const known = new Set(Object.values(leaves).map((leaf) => leaf.path.join(".")));
  const raw = document as Record<string, Record<string, unknown>>;
  return {
    tree: parsed.tree,
    exists: (path: string) => known.has(path),
    composites: () => {
      const font = raw["font"] as Record<string, unknown> | undefined;
      const styles = font?.["style"] as Record<string, unknown> | undefined;
      const out: Record<string, Record<string, string>> = {};
      if (styles && typeof styles === "object") {
        for (const [name, body] of Object.entries(styles)) {
          if (name.startsWith("$") || typeof body !== "object" || body === null) continue;
          const members: Record<string, string> = {};
          const value = (body as Record<string, unknown>)["$value"];
          if (value && typeof value === "object" && !Array.isArray(value)) {
            for (const [member, memberValue] of Object.entries(value as Record<string, unknown>)) {
              if (typeof memberValue === "string") members[member] = memberValue;
            }
          }
          out[name] = members;
        }
      }
      return { "font.style": out };
    },
    breakpoints: () => {
      const node = raw["breakpoint"] as Record<string, unknown> | undefined;
      const out: Record<string, string> = {};
      if (node && typeof node === "object") {
        for (const [name, leaf] of Object.entries(node)) {
          if (name.startsWith("$")) continue;
          const value = (leaf as Record<string, unknown>)?.["$value"];
          if (typeof value === "string") out[name] = value;
        }
      }
      return out;
    },
  };
}

/** A tree carrying only the used leaves plus their alias targets. Groups survive iff a kept leaf hangs below them. */
export function pruneTokens(tree: TokenTree, used: ReadonlySet<string>): TokenTree {
  const index = indexTree(tree);
  const keep = new Set<string>();
  const queue = [...used];
  while (queue.length > 0) {
    const path = queue.pop() as string;
    if (keep.has(path)) continue;
    keep.add(path);
    const leaf: TokenLeaf | undefined = index.leaves[path];
    if (leaf === undefined) continue;
    for (const value of [leaf.value, ...Object.values(leaf.modes ?? {})]) {
      const target = aliasTarget(value);
      if (target === null) continue;
      const node: TokenNode | undefined = index.nodes[target] ?? index.vars[target];
      if (node !== undefined && node.kind === "token") queue.push(node.path.join("."));
    }
  }
  const prune = (nodes: TokenTree): TokenTree =>
    nodes.flatMap((node): TokenTree => {
      if (node.kind === "token") return keep.has(node.path.join(".")) ? [node] : [];
      const children = prune(node.children);
      return children.length > 0 ? [{ ...node, children }] : [];
    });
  return prune(tree);
}
