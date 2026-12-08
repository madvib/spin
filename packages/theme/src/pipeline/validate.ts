/**
 * Token tree -> `ValidationReport`.
 *
 * Validation is the gate a design system puts in front of a token file, so it
 * answers questions a type checker cannot: is the system COMPLETE (does it
 * still define what it promised), and does every value mean something a
 * browser will accept.
 *
 * It reports rather than throws, and it reports every problem it finds rather
 * than the first: a token file is edited by a human, and one error per
 * round-trip turns a six-line fix into six round-trips.
 */

import { isColor } from "./color.ts";
import { aliasTarget, detectCycles, indexTree, type TokenIndex } from "./resolve.ts";
import {
  TOKEN_TYPES,
  type TokenLeaf,
  type TokenNode,
  type TokenTree,
  type TokenType,
  type ValidateOptions,
  type ValidationIssue,
  type ValidationReport,
} from "./types.ts";

const TYPE_SET: Record<string, true> = Object.fromEntries(TOKEN_TYPES.map((type) => [type, true]));

const COLOR_FUNCTION = /^-?([a-z][a-z0-9-]*)\(([^()]*)\)$/i;
const PARSED_COLOR_FUNCTIONS = new Set(["rgb", "rgba", "oklch", "oklab", "color"]);

/** A dimension is a number with a unit, or a bare `0`. */
const DIMENSION = /^-?\d*\.?\d+(px|rem|em|%|vh|vw|ch|ex|pt|pc|cm|mm|in|q)$/;

/** The only `text-transform` values a theme may declare. */
const TEXT_TRANSFORM = new Set(["none", "capitalize", "uppercase", "lowercase", "full-width"]);

/** A color we can parse, or a color function we deliberately do not parse. */
function isAcceptableColor(value: unknown): boolean {
  if (typeof value !== "string") return false;
  const text = value.trim();
  if (isColor(text)) return true;
  const fn = COLOR_FUNCTION.exec(text);
  if (fn === null) return false;
  const name = fn[1]!.toLowerCase();
  if (PARSED_COLOR_FUNCTIONS.has(name)) return false;
  return fn[2]!.trim().length > 0;
}

/** A dimension is a number with a unit, a bare `0`, or a finite number. */
function isAcceptableDimension(value: unknown): boolean {
  if (typeof value === "number") return Number.isFinite(value);
  if (typeof value !== "string") return false;
  const text = value.trim();
  return text === "0" || DIMENSION.test(text);
}

/** A calc is `calc(...)` with balanced parens over vars, units, math, and `{path}` references. */
function isAcceptableCalc(value: unknown): boolean {
  if (typeof value !== "string") return false;
  const text = value.trim().replace(/\{[A-Za-z0-9_.-]+\}/g, "0");
  if (!text.startsWith("calc(") || !text.endsWith(")")) return false;
  if (!/^[a-zA-Z0-9\s\-_.,*+/()%]+$/.test(text)) return false;
  for (const fn of text.matchAll(/([a-zA-Z][a-zA-Z0-9-]*)\(/g)) {
    if (!["calc", "max", "min", "clamp", "var"].includes(fn[1]!)) return false;
  }
  let depth = 0;
  for (const ch of text) {
    if (ch === "(") depth++;
    if (ch === ")") {
      depth--;
      if (depth < 0) return false;
    }
  }
  return depth === 0;
}

/**
 * What makes a value sound, per type.
 *
 * Split deliberately in two. `VALUE_RULES` holds the types with a rule;
 * `UNCHECKED` holds the types that accept any value. Together they must cover
 * `TOKEN_TYPES` exactly — a test asserts it. A bare `Partial<Record<…>>`
 * would let a new token type arrive with no rule and no complaint, which is
 * the failure this split exists to make impossible: adding a type is a
 * decision to check it or a decision not to, never an oversight.
 */
type ValueRule = (value: unknown) => string | undefined;

const VALUE_RULES: Partial<Record<TokenType, ValueRule>> = {
  // A boolean is a switch: the rule reads whether it is on. `false` emits
  // nothing, so a theme turns a feature off by saying `false` OR by omitting
  // the token — and the rule asks the same question either way.
  boolean: (value) =>
    typeof value === "boolean"
      ? undefined
      : `boolean token must be true or false, got ${JSON.stringify(value)}`,
  calc: (value) =>
    isAcceptableCalc(value) ? undefined : `calc token must be a balanced calc() expression, got ${JSON.stringify(value)}`,
  color: (value) =>
    isAcceptableColor(value) ? undefined : `invalid color value ${JSON.stringify(value)}`,
  dimension: (value) =>
    isAcceptableDimension(value)
      ? undefined
      : `dimension needs a CSS unit, got ${JSON.stringify(value)}`,
  number: (value) =>
    typeof value === "number" && Number.isFinite(value)
      ? undefined
      : `number token must be a finite number, got ${JSON.stringify(value)}`,
  textTransform: (value) =>
    TEXT_TRANSFORM.has(String(value))
      ? undefined
      : `text-transform must be one of ${[...TEXT_TRANSFORM].join(", ")}, got ${JSON.stringify(
          value,
        )}`,
};

/**
 * Types that accept any non-empty value.
 *
 * Each entry is a deliberate statement: the type carries no syntax a theme can
 * get wrong at the token level. `gradient` and `border` are checked when the CSS
 * consumes them, not here, because their valid shapes are wider than a token
 * validator should judge.
 */
const UNCHECKED: ReadonlySet<TokenType> = new Set<TokenType>([
  "border",
  "cubicBezier",
  "duration",
  "fontFamily",
  "fontWeight",
  "gradient",
  "shadow",
  "strokeStyle",
  "transition",
  "typography",
]);

/** Every type the vocabulary declares has been given a decision. */
export function everyTokenTypeIsDecided(): boolean {
  const decided = new Set<TokenType>([...(Object.keys(VALUE_RULES) as TokenType[]), ...UNCHECKED]);
  return decided.size === TOKEN_TYPES.length && TOKEN_TYPES.every((type) => decided.has(type));
}

function valueIssues(
  leaf: TokenLeaf,
  index: TokenIndex,
  value: unknown,
  mode: string | undefined,
): ValidationIssue[] {
  const path = leaf.path.join(".");
  const at = (message: string): ValidationIssue => ({
    path,
    message: mode === undefined ? message : `${mode}: ${message}`,
  });

  if (value === undefined || value === null || value === "") {
    return [at("token has no value")];
  }

  const target = aliasTarget(value);
  if (target !== null) {
    if (index.nodes[target] === undefined && index.vars[target] === undefined) {
      return [at(`alias "{${target}}" does not resolve to a token`)];
    }
    return [];
  }

  if (isLeadingPath(path) && (typeof value !== "number" || !Number.isFinite(value))) {
    return [
      at(
        `leading must be a unitless number (e.g. 1.5), got ${JSON.stringify(value)} — CSS calc() multiplies font-size by leading`,
      ),
    ];
  }

  const message = VALUE_RULES[leaf.type]?.(value);
  return message === undefined ? [] : [at(message)];
}

function leafIssues(leaf: TokenLeaf, index: TokenIndex): ValidationIssue[] {
  const path = leaf.path.join(".");
  if (!Object.hasOwn(TYPE_SET, leaf.type)) {
    return [{ path, message: `unknown token type ${JSON.stringify(leaf.type)}` }];
  }
  const issues = valueIssues(leaf, index, leaf.value, undefined);
  for (const [mode, value] of Object.entries(leaf.modes ?? {})) {
    issues.push(...valueIssues(leaf, index, value, mode));
  }
  return issues;
}

function isLeadingPath(path: string): boolean {
  return (
    path.startsWith("font.leading.") ||
    (path.startsWith("font.style.") && path.endsWith(".leading"))
  );
}

/** Duplicate custom property names silently drop a token, so they are an issue. */
function duplicateVarIssues(leaves: TokenLeaf[]): ValidationIssue[] {
  const byVar: Record<string, string[]> = {};
  for (const leaf of leaves) {
    const name = leaf.path.join("-").toLowerCase();
    const paths = (byVar[name] ??= []);
    paths.push(leaf.path.join("."));
  }

  const issues: ValidationIssue[] = [];
  for (const name of Object.keys(byVar)) {
    const paths = byVar[name] as string[];
    if (paths.length > 1) {
      issues.push({
        path: paths[0] as string,
        message: `tokens ${paths.join(", ")} all emit --${name}`,
      });
    }
  }
  return issues;
}
/**
 * An override for a mode the theme does not serve is dead weight.
 *
 * `modes` at the document root says what the theme SERVES, and a mode it
 * serves but does not override falls back to the base values — so a theme
 * that serves dark without a single dark override is a complete theme, not
 * a half-dark one. The other direction is a defect: a `$modes.dark` value on
 * a theme that serves only light is never shown, so the declaration is a
 * promise nothing keeps and a reader cannot tell it apart from a mistake.
 */
function unservedModeIssues(
  index: TokenIndex,
  served: readonly ("light" | "dark")[],
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  for (const [path, node] of Object.entries(index.nodes)) {
    if (node.kind !== "token" || node.modes === undefined) continue;
    for (const mode of Object.keys(node.modes)) {
      if (mode === "light" || mode === "dark") {
        if (served.includes(mode)) continue;
      }
      issues.push({
        path,
        message: `the theme does not serve "${mode}", so the "${mode}" value here is never shown`,
      });
    }
  }
  return issues;
}

/**
 * Check a token tree for missing required tokens, unresolvable references,
 * alias cycles, unknown types, and values a browser will not accept.
 *
 * `opts.required` lists DTCG dotted paths that must exist. An entry is
 * satisfied by a group OR a token at exactly that path, so `color` and
 * `color.brand` are both meaningful; matching is always on the full path.
 */
export function validateTokens(tree: TokenTree, opts: ValidateOptions = {}): ValidationReport {
  const issues: ValidationIssue[] = [];
  const index = indexTree(tree);
  const leaves = Object.values(index.leaves);

  if (tree.length === 0) {
    issues.push({ path: "", message: "token tree is empty" });
  }

  for (const required of opts.required ?? []) {
    if (index.nodes[required] === undefined) {
      issues.push({
        path: required,
        message: `missing required token "${required}"`,
      });
    }
  }

  for (const node of walk(tree)) {
    if (node.kind === "group") {
      if (node.children.length === 0) {
        issues.push({
          path: node.path.join("."),
          message: "group has no tokens",
        });
      }
      continue;
    }
    issues.push(...leafIssues(node, index));
  }

  for (const cycle of detectCycles(tree)) {
    issues.push({
      path: cycle[0] as string,
      message: `alias cycle: ${[...cycle, cycle[0] as string].join(" -> ")}`,
    });
  }

  issues.push(...duplicateVarIssues(leaves));

  // The modes the document serves are the claim it makes; a value written
  // for a mode it does not serve is never shown. The check reads the claim
  // from the caller's `modes`, never from the presence of an override:
  // existence cannot say what is served.
  if (opts.modes !== undefined) {
    issues.push(...unservedModeIssues(index, opts.modes));
  }

  return { valid: issues.length === 0, issues };
}

/** Every node of a tree, groups included, in document order. */
function* walk(nodes: TokenNode[]): Generator<TokenNode> {
  for (const node of nodes) {
    yield node;
    if (node.kind === "group") yield* walk(node.children);
  }
}
