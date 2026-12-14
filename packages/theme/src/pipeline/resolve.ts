/**
 * Token tree -> resolved token tree, and the single place that addresses a
 * token: exact DTCG path first, then CSS custom-property name.
 *
 * Invariant: resolution never throws — a cycle or dangling reference leaves
 * the alias text in place and is reported.
 */

import type {
  ResolvedTokenTree,
  TokenLeaf,
  TokenNode,
  TokenTree,
} from "./types.ts";

/** `{color.primary}` — a whole-value DTCG alias. */
const ALIAS = /^\{([^{}]+)\}$/;
export const TOKEN_REFERENCE = /\{([^{}]+)\}/g;

/** Custom property name a leaf emits under. */
export function cssVarName(path: string[], prefix?: string): string {
  const base = path.join("-").toLowerCase();
  return prefix ? `--${prefix}-${base}` : `--${base}`;
}

/** True when a value is a whole-value alias reference. */
export function isAliasValue(value: unknown): value is string {
  return typeof value === "string" && ALIAS.test(value.trim());
}

/** The path an alias points at, without braces. Null when not an alias. */
export function aliasTarget(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const match = ALIAS.exec(value.trim());
  return match ? (match[1] as string).trim() : null;
}

/** Every node of a tree, addressed by DTCG path. */
export interface TokenIndex {
  /** Dotted path -> node. Groups and leaves alike. */
  nodes: Record<string, TokenNode>;
  /** Dotted path -> leaf. Leaves only. */
  leaves: Record<string, TokenLeaf>;
  /** Custom property name (no `--`) -> leaf. */
  vars: Record<string, TokenLeaf>;
}

function dotted(path: string[]): string {
  return path.join(".");
}

/** Index a tree so tokens can be looked up by path instead of walked. */
export function indexTree(tree: TokenTree): TokenIndex {
  const index: TokenIndex = { nodes: {}, leaves: {}, vars: {} };

  const visit = (nodes: TokenNode[]): void => {
    for (const node of nodes) {
      const key = dotted(node.path);
      index.nodes[key] = node;
      if (node.kind === "token") {
        index.leaves[key] = node;
        index.vars[cssVarName(node.path).slice(2)] = node;
      } else {
        visit(node.children);
      }
    }
  };

  visit(tree);
  return index;
}

/**
 * Resolve an address to a node: exact DTCG path first, then CSS var name.
 * Returns null for a dangling reference.
 */
export function lookupNode(
  index: TokenIndex,
  address: string,
): TokenNode | null {
  return index.nodes[address] ?? index.vars[address.replace(/^--/, "")] ?? null;
}

/** Resolve an address to a leaf, for alias following. */
function lookupLeaf(index: TokenIndex, address: string): TokenLeaf | null {
  const node = lookupNode(index, address);
  return node !== null && node.kind === "token" ? node : null;
}

/**
 * Walk an alias chain from `from`. Exactly one of `leaf`/`cycle` is set:
 * the concrete leaf, or the cycle's paths when the chain revisits a node.
 * Both are unset when the chain dangles or ends on a group.
 */
function walkChain(
  index: TokenIndex,
  from: string,
): { leaf: TokenLeaf | null; cycle: string[] | null } {
  const chain: string[] = [];
  const onChain = new Set<string>();
  let cursor: TokenLeaf | null = lookupLeaf(index, from);

  while (cursor !== null) {
    const key = dotted(cursor.path);
    if (onChain.has(key)) {
      return { leaf: null, cycle: chain.slice(chain.indexOf(key)) };
    }
    onChain.add(key);
    chain.push(key);
    const target = aliasTarget(cursor.value);
    if (target === null) return { leaf: cursor, cycle: null };
    cursor = lookupLeaf(index, target);
  }

  return { leaf: null, cycle: null };
}

/** Every alias cycle in the index, each reported once. */
function cyclesIn(index: TokenIndex): string[][] {
  const cycles: string[][] = [];
  const reported = new Set<string>();

  for (const key of Object.keys(index.leaves)) {
    const { cycle } = walkChain(index, key);
    if (cycle === null) continue;
    const canonical = [...cycle].sort().join(">");
    if (reported.has(canonical)) continue;
    reported.add(canonical);
    cycles.push(cycle);
  }

  return cycles;
}

/** Every alias cycle in the tree, each as the DTCG paths that form it. */
export function detectCycles(tree: TokenTree): string[][] {
  return cyclesIn(indexTree(tree));
}

/**
 * Replace every resolvable alias with the value it points at. The input is
 * not mutated; unresolvable leaves keep their `{...}` text and are listed.
 */
export function resolveAliases(tree: TokenTree): ResolvedTokenTree {
  const index = indexTree(tree);
  const cycles = cyclesIn(index);
  const unresolved: string[] = [];

  const clone = (nodes: TokenNode[]): TokenNode[] =>
    nodes.map((node) => {
      if (node.kind === "token") {
        const copy: TokenLeaf = { ...node };
        if (isAliasValue(node.value)) {
          const source = walkChain(index, dotted(node.path)).leaf;
          if (source === null) {
            unresolved.push(dotted(node.path));
          } else {
            copy.value = source.value;
          }
        }
        return copy;
      }
      const group = { ...node, children: clone(node.children) };
      return group;
    });

  return { tree: clone(tree), cycles, unresolved };
}
