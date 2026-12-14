/**
 * A theme document, judged. Invariants: `validateTheme` never throws — an
 * unparseable or unserializable document is reported, not refused — and all
 * problems are returned together, in this module's own words.
 */

import { mergeThemeDocuments } from "../extends.ts";
import { parseTokens } from "../pipeline/parse.ts";
import type {
  ThemeDocument,
  TokenLeaf,
  TokenNode,
  TokenTree,
  ValidationIssue,
} from "../pipeline/types.ts";
import { indexTree, resolveAliases } from "../pipeline/resolve.ts";
import type { TokenIndex } from "../pipeline/resolve.ts";
import { validateTokens } from "../pipeline/validate.ts";
import { type Mode, themeModes, treeInMode } from "../modes.ts";
import { themeGates } from "./battery.ts";
import { isPaletteTokenPath, requiredPaths } from "./roles.ts";
import { validateLegibility } from "./schema.ts";
import { minimalLanguage } from "../languages/index.ts";

/** What a caller may state about the document it is judging. */
export interface ValidateThemeOptions {
   /** Paths the document must declare. Absent: the base roles. Fragments state `[]`. */
   readonly required?: readonly string[];

   /** Modes the document serves. Absent: no claim, so no override is judged dead. */
   readonly modes?: readonly Mode[];

   /** Mode the document is judged in. Absent: the base document's own values. */
   readonly mode?: Mode;
}

/** What a theme document is, once it has been judged. */
export interface ThemeReport {
  /** The parsed tree, when the document parses. */
  readonly tree: TokenTree | undefined;
  /** Why the document did not parse, when it did not. */
  readonly error: string | undefined;
  /** Every problem the document has, in the module's own words. */
  readonly issues: readonly ValidationIssue[];
  /** Whether the document parses and owes nothing. */
  readonly valid: boolean;
}

/** Judge a theme document: parse it, check the roles it owes, measure the floors. */
export function validateTheme(
  input: string | Record<string, unknown>,
  options: ValidateThemeOptions = {},
): ThemeReport {
  options ??= {};
  let text: string;
  if (typeof input === "string") {
    text = input;
  } else {
    try {
      text = JSON.stringify(input);
    } catch (err) {
      const detail = err instanceof Error ? err.message : String(err);
      return { tree: undefined, error: `invalid JSON: ${detail}`, issues: [], valid: false };
    }
  }
  const parsed = parseTokens(text);
  if (!parsed.ok) {
    return { tree: undefined, error: parsed.error, issues: [], valid: false };
  }

  const judged = options.mode === undefined ? parsed.tree : treeInMode(parsed.tree, options.mode);
  const report = validateTokens(judged, {
    required: options.required ?? requiredPaths(),
    ...(options.modes !== undefined ? { modes: options.modes } : {}),
  });
  const issues = [...report.issues, ...validateLegibility(judged)];

  // Only a full theme owes the whole battery; a stated judgement is a fragment's.
  if (options.required === undefined && options.mode === undefined) {
    const battery = themeGates(text, {
      ...(options.modes !== undefined ? { modes: options.modes } : {}),
    });
    const seen = new Set(issues.map((issue) => `${issue.path}|${issue.message}`));
    for (const gate of battery.gates) {
      if (gate.gate === "completeness" || gate.gate === "legibility") continue;
      for (const extra of gate.issues) {
        const key = `${extra.path}|${extra.message}`;
        if (!seen.has(key)) {
          issues.push(extra);
          seen.add(key);
        }
      }
    }
  }

  return {
    tree: parsed.tree,
    error: undefined,
    issues,
    valid: issues.length === 0,
  };
}

/**
 * Judge a palette facet. Invariants: every stated path is a palette token,
 * every value is sound, and the contrast floors hold merged over the base.
 */
export function validatePaletteFacet(
  input: string | unknown,
  baseDoc: ThemeDocument = minimalLanguage,
): ThemeReport {
  const decoded = decodeFacet(input);
  if (!decoded.ok) {
    return { tree: undefined, error: decoded.error, issues: [], valid: false };
  }
  const parsed = parseTokens(decoded.doc);
  if (!parsed.ok) {
    return { tree: undefined, error: parsed.error, issues: [], valid: false };
  }
  const issues: ValidationIssue[] = [];
  for (const leaf of tokenLeaves(parsed.tree)) {
    const path = leaf.path.join(".");
    if (!isPaletteTokenPath(path)) {
      issues.push({
        path,
        message: `${path} is not a palette token — palette facets carry ink, not ${leaf.path[0]}`,
      });
    }
  }
  // A facet owes no roles: the base it composes with owes them.
  issues.push(...validateTokens(parsed.tree, { required: [] }).issues);
  const merged = parseTokens(mergeThemeDocuments(baseDoc, decoded.doc));
  if (merged.ok) {
    const modes = ["base", ...themeModes(baseDoc)];
    for (const mode of modes) {
      const tree = mode === "base" ? merged.tree : treeInMode(merged.tree, mode);
      issues.push(
        ...validateLegibility(tree).map((issue) => ({
          ...issue,
          message: mode === "base" ? issue.message : `${mode}: ${issue.message}`,
        })),
      );
    }
  }
  return {
    tree: parsed.tree,
    error: undefined,
    issues,
    valid: issues.length === 0,
  };
}

/**
 * Judge a spacing facet. Invariants: every stated path is `spacing.*` or a
 * padding token, no `$modes` anywhere, and the ladder climbs over the base.
 */
export function validateSpacingFacet(
  input: string | unknown,
  baseDoc: ThemeDocument = minimalLanguage,
): ThemeReport {
  const decoded = decodeFacet(input);
  if (!decoded.ok) {
    return { tree: undefined, error: decoded.error, issues: [], valid: false };
  }
  const parsed = parseTokens(decoded.doc);
  if (!parsed.ok) {
    return { tree: undefined, error: parsed.error, issues: [], valid: false };
  }
  const issues: ValidationIssue[] = [];
  for (const leaf of tokenLeaves(parsed.tree)) {
    const path = leaf.path.join(".");
    const root = leaf.path[0] as string;
    if (root !== "spacing" && path !== "card.padding" && path !== "alert.padding") {
      issues.push({
        path,
        message: `${path} is not a spacing token — spacing facets carry space, not ${root}`,
      });
      continue;
    }
    if (leaf.modes !== undefined && Object.keys(leaf.modes).length > 0) {
      issues.push({
        path,
        message: `${path} declares $modes, and a spacing facet varies nothing by mode`,
      });
    }
  }
  issues.push(...validateTokens(parsed.tree, { required: [] }).issues);
  const merged = parseTokens(mergeThemeDocuments(baseDoc, decoded.doc));
  if (merged.ok) {
    issues.push(...ladderIssues(indexTree(resolveAliases(merged.tree).tree), "spacing", numericStepOrder));
  }
  return {
    tree: parsed.tree,
    error: undefined,
    issues,
    valid: issues.length === 0,
  };
}

/** A facet document as decoded JSON, or why it is not one. */
function decodeFacet(
  input: string | unknown,
): { ok: true; doc: ThemeDocument } | { ok: false; error: string } {
  let doc: unknown = input;
  if (typeof input === "string") {
    try {
      doc = JSON.parse(input);
    } catch (err) {
      const detail = err instanceof Error ? err.message : String(err);
      return { ok: false, error: `invalid JSON: ${detail}` };
    }
  }
  if (typeof doc !== "object" || doc === null || Array.isArray(doc)) {
    return { ok: false, error: "facet document must be a JSON object" };
  }
  try {
    JSON.stringify(doc);
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    return { ok: false, error: `invalid JSON: ${detail}` };
  }
  return { ok: true, doc: doc as ThemeDocument };
}

/** Every token leaf in a tree, depth-first. */
export function tokenLeaves(tree: TokenTree): TokenLeaf[] {
  const out: TokenLeaf[] = [];
  const walk = (nodes: readonly TokenNode[]): void => {
    for (const node of nodes) {
      if (node.kind === "token") out.push(node);
      else walk(node.children);
    }
  };
  walk(tree);
  return out;
}

const SPACING_STEP_RE = /^\d+$/;

/** Numeric steps in numeric order; non-numeric steps are skipped. */
export function numericStepOrder(steps: readonly string[]): readonly string[] {
  return steps
    .filter((step) => SPACING_STEP_RE.test(step))
    .sort((a, b) => Number(a) - Number(b));
}

/** One ladder's steps, in the order the ladder reads: steps must not descend. */
export function ladderIssues(
  index: TokenIndex,
  group: string,
  order: (steps: readonly string[]) => readonly string[],
): ValidationIssue[] {
  const steps = Object.keys(index.leaves)
    .filter((path) => path.startsWith(`${group}.`))
    .map((path) => path.slice(group.length + 1));
  const issues: ValidationIssue[] = [];
  let previous: { step: string; value: number; text: string } | undefined;
  for (const step of order(steps)) {
    const leaf = index.leaves[`${group}.${step}`];
    if (leaf === undefined) continue;
    const value = lengthAsPx(leaf.value);
    if (value === undefined) continue;
    if (previous !== undefined && value < previous.value) {
      issues.push({
        path: `${group}.${step}`,
        message:
          `the ${group} ladder descends: ${group}.${previous.step} is ${previous.text} and ${group}.${step} is ${leaf.value}`,
      });
    }
    previous = { step, value, text: String(leaf.value) };
  }
  return issues;
}

/** Root font size in px: `rem`/`em` are read at the browser default. */
const ROOT_FONT_PX = 16;
const LENGTH_RE = /^(-?\d*\.?\d+)(rem|px|em)?$/;

/** A length as pixels, or undefined when it is not a finite length. */
export function lengthAsPx(value: unknown): number | undefined {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : undefined;
  }
  if (typeof value !== "string") return undefined;
  const match = LENGTH_RE.exec(value.trim());
  if (match === null) return undefined;
  const amount = Number(match[1]);
  if (!Number.isFinite(amount)) return undefined;
  return match[2] === "rem" || match[2] === "em" ? amount * ROOT_FONT_PX : amount;
}
