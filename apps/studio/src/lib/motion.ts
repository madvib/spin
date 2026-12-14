/** The identity curve: `linear`, spelled the way a theme spells it. */
const LINEAR_POINTS: readonly [number, number, number, number] = [0, 0, 1, 1];

/** Bisection steps solving a curve's parameter; 24 is exact at drawing sizes. */
const BISECTION_STEPS = 24;

/** `150ms` → 150, `0.25s` → 250. Undefined for anything not a plain duration. */
export function durationMs(value: string): number | undefined {
  const match = value.trim().match(/^(\d+(?:\.\d+)?|\.\d+)(ms|s)$/);
  if (match === null) return undefined;
  const n = Number(match[1]);
  if (!Number.isFinite(n)) return undefined;
  return match[2] === "s" ? n * 1000 : n;
}

/**
 * The four control points of an easing, as `[x1, y1, x2, y2]`.
 * Keywords other than `linear` (e.g. `ease-in-out`) have no drawable form
 * here and are refused rather than guessed.
 */
export function easingControlPoints(
  value: string,
): [number, number, number, number] | undefined {
  const text = value.trim();
  if (text === "linear") return [...LINEAR_POINTS];
  const match = text.match(/^cubic-bezier\(([^)]+)\)$/);
  if (match === null) return undefined;
  const raw = match[1].split(",");
  // An empty part is not zero: `Number("")` is 0, so reject blanks first.
  if (raw.length !== 4 || raw.some((part) => part.trim() === "")) {
    return undefined;
  }
  const parts = raw.map((part) => Number(part.trim()));
  if (parts.some((n) => !Number.isFinite(n))) return undefined;
  return [parts[0], parts[1], parts[2], parts[3]];
}

/**
 * The eased progress at time `t` (0…1 along x) for a curve's control points,
 * solved by bisection on the bezier parameter.
 */
export function bezierY(
  [x1, y1, x2, y2]: readonly [number, number, number, number],
  t: number,
): number {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  const at = (
    a: number,
    b: number,
    s: number,
  ): number => 3 * (1 - s) ** 2 * s * a + 3 * (1 - s) * s ** 2 * b + s ** 3;
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < BISECTION_STEPS; i++) {
    const s = (lo + hi) / 2;
    if (at(x1, x2, s) < t) lo = s;
    else hi = s;
  }
  return at(y1, y2, (lo + hi) / 2);
}

/** The utility an easing row plays: `motion.easing.standard` → `ease-standard`. */
export function easingUtility(path: string): string {
  return `ease-${path.split(".").slice(2).join("-")}`;
}

/** Decimals a dragged handle keeps; finer is pointer noise. */
const HANDLE_DECIMALS = 3;

/**
 * The four points written back the way a theme spells them: the identity
 * curve is `linear`, so an unedited keyword is never rewritten as numbers.
 */
export function easingValue(
  points: readonly [number, number, number, number],
): string {
  const rounded = points.map((n) => Number(n.toFixed(HANDLE_DECIMALS)));
  if (rounded.every((n, i) => n === LINEAR_POINTS[i])) return "linear";
  return `cubic-bezier(${rounded.join(", ")})`;
}
