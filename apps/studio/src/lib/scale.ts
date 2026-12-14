/**
 * Arithmetic on authored numeric strings, preserving each value's unit
 * and written precision. The outlier rule (`robustMax`) keeps a pill
 * such as `radius.full` from pinning every slider in its family at zero.
 */

/** Px per rem at the root font size. */
export const ROOT_PX = 16;
const MS_PER_SEC = 1000;
/** Canonical (px/ms) ceiling above which a length is an outlier, not a step. */
const MAX_CANONICAL = 512;

/** What a value is, by shape — how it scales and what a slider steps it in. */
export interface Measure {
  readonly kind: "duration" | "length" | "number";
  readonly n: number;
  readonly unit: string;
}

/** Slider bounds, in the row's own number and unit. */
export interface Range {
  readonly min: number;
  readonly max: number;
  readonly step: number;
}

const DURATION = /^(-?[\d.]+)(ms|s)$/;
const LENGTH = /^(-?[\d.]+)(rem|em|px|%)$/;
const BARE = /^-?[\d.]+$/;

function matchOf(
  match: RegExpMatchArray,
  kind: Measure["kind"],
): Measure | undefined {
  const n = Number(match[1]);
  if (!Number.isFinite(n)) return undefined;
  return { kind, n, unit: match[2] ?? "" };
}

/** Read a value into a number and the unit it speaks; undefined when it has no number. */
export function measure(value: string): Measure | undefined {
  const text = value.trim();
  const duration = text.match(DURATION);
  if (duration !== null) return matchOf(duration, "duration");
  const length = text.match(LENGTH);
  if (length !== null) return matchOf(length, "length");
  if (BARE.test(text)) {
    const n = Number(text);
    if (Number.isFinite(n)) return { kind: "number", n, unit: "" };
  }
  return undefined;
}

/** The decimals the author wrote, capped so a pathological value stays sane. */
function decimals(text: string): number {
  const digits = text.trim().match(/-?[\d.]+/)?.[0] ?? "0";
  const dot = digits.indexOf(".");
  if (dot === -1) return 0;
  return Math.min(digits.length - dot - 1, 4);
}

/** Step quantum: system grids (rem/duration) win; elsewhere the author's written precision. */
function quantumOf(raw: string, m: Measure): number {
  if (m.unit === "rem") {
    return Math.abs(m.n) >= 0.5 ? 0.125 : 0.0625;
  }
  if (m.unit === "em") {
    return 0.005;
  }
  if (m.unit === "ms") return 1;
  if (m.unit === "s") return 0.001;
  const d = decimals(raw);
  return d > 0 ? 10 ** -d : 1;
}

/** Rounds away the binary noise a multiplied grid leaves behind. */
function clean(n: number): number {
  return Number(n.toFixed(4));
}

/** Rebuild a value from a number the slider reached, in the unit and grid it had. */
export function quantize(value: string, n: number): string {
  const m = measure(value);
  if (m === undefined || !Number.isFinite(n)) return value;
  const q = quantumOf(value, m);
  return `${clean(Math.round(n / q) * q)}${m.unit}`;
}

/** Value × factor in its own unit; undefined for unscalable values (colour, shadow, curve). */
export function scaleValue(value: string, factor: number): string | undefined {
  const m = measure(value);
  if (m === undefined || !Number.isFinite(factor) || factor <= 0) {
    return undefined;
  }
  return quantize(value, m.n * factor);
}

/** Ramp top: the largest value is dropped when it exceeds 4× the next positive one. */
export function robustMax(values: readonly number[]): number {
  const finite = values.filter((n) => Number.isFinite(n));
  const underCap = finite.filter((n) => n > 0 && n < MAX_CANONICAL);
  const pool = underCap.length > 0 ? underCap : finite;
  const sorted = [...pool].sort((a, b) => b - a);
  const top = sorted[0];
  if (top === undefined) return 0;
  const next = sorted.slice(1).find((n) => n > 0);
  if (next !== undefined && top > 4 * next) return next;
  return top;
}

/** One member of a group of numbers: the token's dotted path and its value. */
export interface ScaleStep {
  readonly path: string;
  readonly value: string;
}

/** What one step will be worth once a gesture lands: a DTCG path and a value. */
export interface ScaleEdit {
  readonly path: string[];
  readonly value: string;
}

/**
 * Every value a group moves to when one row is set: the row's ratio lands
 * on each sibling. Unchanged siblings are not written; a zero before-value
 * or ratio yields the edited row alone.
 */
export function lockstepEdits(
  steps: readonly ScaleStep[],
  editedPath: string,
  next: string,
  linked: boolean,
): ScaleEdit[] {
  const own: ScaleEdit = { path: editedPath.split("."), value: next };
  const edited = steps.find((step) => step.path === editedPath);
  const before = measure(edited?.value ?? "");
  const proposed = measure(next);
  const ratio = before !== undefined && proposed !== undefined &&
      canonical(before) !== 0
    ? canonical(proposed) / canonical(before)
    : 0;
  if (!linked || !Number.isFinite(ratio) || ratio <= 0) return [own];
  const clampedRatio = Math.min(4, Math.max(0.05, ratio));
  const out: ScaleEdit[] = [];
  for (const step of steps) {
    let value: string | undefined;
    if (step.path === editedPath) {
      value = next;
    } else {
      const m = measure(step.value);
      if (m === undefined) continue;
      const stepPx = canonical(m);
      if (
        step.path.endsWith(".full") ||
        (m.kind === "length" && stepPx > MAX_CANONICAL)
      ) {
        continue;
      }
      const factor = m.kind === "length" && stepPx > 0
        ? Math.min(clampedRatio, MAX_CANONICAL / stepPx)
        : clampedRatio;
      value = scaleValue(step.value, factor);
    }
    if (value !== undefined && value !== step.value) {
      out.push({ path: step.path.split("."), value });
    }
  }
  return out;
}

/** A value in px (or ms), so numbers of different units compare at all. */
function canonical(m: Measure): number {
  if (m.kind === "duration") return m.unit === "s" ? m.n * MS_PER_SEC : m.n;
  if (m.unit === "rem" || m.unit === "em") return m.n * ROOT_PX;
  return m.n;
}

/** The ceiling back into the unit the row speaks. */
function fromCanonical(n: number, unit: string): number {
  if (unit === "s") return n / MS_PER_SEC;
  if (unit === "rem" || unit === "em") return n / ROOT_PX;
  return n;
}

/** What a dead track falls back to when the group is all zeroes. */
const FLOOR: Record<string, number> = {
  "": ROOT_PX,
  px: ROOT_PX,
  "%": 100,
  rem: 1,
  em: 1,
  ms: 400,
  s: 0.4,
};

/** Slider bounds: twice the group's robust top, in this row's unit. */
export function sliderRange(value: string, group: readonly string[]): Range {
  const own = measure(value);
  if (own === undefined) return { min: 0, max: 100, step: 1 };
  const values = [own];
  for (const entry of group) {
    const parsed = measure(entry);
    if (parsed !== undefined) values.push(parsed);
  }
  const ownCanonical = canonical(own);
  const scaled = Math.max(
    2 * robustMax(values.map(canonical)),
    2 * Math.abs(ownCanonical),
  );
  const ceiling = scaled > 0
    ? fromCanonical(scaled, own.unit)
    : (FLOOR[own.unit] ?? ROOT_PX);
  // Negative values get track below zero: twice their own magnitude.
  const floor = ownCanonical < 0
    ? clean(fromCanonical(2 * ownCanonical, own.unit))
    : 0;
  return { min: floor, max: clean(ceiling), step: quantumOf(value, own) };
}
