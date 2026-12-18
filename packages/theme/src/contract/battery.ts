/**
 * Every mechanical gate a theme document is held to, answered gate by gate.
 *
 * Invariants: scales, motion, and modes-restraint are judged once, on the
 * base document; legibility is judged in every mode the document serves
 * and varies in. Runs on any text — an unparseable document reports the
 * parse error under completeness and runs no other gate.
 */

import { parseDocument } from "../pipeline/parse.ts";
import { indexTree, resolveAliases } from "../pipeline/resolve.ts";
import type { TokenIndex } from "../pipeline/resolve.ts";
import type {
  TokenLeaf,
  TokenTree,
  ValidationIssue,
} from "../pipeline/types.ts";
import { validateTokens } from "../pipeline/validate.ts";
import { isColor, relativeLuminance } from "../pipeline/color.ts";
import { type Mode, treeInMode } from "../modes.ts";
import { LOOP_DURATION, LOOP_FALLBACK, STROBE_FLOOR_MS } from "./motion.ts";
import { requiredPaths } from "./roles.ts";
import { validateLegibility, validateStateLegibility } from "./schema.ts";

/** The gates the battery runs, in the order the skill lists them. */
export const GATES = [
  "completeness",
  "legibility",
  "scales",
  "motion",
  "modes",
  "invariance",
] as const;

/** The name of one gate. */
export type GateName = (typeof GATES)[number];

/** What one gate found. */
export interface GateResult {
  /** The gate's name, as the skill names it. */
  readonly gate: GateName;
  /** Everything the gate found, in the module's own words. */
  readonly issues: readonly ValidationIssue[];
}

/** What the battery found, gate by gate. */
export interface BatteryReport {
  /** One entry per gate, in the order the gates run. */
  readonly gates: readonly GateResult[];
  /** Every issue the battery found, gates in order. */
  readonly issues: readonly ValidationIssue[];
  /** Whether the document owes nothing. */
  readonly valid: boolean;
}

/** What a caller may state about the document it is judging. */
export interface BatteryOptions {
  /** Dotted paths the document must declare. Absent: the base roles. */
  readonly required?: readonly string[];
  /** Modes the document serves. Absent: its root `modes` field. */
  readonly modes?: readonly Mode[];
  /** Mode to judge in. Absent: base plus every served mode it varies in. */
  readonly mode?: Mode;
}

/** The battery, over one document; the report is per gate, in gate order. */
export function themeGates(
  text: string,
  options: BatteryOptions = {},
): BatteryReport {
  const parsed = parseDocument(text);
  if (!parsed.ok) {
    const issue: ValidationIssue = { path: "", message: parsed.error };
    return {
      gates: GATES.map((gate) => ({
        gate,
        issues: gate === "completeness" ? [issue] : [],
      })),
      issues: [issue],
      valid: false,
    };
  }

  const served = options.modes ?? [...(parsed.modes ?? [])];
  const leaves = leavesOf(parsed.tree);
  const judged = judgedModes(leaves, served, options.mode);

  const gates: GateResult[] = [
    {
      gate: "completeness",
      issues: validateTokens(parsed.tree, {
        required: options.required ?? requiredPaths(),
        ...(served.length > 0 ? { modes: served } : {}),
      }).issues,
    },
    { gate: "legibility", issues: legibilityIssues(parsed.tree, judged) },
    { gate: "scales", issues: scaleIssues(parsed.tree) },
    { gate: "motion", issues: motionIssues(parsed.tree) },
    { gate: "modes", issues: modeIssues(parsed.tree, leaves, served) },
    { gate: "invariance", issues: invarianceIssues(parsed.tree, leaves) },
  ];
  const issues = gates.flatMap((gate) => gate.issues);
  return { gates, issues, valid: issues.length === 0 };
}

/** One gate, over one document. */
export function themeGate(
  gate: GateName,
  text: string,
  options: BatteryOptions = {},
): GateResult {
  const report = themeGates(text, options);
  return report.gates.find((entry) => entry.gate === gate) ?? {
    gate,
    issues: [],
  };
}

/* ------------------------------------------------------------------ helpers -- */

/**
 * Modes judged: base always, plus each served mode the document varies
 * in (a served mode it does not vary renders as base).
 */
function judgedModes(
  leaves: readonly TokenLeaf[],
  served: readonly Mode[],
  only: Mode | undefined,
): readonly string[] {
  if (only !== undefined) return [only];
  const modes = [BASE_MODE];
  for (const mode of served) {
    if (!variesIn(leaves, mode)) continue;
    modes.push(mode);
  }
  return modes;
}

/** Whether any leaf carries a value for the mode. */
function variesIn(leaves: readonly TokenLeaf[], mode: string): boolean {
  return leaves.some((leaf) => leaf.modes?.[mode] !== undefined);
}

/** Every leaf in a tree, depth-first. */
function leavesOf(tree: TokenTree): TokenLeaf[] {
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

/** The base mode's name in judged-mode lists and treeFor/resolvedIn. */
const BASE_MODE = "base";

/** The tree as it reads in one mode — the base when the mode is the base. */
function treeFor(tree: TokenTree, mode: string): TokenTree {
  return mode === BASE_MODE ? tree : treeInMode(tree, mode);
}

/** The document's leaves as they read in one mode, aliases followed. */
function resolvedIn(tree: TokenTree, mode: string): TokenIndex {
  return indexTree(resolveAliases(treeFor(tree, mode)).tree);
}

/* ------------------------------------------------------------------- gates -- */

/**
 * The legibility gate: every floor the contract declares, in every mode.
 *
 * The floors are the contract's own list, so the gate and the contract cannot
 * disagree about what a theme owes. A mode is judged with the values it
 * wears: the dark palette's own fills and inks, not the light ones.
 */
function legibilityIssues(
  tree: TokenTree,
  judged: readonly string[],
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  for (const mode of judged) {
    const wearing = treeFor(tree, mode);
    for (const issue of validateLegibility(wearing)) {
      issues.push({ ...issue, message: `${mode}: ${issue.message}` });
    }
    for (const issue of validateStateLegibility(wearing)) {
      issues.push({ ...issue, message: `${mode}: ${issue.message}` });
    }
  }
  return issues;
}

/**
 * The scales gate, on the base document only.
 *
 * Invariant: steps grow. Elevation steps may tie only when the step
 * declares no elevation (`none`).
 */
function scaleIssues(tree: TokenTree): ValidationIssue[] {
  const index = resolvedIn(tree, BASE_MODE);
  return [
    ...ladderIssues(index, "spacing", spacingOrder),
    ...ladderIssues(index, "radius", radiusOrder),
    ...elevationIssues(index),
  ];
}

/** The canonical order of the radius steps, smallest first. */
const RADIUS_ORDER = ["none", "sm", "md", "lg", "full"] as const;

/** Radius steps in ladder order; steps outside the canonical list are skipped. */
function radiusOrder(steps: readonly string[]): readonly string[] {
  return RADIUS_ORDER.filter((step) => steps.includes(step));
}

const SPACING_STEP_RE = /^\d+$/;

/** Spacing steps in numeric order; non-numeric steps are skipped. */
function spacingOrder(steps: readonly string[]): readonly string[] {
  return steps
    .filter((step) => SPACING_STEP_RE.test(step))
    .sort((a, b) => Number(a) - Number(b));
}

/** One ladder's steps, in the order the ladder reads. */
function ladderIssues(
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
    const value = lengthOf(leaf.value);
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
function lengthOf(value: unknown): number | undefined {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : undefined;
  }
  if (typeof value !== "string") return undefined;
  const match = LENGTH_RE.exec(value.trim());
  if (match === null) return undefined;
  const amount = Number(match[1]);
  if (!Number.isFinite(amount)) return undefined;
  return match[2] === "rem" || match[2] === "em"
    ? amount * ROOT_FONT_PX
    : amount;
}

/** The shadow elevation steps, smallest first. */
const ELEVATION_STEPS = ["sm", "md", "lg"] as const;

/**
 * The elevation ladder: steps do not get quieter going up, and two steps
 * may share a weight only when the tied step is `none`.
 */
function elevationIssues(index: TokenIndex): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  let previous: { step: string; weight: number; value: string } | undefined;
  for (const step of ELEVATION_STEPS) {
    const raw = index.leaves[`shadow.${step}`]?.value;
    if (typeof raw !== "string") continue;
    const weight = shadowWeight(raw);
    if (previous !== undefined) {
      if (previous.weight > weight) {
        issues.push({
          path: `shadow.${step}`,
          message:
            `the elevation ladder descends: shadow.${previous.step} weighs ${previous.weight} and shadow.${step} weighs ${weight}`,
        });
      } else if (
        previous.weight === weight && previous.value.trim() !== "none"
      ) {
        issues.push({
          path: `shadow.${step}`,
          message:
            `shadow.${previous.step} and shadow.${step} are one elevation under two names`,
        });
      }
    }
    previous = { step, weight, value: raw };
  }
  return issues;
}

const SHADOW_PX_RE = /(-?\d*\.?\d+)px/g;

/** A shadow's weight: the px lengths it moves, summed. `none` weighs nothing. */
function shadowWeight(value: string): number {
  let total = 0;
  for (const [, length] of value.matchAll(SHADOW_PX_RE)) {
    const amount = Math.abs(Number(length));
    if (Number.isFinite(amount)) total += amount;
  }
  return total;
}

/**
 * The motion gate, on the base document only: the loop step (or its
 * fallback) must hold the strobe floor.
 */
function motionIssues(tree: TokenTree): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const index = resolvedIn(tree, BASE_MODE);
  const loop = index.leaves[LOOP_DURATION];
  const fallback = index.leaves[LOOP_FALLBACK];
  const source = loop ?? fallback;
  if (source === undefined) return issues;
  const value = source.value;
  if (typeof value !== "string") return issues;
  const ms = durationMs(value);
  if (ms === undefined) {
    issues.push({
      path: source.path.join("."),
      message: `the loop duration must be a duration, got ${
        JSON.stringify(value)
      }`,
    });
    return issues;
  }
  if (ms < STROBE_FLOOR_MS) {
    issues.push({
      path: source.path.join("."),
      message: `a ${ms}ms loop is a strobe; the floor is ${STROBE_FLOOR_MS}ms`,
    });
  }
  return issues;
}

const DURATION_RE = /^(\d*\.?\d+)(ms|s)$/;

/** A CSS duration as milliseconds, or undefined when not a finite duration. */
function durationMs(value: string): number | undefined {
  const match = DURATION_RE.exec(value.trim());
  if (match === null) return undefined;
  const amount = Number(match[1]);
  if (!Number.isFinite(amount)) return undefined;
  return match[2] === "s" ? amount * 1000 : amount;
}

/**
 * The modes gate: a served mode the document never restates fails, unless
 * the base already reads as that mode.
 */
function modeIssues(
  tree: TokenTree,
  leaves: readonly TokenLeaf[],
  served: readonly Mode[],
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  if (served.length === 0) return issues;
  const index = resolvedIn(tree, BASE_MODE);
  for (const mode of served) {
    if (variesIn(leaves, mode)) continue;
    if (baseReadsAs(index, mode)) continue;
    issues.push({
      path: "modes",
      message:
        `the theme serves "${mode}" but restates nothing for it, so the ${mode} mode is the base rendering`,
    });
  }
  return issues;
}

/** Whether the base rendering already reads as the mode. */
function baseReadsAs(index: TokenIndex, mode: Mode): boolean {
  const surface = index.leaves["color.surface"]?.value;
  const ink = index.leaves["color.text"]?.value;
  if (typeof surface !== "string" || typeof ink !== "string") return true;
  let surfaceLuminance: number;
  let inkLuminance: number;
  try {
    surfaceLuminance = relativeLuminance(surface);
    inkLuminance = relativeLuminance(ink);
  } catch {
    // A colour this package cannot read is the completeness gate's business.
    return true;
  }
  return mode === "dark"
    ? surfaceLuminance < inkLuminance
    : surfaceLuminance > inkLuminance;
}

/**
 * The invariance gate: a mode may change only ink and the focus ring.
 * A restatement equal to the base value is not a change.
 */
function invarianceIssues(
  tree: TokenTree,
  leaves: readonly TokenLeaf[],
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const before = resolvedIn(tree, BASE_MODE);
  for (const mode of modesIn(leaves)) {
    const resolved = resolvedIn(tree, mode);
    for (const leaf of leaves) {
      if (leaf.modes?.[mode] === undefined) continue;
      const path = leaf.path.join(".");
      const value = resolved.leaves[path]?.value;
      if (value === before.leaves[path]?.value) continue;
      if (leaf.path[0] === "focus") continue;
      if (isInk(value)) continue;
      issues.push({
        path,
        message:
          `the ${mode} mode restates ${path}, and a mode changes ink and focus, not ${
            leaf.path[0]
          }`,
      });
    }
  }
  return issues;
}

/** Every mode a document says anything about. */
function modesIn(leaves: readonly TokenLeaf[]): readonly string[] {
  const out = new Set<string>();
  for (const leaf of leaves) {
    for (const mode of Object.keys(leaf.modes ?? {})) out.add(mode);
  }
  return [...out];
}

const INK_RE =
  /\b(?:rgb|rgba|oklch|oklab|hsla?|color)\(|#[0-9a-f]{3,8}\b|var\(--color-/i;

/** Whether a value is an ink: a colour, or a colour with a blur (a shadow). */
function isInk(value: unknown): boolean {
  if (typeof value !== "string") return false;
  if (isColor(value)) return true;
  return INK_RE.test(value);
}
