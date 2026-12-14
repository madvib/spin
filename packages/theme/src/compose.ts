/**
 * Brand composition: sparse layers over a named parent, judged as one
 * document. Layers judge as fragments (soundness only); the composed
 * document owes the full contract.
 */

import type {
  ThemeDocument,
  TokenTree,
  ValidationIssue,
} from "./pipeline/types.ts";
import { parseTokens } from "./pipeline/parse.ts";
import { requiredPaths } from "./contract/roles.ts";
import { validateLegibility } from "./contract/schema.ts";
import { validateTokens } from "./pipeline/validate.ts";
import { themeGates } from "./contract/battery.ts";
import { mergeThemeDocuments } from "./merge.ts";

const PARENT_LAYER = "parent";
const COMPOSED_LAYER = "composed";

/** One problem in one layer of a composition, located by layer. */
export interface CompositionIssue {
  /** Which layer the problem is in: `parent`, `layer[<index>]`, or `composed`. */
  readonly layer: string;
  /** The token path, or `''` for the layer as a whole. */
  readonly path: string;
  /** What is wrong, in the judge's own words. */
  readonly message: string;
}

/** What composition produced: the document the build serves, and its debts. */
export interface Composition {
  /** The merged document: parent, then layers in order. */
  readonly document: ThemeDocument;
  /** The parsed tree of the merged document, when it parses. */
  readonly tree: TokenTree | undefined;
  /** Every problem, located by layer — empty when the composition holds. */
  readonly issues: readonly CompositionIssue[];
  /** Whether the composition holds: parses and owes nothing. */
  readonly valid: boolean;
}

/** Merge layers over a parent; judge each layer as a fragment, the result in full. */
export function compose(
  layers: readonly ThemeDocument[],
  parent?: ThemeDocument,
): Composition {
  const issues: CompositionIssue[] = [];
  const addIssues = (
    layer: string,
    list: readonly ValidationIssue[],
  ): void => {
    for (const issue of list) {
      issues.push({ layer, path: issue.path, message: issue.message });
    }
  };

  // A layer judges against the floor it composes over — parent plus earlier
  // layers — not alone: an alias it re-points resolves only beside that floor.
  let floor: ThemeDocument = {};
  if (parent !== undefined) {
    const parsed = parseTokens(parent);
    if (!parsed.ok) {
      issues.push({ layer: PARENT_LAYER, path: "", message: parsed.error });
    } else {
      addIssues(PARENT_LAYER, fragmentIssues(parsed.tree));
    }
    floor = mergeThemeDocuments(floor, parent);
  }

  (Array.isArray(layers) ? layers : []).forEach((rawLayer, index) => {
    const layer = stripExtends(rawLayer);
    // A layer is a diff, not a standalone document (typeless leaves inherit
    // their type from the parent's group): merge first, then judge the
    // merged tree filtered to paths the layer itself states.
    const alone = parseTokens(layer);
    const own = alone.ok ? declaredPaths(alone.tree) : declaredKeys(layer);
    const name = `layer[${index}]`;
    const merged = parseTokens(mergeThemeDocuments(floor, layer));
    if (!merged.ok) {
      issues.push({ layer: name, path: "", message: merged.error });
    } else {
      addIssues(
        name,
        fragmentIssues(merged.tree).filter(
          (issue) => issue.path === "" || ownsPath(own, issue.path),
        ),
      );
    }
    floor = mergeThemeDocuments(floor, layer);
  });

  // The floor already is the composed document: `mergeThemeDocuments` drops
  // `$extends`, so stripped and unstripped layers merge identically.
  const document = floor;

  const parsed = parseTokens(document);
  if (!parsed.ok) {
    issues.push({ layer: COMPOSED_LAYER, path: "", message: parsed.error });
    return { document, tree: undefined, issues, valid: false };
  }

  const tree = parsed.tree;
  const complete = validateTokens(tree, { required: [...requiredPaths()] });
  addIssues(COMPOSED_LAYER, complete.issues);
  addIssues(COMPOSED_LAYER, validateLegibility(tree));
  const battery = themeGates(JSON.stringify(document));
  const seen = new Set(issues.map((issue) => `${issue.path}|${issue.message}`));
  for (const gate of battery.gates) {
    if (gate.gate === "completeness" || gate.gate === "legibility") continue;
    for (const extra of gate.issues) {
      const key = `${extra.path}|${extra.message}`;
      if (!seen.has(key)) {
        issues.push({ layer: COMPOSED_LAYER, path: extra.path, message: extra.message });
        seen.add(key);
      }
    }
  }

  return { document, tree, issues, valid: issues.length === 0 };
}

/** A fragment's own debts: soundness, never completeness. */
function fragmentIssues(tree: TokenTree): readonly ValidationIssue[] {
  const report = validateTokens(tree, { required: [] });
  const floors = validateLegibility(tree);
  return [...report.issues, ...floors];
}

/** Every node path a tree declares, leaf or group. */
function declaredPaths(tree: TokenTree): Set<string> {
  const out = new Set<string>();
  const walk = (nodes: TokenTree): void => {
    for (const node of nodes) {
      out.add(node.path.join("."));
      if (node.kind === "group") walk(node.children as TokenTree);
    }
  };
  walk(tree);
  return out;
}

/** The paths a raw layer states, by key walk — for layers that parse only in composition. */
function declaredKeys(layer: ThemeDocument, prefix: string[] = []): Set<string> {
  const out = new Set<string>();
  if (typeof layer !== "object" || layer === null) return out;
  for (const [key, value] of Object.entries(layer)) {
    if (key.startsWith("$")) continue;
    const path = [...prefix, key];
    out.add(path.join("."));
    if (
      typeof value === "object" &&
      value !== null &&
      !Array.isArray(value) &&
      !("$value" in value)
    ) {
      for (const sub of declaredKeys(value as ThemeDocument, path)) out.add(sub);
    }
  }
  return out;
}

/** Whether a debt sits at or under a path the layer itself states. */
function ownsPath(own: Set<string>, path: string): boolean {
  const parts = path.split(".");
  for (let end = parts.length; end > 0; end--) {
    if (own.has(parts.slice(0, end).join("."))) return true;
  }
  return false;
}

/** A layer read on its own terms: its `$extends` names composition, not content. */
function stripExtends(layer: ThemeDocument): ThemeDocument {
  if (typeof layer !== "object" || layer === null) return {};
  if (!Object.hasOwn(layer, "$extends")) return layer;
  const { $extends: _ignored, ...rest } = layer as ThemeDocument & { $extends?: unknown };
  return rest as ThemeDocument;
}
