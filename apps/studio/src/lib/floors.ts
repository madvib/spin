/**
 * What a failing contrast floor can be cleared with: the token value that
 * lands on the luminance the floor names, measured and mixed with the theme
 * module's own functions so the offered number re-measures as promised.
 */

import {
  contrastRatio,
  indexTree,
  legibilityFloors,
  mixColors,
  parseTokens,
  relativeLuminance,
  resolveAliases,
  toHex,
  validateTheme,
} from "@spinjs/theme";
import { tokenValue } from "./overview.ts";
import { declaredModes } from "./theme.ts";

/** Which way a colour has to move to clear a floor. */
export type Direction = "darker" | "lighter";

/** The edit that clears a floor. */
export interface Remedy {
  /** The token to edit, as the path the author edits it by. */
  readonly path: string;
  /** The value it holds now. */
  readonly from: string;
  /** The value it would take. */
  readonly value: string;
  /** Which way it moves. */
  readonly direction: Direction;
  /** The ratio the value reaches against the surface. */
  readonly ratio: number;
  /** The surface it is measured on, as a path. */
  readonly bg: string;
  /** The mode to write the fix into; absent for a base finding. */
  readonly mode?: string;
}

/** A floor the document does not clear, and what would clear it. */
export interface FloorFinding {
  /** The token that fails, as a path. */
  readonly path: string;
  /** The token that fails, as the floor names it. */
  readonly fg: string;
  /** The surface it is read on, as a path. */
  readonly bg: string;
  /** The floor the pair owes. */
  readonly min: number;
  /** What the pair measures now. */
  readonly ratio: number;
  /** The edit that clears it. */
  readonly remedy: Remedy;
}

/** One declared floor, resolved and measured in a single mode. */
interface FloorPair {
  readonly fg: string;
  readonly bg: string;
  readonly min: number;
  readonly fgValue: string;
  readonly bgValue: string;
  readonly ratio: number;
}

/** The ratio a pair of colours makes; undefined when either is not a colour, or the math is not finite. */
function measuredRatio(a: string, b: string): number | undefined {
  if (toHex(a) === undefined || toHex(b) === undefined) return undefined;
  const ratio = contrastRatio(a, b);
  return Number.isFinite(ratio) ? ratio : undefined;
}

/**
 * Every declared floor whose pair resolves in `mode` (the base when
 * undefined), with its measured ratio. Unreadable colours are skipped:
 * they have no ratio to remedy.
 */
function floorPairs(
  text: string,
  mode: string | undefined,
): readonly FloorPair[] {
  const parsed = parseTokens(text);
  if (!parsed.ok) return [];
  const index = mode === undefined
    ? indexTree(resolveAliases(parsed.tree).tree)
    : undefined;
  const held = (path: string): string | undefined => {
    if (index !== undefined) {
      const value = index.leaves[path]?.value;
      return typeof value === "string" ? value : undefined;
    }
    return mode === undefined ? undefined : tokenValue(parsed.tree, mode, path);
  };
  const pairs: FloorPair[] = [];
  for (const floor of legibilityFloors()) {
    if (!Number.isFinite(floor.min)) continue;
    const fgValue = held(floor.fg);
    const bgValue = held(floor.bg);
    if (fgValue === undefined || bgValue === undefined) continue;
    const ratio = measuredRatio(fgValue, bgValue);
    if (ratio === undefined) continue;
    pairs.push({
      fg: floor.fg,
      bg: floor.bg,
      min: floor.min,
      fgValue,
      bgValue,
      ratio,
    });
  }
  return pairs;
}

/**
 * The floors a document breaks, with the edit that clears each. No mode
 * judges the base values; a mode judges the values it shows.
 */
export function floorFindings(
  text: string,
  mode?: string,
): readonly FloorFinding[] {
  const findings: FloorFinding[] = [];
  for (const pair of floorPairs(text, mode)) {
    if (pair.ratio >= pair.min) continue;
    const remedy = clearingValue(
      pair.fg,
      pair.fgValue,
      pair.bg,
      pair.bgValue,
      pair.min,
    );
    if (remedy === undefined) continue;
    findings.push({
      path: pair.fg,
      fg: pair.fg,
      bg: pair.bg,
      min: pair.min,
      ratio: pair.ratio,
      remedy: mode === undefined ? remedy : { ...remedy, mode },
    });
  }
  return findings;
}

/**
 * One floor, measured in one mode.
 */
export interface MeasuredFloor {
  /** The role that is read. */
  readonly fg: string;
  /** The surface it is read on. */
  readonly bg: string;
  /** The ratio the pair owes. */
  readonly min: number;
  /** The ratio the pair measures. */
  readonly ratio: number;
  /** The value the role would take to clear the floor, when one exists. */
  readonly remedy: string | null;
  /** Which way that value moves, when a remedy exists. */
  readonly remedyDirection: Direction | null;
}
/**
 * Every floor the contract declares, measured in one mode, with the value
 * that would clear it when the pair currently fails.
 */
export function measureFloors(
  text: string,
  mode: string,
): readonly MeasuredFloor[] {
  return floorPairs(text, mode).map((pair) => {
    const remedy = pair.ratio < pair.min
      ? clearingValue(pair.fg, pair.fgValue, pair.bg, pair.bgValue, pair.min)
      : undefined;
    return {
      fg: pair.fg,
      bg: pair.bg,
      min: pair.min,
      ratio: pair.ratio,
      remedy: remedy?.value ?? null,
      remedyDirection: remedy?.direction ?? null,
    };
  });
}

const BLACK = "#000000";
const WHITE = "#ffffff";

/**
 * The edit that clears a floor, or nothing when there is none: the nearer
 * of the two luminances that clear it, measured against the surface.
 */
function clearingValue(
  path: string,
  fg: string,
  bgPath: string,
  bg: string,
  min: number,
): Remedy | undefined {
  if (!Number.isFinite(min) || min <= 0) return undefined;
  if (toHex(fg) === undefined || toHex(bg) === undefined) return undefined;
  const fgLuminance = relativeLuminance(fg);
  const bgLuminance = relativeLuminance(bg);
  if (!Number.isFinite(fgLuminance) || !Number.isFinite(bgLuminance)) {
    return undefined;
  }

  // The luminances that clear the floor, one on each side of the surface.
  const dark = (bgLuminance + 0.05) / min - 0.05;
  const light = min * (bgLuminance + 0.05) - 0.05;

  const moves: {
    readonly target: number;
    readonly toward: "black" | "white";
    readonly direction: Direction;
  }[] = [];
  // Darker counts only below the surface, and only when black can clear it.
  if (dark >= 0 && dark <= bgLuminance && dark <= fgLuminance) {
    moves.push({ target: dark, toward: "black", direction: "darker" });
  }
  // Lighter counts only above the surface, and only when white clears it.
  if (light <= 1 && light >= fgLuminance) {
    moves.push({ target: light, toward: "white", direction: "lighter" });
  }
  if (moves.length === 0) return undefined;

  moves.sort((a, b) =>
    Math.abs(a.target - fgLuminance) - Math.abs(b.target - fgLuminance)
  );
  const move = moves[0];
  if (move === undefined) return undefined;

  const end = move.toward === "black" ? BLACK : WHITE;
  const amount = amountAtLuminance(fg, end, move.target);
  let value = mixColors(fg, end, amount);
  let ratio = measuredRatio(value, bg);
  if (ratio === undefined) return undefined;
  // The mix lands on eight bits a colour, and a hair short of the floor is
  // still short of it: step further the same way, which can only raise the
  // ratio.
  for (let step = 1; ratio < min && step <= 24; step++) {
    value = mixColors(fg, end, Math.min(1, amount + step * 0.01));
    const next = measuredRatio(value, bg);
    if (next === undefined) return undefined;
    ratio = next;
  }
  if (ratio < min) return undefined;

  return {
    path,
    from: fg,
    value,
    direction: move.direction,
    ratio,
    bg: bgPath,
  };
}

/**
 * How far along the mix from a colour to an end its luminance reaches a
 * target; bisection, since luminance is monotonic along the mix.
 */
function amountAtLuminance(
  from: string,
  end: string,
  target: number,
): number {
  let low = 0;
  let high = 1;
  for (let step = 0; step < 48; step++) {
    const middle = (low + high) / 2;
    const luminance = relativeLuminance(mixColors(from, end, middle));
    if (end === BLACK ? luminance > target : luminance < target) {
      low = middle;
    } else {
      high = middle;
    }
  }
  return high;
}

/** What a remedy says, in a sentence. */
export function remedyText(remedy: Remedy): string {
  const verb = remedy.direction === "darker" ? "Darken" : "Lighten";
  const mode = remedy.mode === undefined ? "" : ` in ${remedy.mode}`;
  return `${verb} ${remedy.path} to ${remedy.value}${mode} — ${
    remedy.ratio.toFixed(2)
  }:1 on ${remedy.bg}.`;
}

/** One thing the checks found about a document. */
export interface Check {
  /** The token the finding is about, as the path an author edits it by. */
  readonly path: string;
  /** What the theme module says is wrong. */
  readonly message: string;
  /** What would put it right, when the finding is a floor. */
  readonly remedy: Remedy | undefined;
}

/**
 * Theme findings, each with the edit that clears a floor failure. Every
 * served mode is read: a restatement can break a floor the base keeps.
 */
export function checks(text: string): readonly Check[] {
  const report = validateTheme(text);
  const remedies = new Map(
    floorFindings(text).map((finding) => [finding.path, finding.remedy]),
  );
  const issues = [
    ...(report.error === undefined
      ? []
      : [{ path: "", message: report.error }]),
    ...report.issues,
  ];
  const found: Check[] = issues.map((issue) => ({
    path: issue.path,
    message: issue.message,
    remedy: remedies.get(issue.path),
  }));

  // The restatements: every served mode after the first, which is the base.
  const [, ...restatements] = declaredModes(text);
  for (const mode of restatements) {
    for (const finding of floorFindings(text, mode)) {
      found.push({
        path: finding.path,
        message: `${finding.path} measures ${
          finding.ratio.toFixed(2)
        }:1 on ${finding.bg} in ${mode} — the floor is ${finding.min}:1.`,
        remedy: finding.remedy,
      });
    }
  }
  return found;
}
