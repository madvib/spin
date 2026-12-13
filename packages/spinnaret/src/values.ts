// Value constructors: the only ways to spell a style value. Token access
// itself lives in the theme layer (`tokens`); this module only consumes refs.
import type { TokenRef } from "@spinjs/theme";
export type { TokenRef };

export type Pct = { readonly pct: number };
export const pct = (n: number): Pct => ({ pct: n });

export type Rem = { readonly rem: number };
export const rem = (n: number): Rem => ({ rem: n });

export type Em = { readonly em: number };
export const em = (n: number): Em => ({ em: n });

export type Vw = { readonly vw: number };
export const vw = (n: number): Vw => ({ vw: n });

export type Vh = { readonly vh: number };
export const vh = (n: number): Vh => ({ vh: n });

export type Dvh = { readonly dvh: number };
export const dvh = (n: number): Dvh => ({ dvh: n });

export type Ch = { readonly ch: number };
export const ch = (n: number): Ch => ({ ch: n });

export type MixEndpoint = TokenRef | VarRef | "transparent" | "currentColor";
export type Mix = { readonly mix: readonly [MixEndpoint, MixEndpoint, number] };
export const mix = (a: MixEndpoint, b: MixEndpoint, percent: number): Mix => ({ mix: [a, b, percent] });

export type Blur = { readonly blur: TokenRef | number };
export const blur = (radius: TokenRef | number): Blur => ({ blur: radius });

export type Neg = { readonly neg: TokenRef | number };
export const neg = (value: TokenRef | number): Neg => ({ neg: value });

export type TranslateAxis = TokenRef | number | Calc | Pct | VarRef;
export type Translate = { readonly translate: readonly [TranslateAxis, TranslateAxis] };
export const translate = (x: TranslateAxis, y: TranslateAxis): Translate => ({ translate: [x, y] });

// Side shorthand triple: width + style + color, or "none" as a keyword.
export type BorderStyle = "solid" | "dashed" | "dotted";
export type Side = { readonly side: readonly [TokenRef | number, BorderStyle, TokenRef?] };
export const side = (width: TokenRef | number, style: BorderStyle, color?: TokenRef): Side => ({
  side: color === undefined ? [width, style] : [width, style, color],
});

// Calc arithmetic over tokens, numbers, and nested expressions.
export type CalcOp = "add" | "sub" | "mul" | "div" | "min" | "max";
export type CalcArg = TokenRef | number | Calc | Pct | Rem | Em | Vw | Vh | Dvh | Ch | VarRef;
export type Calc = { readonly calc: readonly [CalcOp, ...CalcArg[]] };
export const add = (...args: CalcArg[]): Calc => ({ calc: ["add", ...args] });
export const sub = (...args: CalcArg[]): Calc => ({ calc: ["sub", ...args] });
export const mul = (...args: CalcArg[]): Calc => ({ calc: ["mul", ...args] });
export const div = (...args: CalcArg[]): Calc => ({ calc: ["div", ...args] });
export const min = (...args: CalcArg[]): Calc => ({ calc: ["min", ...args] });
export const max = (...args: CalcArg[]): Calc => ({ calc: ["max", ...args] });

// Clip-path shapes.
export type ClipPoint = readonly [Pct | number, Pct | number];
export type ClipShape = {
  readonly clip:
    | { readonly kind: "polygon"; readonly points: readonly ClipPoint[] }
    | { readonly kind: "inset"; readonly args: readonly (Pct | number)[] };
};
export const polygon = (points: readonly ClipPoint[]): ClipShape => ({
  clip: { kind: "polygon", points },
});
export const inset = (...args: (Pct | number)[]): ClipShape => ({ clip: { kind: "inset", args } });

// Marked text for content: the one fenced string exception (text, not style).
export type Text = { readonly text: string };
export const text = (s: string): Text => ({ text: s });

// Intrinsic track repetition: as many min-sized tracks as fit.
export type AutoFill = { readonly autoFill: TokenRef | number | Rem | Pct };
export const autoFill = (min: TokenRef | number | Rem | Pct): AutoFill => ({ autoFill: min });
export type AutoFit = { readonly autoFit: TokenRef | number | Rem | Pct };
export const autoFit = (min: TokenRef | number | Rem | Pct): AutoFit => ({ autoFit: min });

// Transform functions; transform takes one or a readonly array.
export type ScaleArg = number | VarRef;
export type ScaleFn = { readonly scaleFn: readonly [ScaleArg] | readonly [ScaleArg, ScaleArg] };
export const scale = (x: ScaleArg, y?: ScaleArg): ScaleFn => ({
  scaleFn: y === undefined ? [x] : [x, y],
});
export type AxisFn = { readonly axisFn: readonly ["x" | "y", TranslateAxis] };
export const translateX = (x: TranslateAxis): AxisFn => ({ axisFn: ["x", x] });
export const translateY = (y: TranslateAxis): AxisFn => ({ axisFn: ["y", y] });

// Keyframe hook: names check against the injected animation manifest.
export type Keyframes = {
  readonly keyframes: {
    readonly name: string;
    readonly duration: TokenRef;
    readonly easing: TokenRef;
    readonly iteration: "infinite" | number;
  };
};
export const animate = (
  name: string,
  duration: TokenRef,
  easing: TokenRef,
  iteration: "infinite" | number = "infinite",
): Keyframes => ({ keyframes: { name, duration, easing, iteration } });

// Custom-property reference: emits var(--name). Checked against the
// rule's own vars at compile; cross-rule cascade stays explicit.
export type VarFallback = Pct | number | "transparent" | TokenRef;
export type VarRef = { readonly varRef: string; readonly fallback?: VarFallback };
/**
 * A runtime-varying value: a custom property the runtime writes. Typed
 *
 * Typed calls compile statically — a variable in a value position is a
 * build error, by design. When the value genuinely moves at runtime
 * (measured geometry, drag position, a machine's live number), read it
 * through a custom property instead: `ui({ width: v("--panel-width",
 * tokens.spacing[4]) })` emits `width: var(--panel-width,
 * var(--spacing-4))`, and the runtime writes `--panel-width` on the
 * element (a style attribute, a controller, a presentation). The fallback
 * is the static default the rule holds before the first write — and the
 * value SSR paints. Setting `--*` properties from code is lint-clean:
 * only theme-owned properties with literal values trip the lint.
 */
export const v = (name: `--${string}`, fallback?: VarFallback): VarRef =>
  fallback === undefined ? { varRef: name } : { varRef: name, fallback };

// Linear gradients: degree angle, stops of color + positions.
export type GradientDirection =
  | "to top"
  | "to right"
  | "to bottom"
  | "to left"
  | "to top left"
  | "to top right"
  | "to bottom left"
  | "to bottom right";
export type GradientStop = readonly [
  VarRef | TokenRef | "transparent",
  ...(Pct | number | VarRef)[],
];
export type Gradient = {
  readonly gradient: {
    readonly angle: number | GradientDirection;
    readonly stops: readonly GradientStop[];
  };
};
export const linearGradient = (
  angle: number | GradientDirection,
  ...stops: GradientStop[]
): Gradient => ({ gradient: { angle, stops } });

// Radial gradients: stops only (a dot grid is a radial stop at 1px over a
// sized background; position and shape stay hinterlands of the stops).
export type RadialGradient = {
  readonly radialGradient: { readonly stops: readonly GradientStop[] };
};
export const radialGradient = (...stops: GradientStop[]): RadialGradient => ({
  radialGradient: { stops },
});

/** A dot-grid backdrop: radial dots on a square tile. The paired
 *  background-size is the point — a single length sizes only the tile
 *  width and stretches the gradient into columns. */
export interface DotGridDecls {
  readonly backgroundImage: RadialGradient;
  readonly backgroundSize: readonly [TokenRef | Rem, TokenRef | Rem];
}
export const dotGrid = (
  color: TokenRef | VarRef,
  size: TokenRef | Rem,
): DotGridDecls => ({
  backgroundImage: radialGradient([color, 1], ["transparent", 2]),
  backgroundSize: [size, size],
});

export type FlexTriple = {
  readonly flexTriple: readonly [number, number, TokenRef | number | "auto"];
};
export const flex = (
  grow: number,
  shrink: number,
  basis: TokenRef | number | "auto",
): FlexTriple => ({ flexTriple: [grow, shrink, basis] });

export type ShadowLayer = {
  readonly shadowLayer: {
    readonly inset: boolean;
    readonly x: TokenRef | number | Calc;
    readonly y: TokenRef | number | Calc;
    readonly blur: TokenRef | number | Calc;
    readonly spread: TokenRef | number | Calc;
    readonly color: TokenRef;
  };
};
const layer = (
  inset: boolean,
  x: TokenRef | number | Calc,
  y: TokenRef | number | Calc,
  blur: TokenRef | number | Calc,
  spread: TokenRef | number | Calc,
  color: TokenRef,
): ShadowLayer => ({ shadowLayer: { inset, x, y, blur, spread, color } });
export const outset = (
  x: TokenRef | number | Calc,
  y: TokenRef | number | Calc,
  blur: TokenRef | number | Calc,
  spread: TokenRef | number | Calc,
  color: TokenRef,
): ShadowLayer => layer(false, x, y, blur, spread, color);
export const insetShadow = (
  x: TokenRef | number | Calc,
  y: TokenRef | number | Calc,
  blur: TokenRef | number | Calc,
  spread: TokenRef | number | Calc,
  color: TokenRef,
): ShadowLayer => layer(true, x, y, blur, spread, color);

export type Geometry = TokenRef | number | Pct | Rem;

export const cx = (...parts: (string | false | null | undefined)[]): string =>
  parts.filter((p): p is string => typeof p === "string" && p.length > 0).join(" ");

/** A brand icon by semantic name. Sizes are icon scale steps. */
export interface IconOptions {
  readonly style?: string;
  readonly size?: string;
}

/**
 * One icon, one class: `ic-<name>-<style>-<size>`. The compiler emits the
 * mask rule for the same inputs; the brand default fills what the call
 * omits, and these fallbacks match the starter map so unbranded calls
 * agree with it.
 */
export function icon(name: string, opts: IconOptions = {}): string {
  return `ic-${name}-${opts.style ?? "outline"}-${opts.size ?? "md"}`;
}

/** Discriminant keys of constructed values; anything else object-shaped is a map. */
export const VALUE_MARKERS: ReadonlySet<string> = new Set([
  "token",
  "pct",
  "rem",
  "em",
  "vw",
  "vh",
  "dvh",
  "ch",
  "mix",
  "blur",
  "neg",
  "translate",
  "axisFn",
  "scaleFn",
  "side",
  "calc",
  "clip",
  "text",
  "keyframes",
  "flexTriple",
  "shadowLayer",
  "gradient",
  "varRef",
  "radialGradient",
  "autoFill",
  "autoFit",
]);

export const isValueObject = (node: object): boolean => {
  const keys = Object.keys(node);
  if (keys.length === 1) return VALUE_MARKERS.has(keys[0] as string);
  return keys.length === 2 && keys.includes("varRef") && keys.includes("fallback");
};
