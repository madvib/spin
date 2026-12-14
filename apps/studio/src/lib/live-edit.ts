/**
 * The live edit's arithmetic: a control's travel share, the value a reset
 * puts back, and whether a proposed edit may land (the theme module's own
 * judgement, asked as the build asks it). Pure: testable without a window.
 */

import {
  aliasTarget,
  contrastRatio,
  indexTree,
  legibilityFloors,
  parseTokens,
  resolveAliases,
  validateTheme,
  validateTokens,
  valuesInMode,
} from "@spinjs/theme";
import type { ValidationIssue } from "@spinjs/theme";
import { isCompositeType, parseComposite } from "./tokens.ts";
import type { Composite } from "./tokens.ts";

/**
 * The share of a track's travel a value has covered, as a percentage.
 * No travel (or a non-finite bound) has no share; out-of-bounds values clamp.
 */
export function rangeProgress(
  value: number,
  min: number,
  max: number,
): string {
  if (![value, min, max].every(Number.isFinite)) return "0%";
  const span = max - min;
  if (span <= 0) return "0%";
  const share = (value - min) / span;
  const clamped = Math.min(1, Math.max(0, share));
  return `${Math.round(clamped * 10_000) / 100}%`;
}

/**
 * The value a document declares for a token, in one mode; undefined when
 * the document does not parse or declares nothing there.
 */
export function declaredValue(
  text: string,
  path: string,
  mode: string,
): string | undefined {
  const parsed = parseTokens(text);
  if (!parsed.ok) return undefined;
  const value = valuesInMode(parsed.tree, mode).get(path);
  if (value === undefined || value === null) return undefined;
  return typeof value === "string" ? value : String(value);
}

/**
 * The token a control edits: its label if it has one, else the `token-`
 * prefix stripped from its id; undefined when neither names a token.
 */
export function tokenPath(
  id: string | undefined,
  label: string | undefined,
): string | undefined {
  if (label !== undefined && label !== "") return label;
  if (id === undefined) return undefined;
  const prefix = "token-";
  return id.startsWith(prefix) ? id.slice(prefix.length) : undefined;
}

/**
 * One token in the active mode: its raw spelling, alias target, whether
 * dark restates it, and whether the session moved it from the project's value.
 */
export interface TokenStatus {
  readonly raw: string | undefined;
  readonly aliasOf: string | undefined;
  readonly restatedInDark: boolean;
  readonly modified: boolean;
}

export function tokenStatus(
  currentText: string,
  projectText: string | undefined,
  path: string,
  mode: string,
): TokenStatus {
  const current = declaredValue(currentText, path, mode);
  const declared = projectText === undefined
    ? current
    : declaredValue(projectText, path, mode);
  let restatedInDark = false;
  if (mode === "dark") {
    const parsed = parseTokens(currentText);
    if (parsed.ok) {
      restatedInDark =
        indexTree(parsed.tree).leaves[path]?.modes?.["dark"] !== undefined;
    }
  }
  const target = current !== undefined ? aliasTarget(current) : null;
  return {
    raw: current,
    aliasOf: target ?? undefined,
    restatedInDark,
    modified: current !== declared,
  };
}

/**
 * Every problem the theme module finds in a document, asked as the build
 * asks it. An unparseable document is one problem at no token.
 */
function problemsOf(text: string): readonly ValidationIssue[] {
  const report = validateTheme(text);
  if (report.error !== undefined) {
    return [{ path: "", message: report.error }];
  }
  return report.issues;
}

/**
 * A refusal: what is wrong, and the token it is about.
 */
export interface Refusal {
  /** The token the refusal is about, as the path an author edits it by. */
  readonly path: string;
  /** What is wrong, in the theme module's own words. */
  readonly message: string;
}

/**
 * The theme module's judgement of one composite part, asked as a token of
 * the part's own type. Aliases and empty values are not judged here.
 */
function partIssue(type: string, value: string): string | undefined {
  if (value === "") return undefined;
  if (aliasTarget(value) !== null) return undefined;
  const parsed = parseTokens(JSON.stringify({
    probe: { $type: type, $value: value },
  }));
  if (!parsed.ok) return parsed.error;
  const report = validateTokens(parsed.tree);
  return report.issues[0]?.message;
}

/**
 * The role a composite's colour wears: the floor named by the composite's
 * last segment, e.g. `border.focus-ring` owes `color.focus-ring`. A name
 * naming no role owes no floor.
 */
function roleOf(path: string): string {
  return `color.${path.split(".").pop() ?? ""}`;
}

/**
 * The colours a composite carries, one per part that holds one.
 */
function colorsOf(composite: Composite): readonly string[] {
  if (composite.type === "border") return [composite.color];
  if (composite.type === "gradient") {
    return composite.stops.map((stop) => stop.color);
  }
  return [];
}

/**
 * Why a composite's part may not land: each part judged by the theme
 * module, then the colour's legibility floor.
 */
function compositeIssue(
  text: string,
  path: string,
  composite: Composite,
): string | undefined {
  const parts: readonly { type: string; value: string }[] =
    composite.type === "border"
      ? [
        { type: "dimension", value: composite.width },
        { type: "strokeStyle", value: composite.style },
        { type: "color", value: composite.color },
      ]
      : composite.type === "transition"
      ? [
        { type: "duration", value: composite.duration },
        { type: "cubicBezier", value: composite.easing },
        { type: "duration", value: composite.delay },
      ]
      : composite.stops.map((stop) => ({ type: "color", value: stop.color }));
  for (const part of parts) {
    const issue = partIssue(part.type, part.value);
    if (issue !== undefined) return issue;
  }
  return floorIssue(text, path, composite);
}

/** `color.surface` as authors read it: `surface`. */
function shortRole(role: string): string {
  return role.startsWith("color.") ? role.slice("color.".length) : role;
}

/**
 * The floor a composite's colour owes, measured by the theme module.
 */
function floorIssue(
  text: string,
  path: string,
  composite: Composite,
): string | undefined {
  const role = roleOf(path);
  const floors = legibilityFloors().filter((floor) => floor.fg === role);
  if (floors.length === 0) return undefined;
  const parsed = parseTokens(text);
  if (!parsed.ok) return undefined;
  const index = indexTree(resolveAliases(parsed.tree).tree);
  const colors = colorsOf(composite).filter((color) => color !== "");
  if (colors.length === 0) return undefined;
  for (const floor of floors) {
    const surface = index.leaves[floor.bg]?.value;
    if (typeof surface !== "string") continue;
    for (const color of colors) {
      let ratio: number;
      try {
        ratio = contrastRatio(color, surface);
      } catch {
        // Unreadable colour: the part rule has already reported it.
        continue;
      }
      if (ratio < floor.min) {
        return `${shortRole(role)} on ${shortRole(floor.bg)} is ${
          ratio.toFixed(2)
        }:1 — text needs ${floor.min}:1`;
      }
    }
  }
  return undefined;
}

/**
 * Why a composite the author is holding may not land, in the theme
 * module's words; the document's own problems are the build's business.
 */
function compositeRefusal(
  text: string,
  touched: readonly string[],
): Refusal | undefined {
  const parsed = parseTokens(text);
  if (!parsed.ok) return undefined;
  const index = indexTree(parsed.tree);
  for (const path of touched) {
    const leaf = index.leaves[path];
    if (leaf === undefined) continue;
    if (!isCompositeType(leaf.type)) continue;
    if (typeof leaf.value !== "string") continue;
    const composite = parseComposite(leaf.type, leaf.value);
    if (composite === undefined) continue;
    const message = compositeIssue(text, path, composite);
    if (message !== undefined) return { path, message };
  }
  return undefined;
}

/** A problem, read as a sentence: the token first, then what is wrong. */
function said(issue: ValidationIssue): string {
  return issue.path === "" ? issue.message : `${issue.path}: ${issue.message}`;
}

/**
 * Why an edit may not land: the proposal may carry no problem the document
 * did not have, and may not leave a touched token broken. A document broken
 * elsewhere stays editable, so it can be repaired here.
 */
export function editRefusal(
  before: string,
  after: string,
  touched: readonly string[] = [],
): Refusal | undefined {
  const composite = compositeRefusal(after, touched);
  if (composite !== undefined) return composite;
  const held = new Set(problemsOf(before).map((issue) => issue.path));
  const paths = new Set(touched);
  const introduced = problemsOf(after).filter((issue) =>
    !held.has(issue.path) || paths.has(issue.path)
  );
  if (introduced.length === 0) return undefined;
  const issue = introduced.find((candidate) => paths.has(candidate.path)) ??
    introduced[0]!;
  return { path: issue.path, message: said(issue) };
}

/**
 * Why a document does not build, in the theme module's words; undefined
 * when it builds.
 */
export function documentFailure(text: string): string | undefined {
  const problems = problemsOf(text);
  if (problems.length === 0) return undefined;
  return problems.map(said).join("; ");
}
