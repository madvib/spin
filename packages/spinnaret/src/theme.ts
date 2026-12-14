// Theme packaging for primitive consumers: existence checks, composite
// lookup, and breakpoint widths from one loaded document.
import { indexTree, parseTokens } from "@spinjs/theme";
import { lookupNode, TOKEN_REFERENCE } from "@spinjs/theme/resolve";
import type { TokenLeaf, TokenTree } from "@spinjs/theme";

export interface LoadedTheme {
  readonly exists: (path: string) => boolean;
  readonly composites: () => Record<string, Record<string, Record<string, string>>>;
  readonly breakpoints: () => Record<string, string>;
  readonly tree: TokenTree;
}

const asRecord = (value: unknown): Record<string, unknown> | undefined =>
  value !== null && typeof value === "object" ? (value as Record<string, unknown>) : undefined;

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
      const styles = asRecord(asRecord(raw["font"])?.["style"]);
      const out: Record<string, Record<string, string>> = {};
      if (styles) {
        for (const [name, body] of Object.entries(styles)) {
          const record = asRecord(body);
          if (name.startsWith("$") || record === undefined) continue;
          const members: Record<string, string> = {};
          const value = asRecord(record["$value"]);
          if (value && !Array.isArray(value)) {
            for (const [member, memberValue] of Object.entries(value)) {
              if (typeof memberValue === "string") members[member] = memberValue;
            }
          }
          out[name] = members;
        }
      }
      return { "font.style": out };
    },
    breakpoints: () => {
      const node = asRecord(raw["breakpoint"]);
      const out: Record<string, string> = {};
      if (node) {
        for (const [name, leaf] of Object.entries(node)) {
          if (name.startsWith("$")) continue;
          const value = asRecord(leaf)?.["$value"];
          if (typeof value === "string") out[name] = value;
        }
      }
      return out;
    },
  };
}

/** Keep used leaves and their transitive references, including formula inputs. */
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
      if (typeof value !== "string" || !value.includes("{")) continue;
      for (const match of value.matchAll(TOKEN_REFERENCE)) {
        const node = lookupNode(index, match[1]!.trim());
        if (node?.kind === "token") queue.push(node.path.join("."));
      }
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
