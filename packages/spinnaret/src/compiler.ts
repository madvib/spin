// Primitive compiler: resolve selections against the schema, emit exact
// classes for proven use, diagnose everything else with a fix attached.
import { cssVarName } from "@spinjs/theme/resolve";
import { type Diagnostic, closest } from "./diagnostics.ts";
import { CSS_PROPS, isCssProp } from "./schema.ts";
import type {
  CssProp,
  FlatDecls,
  Primitive,
  StyleDecls,
  StyleValue,
  TransitionStep,
} from "./schema.ts";
import type {
  AxisFn,
  Calc,
  CalcArg,
  ClipShape,
  FlexTriple,
  Gradient,
  GradientStop,
  RadialGradient,
  Keyframes,
  Mix,
  Pct,
  Rem,
  ScaleFn,
  ShadowLayer,
  Side,
  Text,
  TokenRef,
  Translate,
  VarFallback,
  VarRef,
} from "./values.ts";

/** camelCase prop to CSS name; a leading capital (vendor) takes the dash. */
export const cssPropertyName = (prop: CssProp): string =>
  prop.replace(/([A-Z])/g, "-$1").toLowerCase();

/** Every emittable CSS name, plus the discrete `overlay`. */
const TRANSITIONABLE: ReadonlySet<string> = new Set([
  ...CSS_PROPS.map((p) => cssPropertyName(p as CssProp)),
  "overlay",
]);

const TYPE_MEMBERS: Record<string, CssProp> = {
  family: "fontFamily",
  size: "fontSize",
  weight: "fontWeight",
  tracking: "letterSpacing",
  leading: "lineHeight",
};

export type CompositeTable = Record<string, Record<string, Record<string, string>>>;

/** State key to selector suffix, shared by primitives and utilities. */
export const STATE_PSEUDO: Record<string, string> = {
  hover: ":hover",
  focus: ":focus",
  focusVisible: ":focus-visible",
  focusWithin: ":focus-within",
  active: ":active",
  disabled: ':is(:disabled,[aria-disabled="true"])',
  popoverOpen: ":popover-open",
  checked: ":checked",
  indeterminate: ":indeterminate",
  open: ":open",
  modal: ":modal",
  placeholder: "::placeholder",
  before: "::before",
  after: "::after",
  marker: "::marker",
  selection: "::selection",
  busy: '[aria-busy="true"]',
  motionReduce: "",
  first: ":first-child",
  last: ":last-child",
};

/** Group states prefix an ancestor selector; utilities only, never primitives. */
export const GROUP_STATE_PREFIX: Record<string, string> = {
  groupHover: ".group:hover ",
  groupFocus: ".group:focus-visible ",
};

/** Longhands (level 1-2) sort after shorthands (level 0), so CSS
 * semantics resolve same-specificity conflicts, not file order. */
export const PROP_PRIORITY: Partial<Record<CssProp, number>> = {
  marginInline: 1,
  marginBlock: 1,
  marginBlockStart: 1,
  marginBlockEnd: 1,
  marginInlineStart: 1,
  marginInlineEnd: 1,
  marginTop: 1,
  marginRight: 1,
  marginBottom: 1,
  marginLeft: 1,
  paddingInline: 1,
  paddingBlock: 1,
  paddingTop: 1,
  paddingRight: 1,
  paddingBottom: 1,
  paddingLeft: 1,
  paddingBlockStart: 1,
  paddingBlockEnd: 1,
  paddingInlineStart: 1,
  paddingInlineEnd: 1,
  borderColor: 1,
  borderWidth: 1,
  borderStyle: 1,
  borderTop: 1,
  borderBottom: 1,
  borderInlineStart: 1,
  borderInlineEnd: 1,
  borderBlockStart: 1,
  borderBlockEnd: 1,
  borderBlockStartColor: 2,
  borderInlineStartWidth: 2,
  borderInlineWidth: 2,
  borderTopWidth: 2,
  borderTopStyle: 2,
  borderBottomWidth: 2,
  borderBottomStyle: 2,
  borderLeftWidth: 2,
  borderLeftStyle: 2,
  borderRightWidth: 2,
  borderRightStyle: 2,
  borderInlineEndWidth: 2,
  scrollMarginTop: 1,
  insetInline: 1,
  insetBlock: 1,
  top: 1,
  left: 1,
  bottom: 1,
  right: 1,
  insetBlockStart: 1,
  insetBlockEnd: 1,
  insetInlineStart: 1,
  insetInlineEnd: 1,
  overflowX: 1,
  overflowY: 1,
  rowGap: 1,
  columnGap: 1,
  borderStartStartRadius: 1,
  borderStartEndRadius: 1,
  borderEndStartRadius: 1,
  borderEndEndRadius: 1,
  outlineWidth: 1,
  outlineStyle: 1,
  outlineColor: 1,
  outlineOffset: 1,
  borderInlineStartColor: 1,
  borderInlineEndColor: 1,
  textDecorationLine: 1,
  textDecorationColor: 1,
  textDecorationThickness: 1,
  textUnderlineOffset: 1,
  transitionProperty: 1,
  transitionDuration: 1,
  transitionTimingFunction: 1,
  transitionDelay: 1,
  transitionBehavior: 1,
  animationName: 1,
  animationDuration: 1,
  animationTimingFunction: 1,
  animationDelay: 1,
  animationIterationCount: 1,
  animationDirection: 1,
  animationFillMode: 1,
  animationPlayState: 1,
  flexGrow: 1,
};

/** Hover rules only match hover-capable pointers (touch never sticks). */
export const HOVER_MEDIA = "@media(hover:hover)";

export const REDUCED_MOTION_MEDIA = "@media(prefers-reduced-motion:reduce)";

const stateMedia = (state: string): string | undefined =>
  state === "hover" ? HOVER_MEDIA : state === "motionReduce" ? REDUCED_MOTION_MEDIA : undefined;

/**
 * Breakpoint precedence: narrower min-widths first, so the wider match
 * wins by source order. Same-unit widths sort numerically; mixed or
 * unparseable units keep the theme's declared order.
 */
export function breakpointOrder(breakpoints: Record<string, string>): readonly string[] {
  const entries = Object.entries(breakpoints ?? {});
  const parsed = entries.map(([name, value]) => {
    if (typeof value !== "string") return null;
    const match = /^(\d+(?:\.\d+)?|\.\d+)([a-z%]*)$/i.exec(value.trim());
    return match === null
      ? null
      : { name, amount: Number(match[1]), unit: match[2]!.toLowerCase() };
  });
  if (parsed.some((entry) => entry === null)) return entries.map(([name]) => name);
  const units = new Set(parsed.map((entry) => entry!.unit));
  if (units.size > 1) return entries.map(([name]) => name);
  return parsed
    .map((entry, index) => ({ ...entry!, index }))
    .sort((a, b) => a.amount - b.amount || a.index - b.index)
    .map((entry) => entry.name);
}
export interface CompileOptions {
  readonly composites?: CompositeTable;
  /** Keyframe manifest check, injected by the plugin (primitives never reads the preset). Absent: names pass unchecked. */
  readonly animationExists?: (name: string) => boolean;
  /** Called for every keyframe name that survives to emission, for usage-proofed `@keyframes` output. */
  readonly onKeyframe?: (name: string) => void;
  /** Called when an emitted declaration uses transition or animation motion. */
  readonly onMotion?: () => void;
  /** Utilities only: populate the declaration trace. Primitives always trace. */
  readonly trace?: boolean;
}

const KEYWORDS: Partial<Record<CssProp, readonly string[]>> = {
  display: [
    "inline-flex",
    "flex",
    "block",
    "inline",
    "inline-block",
    "inline-grid",
    "none",
    "grid",
    "contents",
  ],
  alignItems: ["center", "start", "end", "stretch", "baseline", "flex-start", "flex-end"],
  justifyContent: [
    "center",
    "start",
    "end",
    "between",
    "around",
    "evenly",
    "flex-start",
    "flex-end",
  ],
  flexBasis: ["auto", "content", "min-content", "max-content", "fit-content"],
  flexDirection: ["row", "column"],
  flex: ["none", "auto", "initial"],
  flexWrap: ["wrap", "nowrap"],
  textAlign: ["left", "center", "right", "start", "end"],
  whiteSpace: ["nowrap", "normal", "pre", "pre-wrap", "pre-line"],
  position: ["absolute", "relative", "static", "sticky", "fixed"],
  containerType: ["normal", "inline-size", "size"],
  scrollbarGutter: ["auto", "stable", "stable both-edges"],
  mixBlendMode: [
    "normal",
    "multiply",
    "screen",
    "overlay",
    "darken",
    "lighten",
    "color-dodge",
    "color-burn",
    "hard-light",
    "soft-light",
    "difference",
    "exclusion",
    "hue",
    "saturation",
    "color",
    "luminosity",
  ],
  contentVisibility: ["visible", "hidden", "auto"],
  textBoxTrim: ["trim-both", "trim-start", "trim-end", "none"],
  fontStretch: [
    "ultra-condensed",
    "extra-condensed",
    "condensed",
    "semi-condensed",
    "normal",
    "semi-expanded",
    "expanded",
    "extra-expanded",
    "ultra-expanded",
  ],
  overflow: ["auto", "hidden", "visible", "scroll"],
  overflowX: ["auto", "hidden", "visible", "scroll"],
  pointerEvents: ["none", "auto"],
  fontVariantNumeric: ["tabular-nums", "normal"],
  borderStyle: ["solid", "dashed", "dotted", "none"],
  cursor: [
    "auto",
    "default",
    "none",
    "context-menu",
    "help",
    "pointer",
    "progress",
    "wait",
    "cell",
    "crosshair",
    "text",
    "vertical-text",
    "alias",
    "copy",
    "move",
    "no-drop",
    "not-allowed",
    "grab",
    "grabbing",
    "all-scroll",
    "col-resize",
    "row-resize",
    "n-resize",
    "e-resize",
    "s-resize",
    "w-resize",
    "ne-resize",
    "nw-resize",
    "se-resize",
    "sw-resize",
    "ew-resize",
    "ns-resize",
    "nesw-resize",
    "nwse-resize",
    "zoom-in",
    "zoom-out",
  ],
  userSelect: ["none", "text", "auto"],
  touchAction: ["manipulation", "auto", "none"],
  textDecoration: ["none", "underline", "line-through", "underline dotted"],
  verticalAlign: ["middle", "top", "bottom", "baseline"],
  textTransform: ["none", "uppercase", "lowercase", "capitalize"],
  fontWeight: ["normal", "bold"],
  transitionProperty: ["none", "all", "default", "colors", "opacity", "transform", "shadow"],
  WebkitTapHighlightColor: ["transparent"],
  outlineStyle: ["solid", "none"],
  letterSpacing: ["normal"],
  boxShadow: ["none"],
  backdropFilter: ["none"],
  WebkitBackdropFilter: ["none"],
  transform: ["none"],
  perspective: ["none"],
  willChange: [
    "transform",
    "opacity",
    "filter",
    "translate",
    "scale",
    "rotate",
    "background-color",
    "color",
    "width",
    "height",
    "top",
    "left",
    "contents",
    "scroll-position",
    "auto",
  ],
  translate: ["none"],
  tableLayout: ["fixed", "auto"],
  visibility: ["visible", "hidden", "collapse", "invisible"],
  listStyleType: ["none", "disc", "decimal"],
  overflowY: ["auto", "hidden", "visible", "scroll"],
  boxSizing: ["content-box", "border-box"],
  borderCollapse: ["collapse", "separate"],
  maxHeight: ["none"],
  interpolateSize: ["numeric-only", "allow-keywords"],
  alignSelf: ["center", "start", "end", "stretch", "baseline"],
  justifyItems: ["center", "start", "end", "stretch"],
  appearance: ["none", "auto", "textfield"],
  MozAppearance: ["none", "auto", "textfield"],
  WebkitAppearance: ["none", "auto"],
  textDecorationLine: ["none", "underline", "line-through"],
  transitionBehavior: ["normal", "allow-discrete"],
  transformOrigin: [
    "center",
    "left",
    "right",
    "top",
    "bottom",
    "top left",
    "top right",
    "bottom left",
    "bottom right",
  ],
  overflowWrap: ["normal", "break-word", "anywhere"],
  wordBreak: ["normal", "break-all", "keep-all"],
  isolation: ["auto", "isolate"],
  resize: ["none", "horizontal", "vertical", "both"],
  backgroundImage: ["none"],
  border: ["none"],
  borderTop: ["none"],
  borderBottom: ["none"],
  borderInlineStart: ["none"],
  borderInlineEnd: ["none"],
  borderBlockStart: ["none"],
  borderBlockEnd: ["none"],
  clipPath: ["none"],
  rotate: ["none"],
  outline: ["none"],
  backgroundRepeat: ["repeat", "no-repeat", "repeat-x", "repeat-y", "space", "round"],
  backgroundSize: ["auto", "cover", "contain"],
  backgroundClip: ["border-box", "padding-box", "content-box", "text"],
  animationDirection: ["normal", "reverse", "alternate", "alternate-reverse"],
  animationFillMode: ["none", "forwards", "backwards", "both"],
  animationPlayState: ["running", "paused"],
  animationTimingFunction: [
    "linear",
    "ease",
    "ease-in",
    "ease-out",
    "ease-in-out",
    "step-start",
    "step-end",
  ],
  animationIterationCount: ["infinite"],
  positionAnchor: ["auto"],
  positionArea: [
    "top",
    "bottom",
    "left",
    "right",
    "center",
    "top span-all",
    "top span-left",
    "top span-right",
    "top span-top",
    "top span-bottom",
    "bottom span-all",
    "bottom span-left",
    "bottom span-right",
    "bottom span-top",
    "bottom span-bottom",
    "left span-all",
    "left span-left",
    "left span-right",
    "left span-top",
    "left span-bottom",
    "right span-all",
    "right span-left",
    "right span-right",
    "right span-top",
    "right span-bottom",
    "center span-all",
    "center span-left",
    "center span-right",
    "center span-top",
    "center span-bottom",
  ],
  textOverflow: ["clip", "ellipsis"],
  order: ["first", "last"],
  placeItems: ["center", "start", "end", "stretch", "baseline"],
  writingMode: ["horizontal-tb", "vertical-rl", "vertical-lr", "sideways-rl", "sideways-lr"],
  scrollbarWidth: ["auto", "thin", "none"],
  fontStyle: ["normal", "italic"],
  alignContent: ["start", "center", "end", "between", "around", "evenly", "stretch"],
  gridAutoFlow: ["row", "column", "dense", "row-dense", "column-dense"],
  objectFit: ["cover", "contain", "fill", "none", "scale-down"],
  imageRendering: ["auto", "crisp-edges", "pixelated", "smooth"],
  scrollSnapType: ["none", "x", "y", "both", "x mandatory", "y mandatory", "both mandatory"],
  scrollSnapAlign: ["start", "end", "center", "none"],
  scrollBehavior: ["auto", "instant", "smooth"],
  overscrollBehavior: ["auto", "contain", "none"],
  fill: ["none"],
  stroke: ["none"],
  justifySelf: ["center", "start", "end", "stretch"],
  borderTopStyle: ["solid", "dashed", "dotted", "none"],
  borderBottomStyle: ["solid", "dashed", "dotted", "none"],
  borderLeftStyle: ["solid", "dashed", "dotted", "none"],
  borderRightStyle: ["solid", "dashed", "dotted", "none"],
  marginTop: ["auto"],
  marginRight: ["auto"],
  marginBottom: ["auto"],
  marginLeft: ["auto"],
  marginBlock: ["auto"],
  bottom: ["auto"],
  right: ["auto"],
  insetBlockStart: ["auto"],
  insetBlockEnd: ["auto"],
  insetInlineStart: ["auto"],
  insetInlineEnd: ["auto"],
};

export const TOKEN_PROPS: readonly CssProp[] = [
  "gap",
  "rowGap",
  "columnGap",
  "borderRadius",
  "color",
  "backgroundColor",
  "paddingInline",
  "paddingBlock",
  "padding",
  "width",
  "height",
  "perspective",
  "maxWidth",
  "minWidth",
  "minHeight",
  "marginInline",
  "marginBlockStart",
  "marginBlockEnd",
  "marginInlineStart",
  "marginInlineEnd",
  "inset",
  "insetInline",
  "insetBlock",
  "top",
  "left",
  "borderColor",
  "accentColor",
  "borderTopColor",
  "borderBottomColor",
  "borderLeftColor",
  "borderRightColor",
  "borderWidth",
  "outlineWidth",
  "outlineOffset",
  "margin",
  "marginBlock",
  "bottom",
  "right",
  "borderSpacing",
  "maxHeight",
  "blockSize",
  "inlineSize",
  "minInlineSize",
  "textDecorationColor",
  "textDecorationThickness",
  "textUnderlineOffset",
  "paddingTop",
  "paddingRight",
  "paddingBottom",
  "paddingLeft",
  "paddingBlockStart",
  "paddingBlockEnd",
  "paddingInlineStart",
  "paddingInlineEnd",
  "marginTop",
  "marginRight",
  "marginBottom",
  "marginLeft",
  "borderBlockStartColor",
  "borderInlineStartWidth",
  "borderStartStartRadius",
  "borderStartEndRadius",
  "borderEndStartRadius",
  "borderEndEndRadius",
  "insetBlockStart",
  "insetBlockEnd",
  "insetInlineStart",
  "insetInlineEnd",
  "scrollMargin",
  "scrollMarginTop",
  "borderTopWidth",
  "borderBottomWidth",
  "borderLeftWidth",
  "borderRightWidth",
  "borderInlineEndWidth",
  "borderInlineWidth",
];

export const NUMERIC_PROPS: readonly CssProp[] = [
  "lineHeight",
  "flex",
  "aspectRatio",
  "fontWeight",
  "gridColumn",
  "gridRow",
  "zIndex",
  "opacity",
  "flexGrow",
  "order",
  "flexShrink",
];

const isTokenRef = (value: StyleValue): value is TokenRef =>
  typeof value === "object" && value !== null && "token" in value;
const isMix = (value: StyleValue): value is Mix =>
  typeof value === "object" && value !== null && "mix" in value;
const isTranslate = (value: StyleValue): value is Translate =>
  typeof value === "object" && value !== null && "translate" in value;
const isSide = (value: StyleValue): value is Side =>
  typeof value === "object" && value !== null && "side" in value;
const isCalc = (value: StyleValue): value is Calc =>
  typeof value === "object" && value !== null && "calc" in value;
const isClip = (value: StyleValue): value is ClipShape =>
  typeof value === "object" && value !== null && "clip" in value;
const isText = (value: StyleValue): value is Text =>
  typeof value === "object" && value !== null && "text" in value;
const isScaleFn = (value: StyleValue): value is ScaleFn =>
  typeof value === "object" && value !== null && "scaleFn" in value;
const isAxisFn = (value: StyleValue): value is AxisFn =>
  typeof value === "object" && value !== null && "axisFn" in value;
const isKeyframes = (value: StyleValue): value is Keyframes =>
  typeof value === "object" && value !== null && "keyframes" in value;
const isTransition = (value: StyleValue): value is TransitionStep =>
  typeof value === "object" && value !== null && "property" in value && "duration" in value;
const isFlexTriple = (value: StyleValue): value is FlexTriple =>
  typeof value === "object" && value !== null && "flexTriple" in value;
const isShadowLayer = (value: StyleValue): value is ShadowLayer =>
  typeof value === "object" && value !== null && "shadowLayer" in value;
const isVarRef = (value: StyleValue): value is VarRef =>
  typeof value === "object" && value !== null && "varRef" in value;
const isGradient = (value: StyleValue): value is Gradient =>
  typeof value === "object" && value !== null && "gradient" in value;
const isRadialGradient = (value: StyleValue): value is RadialGradient =>
  typeof value === "object" && value !== null && "radialGradient" in value;
const isGeometryNumber = (value: StyleValue): value is number => typeof value === "number";
/** A px length: 0 is unitless, anything else takes px. */
const pxCss = (value: number): string => (value === 0 ? "0" : `${value}px`);

const LENGTH_UNITS: readonly (readonly [string, string])[] = [
  ["pct", "%"],
  ["rem", "rem"],
  ["em", "em"],
  ["vw", "vw"],
  ["vh", "vh"],
  ["dvh", "dvh"],
  ["ch", "ch"],
];

/** A length-unit object (`pct`/`rem`/…), spelled with its suffix. */
function lengthUnitCss(value: object): string | null {
  for (const [key, suffix] of LENGTH_UNITS) {
    if (key in value) return `${(value as Record<string, unknown>)[key]}${suffix}`;
  }
  return null;
}

const NAMED_GEOMETRY: Record<string, string> = {
  full: "100%",
  fit: "fit-content",
  none: "none",
  auto: "auto",
  "max-content": "max-content",
};

const GEOMETRY_PROPS: readonly CssProp[] = [
  "inlineSize",
  "blockSize",
  "margin",
  "width",
  "height",
  "maxWidth",
  "minWidth",
  "marginInline",
  "marginBlockStart",
  "marginBlockEnd",
  "marginInlineStart",
  "marginInlineEnd",
  "inset",
  "insetInline",
  "insetBlock",
  "top",
  "left",
  "flex",
];

const TRANSPARENT_PROPS: readonly CssProp[] = [
  "color",
  "backgroundColor",
  "borderColor",
  "borderBlockStartColor",
  "borderInlineStartColor",
  "borderInlineEndColor",
  "outlineColor",
  "textDecorationColor",
  "WebkitTapHighlightColor",
];

/** The color fallbacks, shared by the predicate and the emitter. */
const TRANSPARENT_KEYWORDS: readonly string[] = ["transparent", "inherit", "currentColor"];

/**
 * Every keyword one prop spells: its closed set, or the color/geometry
 * fallbacks for props without one. A listed set shadows the fallbacks.
 */
export const keywordsFor = (prop: CssProp): readonly string[] => {
  const keywords = KEYWORDS[prop];
  if (keywords !== undefined) return keywords;
  const out: string[] = [];
  if ((TRANSPARENT_PROPS as readonly string[]).includes(prop)) out.push(...TRANSPARENT_KEYWORDS);
  if ((GEOMETRY_PROPS as readonly string[]).includes(prop))
    out.push(...Object.keys(NAMED_GEOMETRY));
  return out;
};

export const acceptsKeyword = (prop: CssProp, value: string): boolean =>
  keywordsFor(prop).includes(value);

/** Selectors stay strings; balance is the checkable half. */
const FILTER_FUNCTIONS: ReadonlySet<string> = new Set([
  "blur",
  "brightness",
  "contrast",
  "drop-shadow",
  "grayscale",
  "hue-rotate",
  "invert",
  "opacity",
  "saturate",
  "sepia",
]);

/** A filter value: `none`, or a space-separated list of known filter functions with balanced args. */
function filterFunctionList(value: string): boolean {
  if (value === "none") return true;
  const tokens: string[] = [];
  let depth = 0;
  let cur = "";
  for (const ch of value) {
    if (ch === "(") depth += 1;
    else if (ch === ")") depth -= 1;
    if (depth < 0) return false;
    if (/\s/.test(ch) && depth === 0) {
      if (cur !== "") tokens.push(cur);
      cur = "";
      continue;
    }
    cur += ch;
  }
  if (depth !== 0) return false;
  if (cur !== "") tokens.push(cur);
  return (
    tokens.length > 0 &&
    tokens.every((token) => {
      const m = token.match(/^([a-z-]+)\((.*)\)$/s);
      return m !== null && FILTER_FUNCTIONS.has(m[1]!) && balancedSelector(token);
    })
  );
}

/** 1..max whitespace-separated words, each in the allowed set. */
function wordList(value: string, allowed: ReadonlySet<string>, max: number): boolean {
  const parts = value.trim().split(/\s+/);
  return parts.length >= 1 && parts.length <= max && parts.every((p) => allowed.has(p));
}

const POSITION_WORDS: ReadonlySet<string> = new Set(["left", "right", "top", "bottom", "center"]);
const MASK_REPEAT_WORDS: ReadonlySet<string> = new Set([
  "repeat",
  "no-repeat",
  "repeat-x",
  "repeat-y",
  "space",
  "round",
]);
const CONTAIN_WORDS: ReadonlySet<string> = new Set([
  "none",
  "size",
  "layout",
  "style",
  "paint",
  "strict",
  "content",
  "inline-size",
]);
const PLACE_CONTENT_WORDS: ReadonlySet<string> = new Set([
  "normal",
  "center",
  "start",
  "end",
  "stretch",
  "between",
  "around",
  "evenly",
]);
const POSITION_LENGTH = /^-?[\d.]+(px|rem|em|%|ch|vw|vh|svw|dvw)$/;

function positionValue(value: string): boolean {
  const parts = value.trim().split(/\s+/);
  return (
    parts.length >= 1 &&
    parts.length <= 4 &&
    parts.every((p) => POSITION_WORDS.has(p) || POSITION_LENGTH.test(p))
  );
}

export function balancedSelector(selector: string): boolean {
  const pairs: Record<string, string> = { ")": "(", "]": "[", "}": "{" };
  const stack: string[] = [];
  for (const ch of selector) {
    if (ch === "(" || ch === "[" || ch === "{") stack.push(ch);
    else if (ch === ")" || ch === "]" || ch === "}") {
      if (stack.pop() !== pairs[ch]) return false;
    }
  }
  return stack.length === 0;
}

/** Split a selector list on top-level commas (parens-aware). */
function splitSelectorBranches(selector: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let current = "";
  for (const ch of selector) {
    if (ch === "(") depth++;
    if (ch === ")") depth--;
    if (ch === "," && depth === 0) {
      parts.push(current.trim());
      current = "";
    } else current += ch;
  }
  if (current.trim() !== "") parts.push(current.trim());
  return parts;
}

/** Lower one value to CSS or push the diagnostic that teaches the fix. */
export function emitValue(
  name: string,
  prop: CssProp,
  value: StyleValue,
  tokenExists: (path: string) => boolean,
  diagnostics: Diagnostic[],
  options: CompileOptions = {},
  localVars: ReadonlySet<string> = new Set(),
): string | null {
  if (isTokenRef(value)) return tokenCss(name, prop, value.token, tokenExists, diagnostics);
  if (isMix(value)) return mixCss(name, prop, value, tokenExists, diagnostics, localVars);
  if (isTranslate(value))
    return translateCss(name, prop, value, tokenExists, diagnostics, localVars);
  if (isSide(value)) return sideCss(name, prop, value, tokenExists, diagnostics);
  if (isCalc(value)) return calcCss(name, prop, value, tokenExists, diagnostics, localVars);
  if (isClip(value)) return clipCss(name, prop, value, diagnostics);
  if (isText(value)) {
    if (prop !== "content") {
      diagnostics.push({
        code: "raw-value",
        severity: "error",
        message: `${name}: text() only spells content.`,
        fix: `Marked text is fenced to the content property; style values stay tokens and keywords.`,
      });
      return null;
    }
    if (typeof value.text !== "string") {
      diagnostics.push({
        code: "raw-value",
        severity: "error",
        message: `${name}: text() takes a string.`,
        fix: `Wrap the text: text("...").`,
      });
      return null;
    }
    return `"${value.text.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
  }
  if (prop === "content" && typeof value === "string") {
    diagnostics.push({
      code: "raw-value",
      severity: "error",
      message: `${name}: content takes text(), not a raw string.`,
      fix: `Wrap it: text("→"). Raw strings cannot be quoted safely.`,
    });
    return null;
  }
  if (isScaleFn(value) || isAxisFn(value))
    return fnCss(
      name,
      prop,
      value,
      tokenExists,
      diagnostics,
      (prop === "translate" && isAxisFn(value)) || (prop === "scale" && isScaleFn(value)),
    );
  if (isKeyframes(value))
    return keyframesCss(
      name,
      prop,
      value,
      tokenExists,
      diagnostics,
      options.animationExists,
      options.onKeyframe,
    );
  if (prop === "flex" && isFlexTriple(value)) {
    if (!Array.isArray(value.flexTriple)) {
      diagnostics.push({
        code: "raw-value",
        severity: "error",
        message: `${name}: flex() takes [grow, shrink, basis].`,
        fix: `Use flex(1, 0, "auto") or a grow/shrink pair with a token basis.`,
      });
      return null;
    }
    const [grow, shrink, basis] = value.flexTriple;
    const b =
      typeof basis === "number"
        ? String(basis)
        : basis === "auto"
          ? "auto"
          : tokenCss(name, prop, (basis as TokenRef | undefined)?.token, tokenExists, diagnostics);
    if (b === null) return null;
    return `${grow} ${shrink} ${b}`;
  }
  if (prop === "flex" && Number.isInteger(value)) return `${value} 1 0%`;
  if (
    prop === "boxShadow" &&
    (isShadowLayer(value) ||
      (Array.isArray(value) && value.every((v) => isShadowLayer(v) || isTokenRef(v))))
  ) {
    const layers = (Array.isArray(value) ? value : [value]) as readonly (ShadowLayer | TokenRef)[];
    const parts: string[] = [];
    for (const layer of layers) {
      if (isTokenRef(layer)) {
        const c = tokenCss(name, prop, layer.token, tokenExists, diagnostics);
        if (c === null) return null;
        parts.push(c);
        continue;
      }
      const layerShape = layer.shadowLayer;
      if (typeof layerShape !== "object" || layerShape === null) {
        diagnostics.push({
          code: "raw-value",
          severity: "error",
          message: `${name}: shadow layers take { inset, x, y, blur, spread, color }.`,
          fix: `Use outset(...) or insetShadow(...) shapes.`,
        });
        return null;
      }
      const { inset, x, y, blur, spread, color } = layerShape;
      const len = (v: TokenRef | number | Calc): string | null =>
        typeof v === "number"
          ? pxCss(v)
          : emitValue(name, prop, v, tokenExists, diagnostics, options, localVars);
      const parts4 = [len(x), len(y), len(blur), len(spread)];
      if (parts4.some((p) => p === null)) return null;
      const c = tokenCss(
        name,
        prop,
        (color as TokenRef | undefined)?.token,
        tokenExists,
        diagnostics,
      );
      if (c === null) return null;
      parts.push(`${inset ? "inset " : ""}${(parts4 as string[]).join(" ")} ${c}`);
    }
    return parts.join(",");
  }
  if (prop === "transition" && (isTransition(value) || Array.isArray(value))) {
    const steps = (Array.isArray(value) ? value : [value]) as TransitionStep[];
    const parts: string[] = [];
    for (const step of steps) {
      if (typeof step !== "object" || step === null || !("property" in step)) {
        diagnostics.push({
          code: "raw-value",
          severity: "error",
          message: `${name}: transition takes { property, duration, easing } steps.`,
          fix: `Use { property: "opacity", duration: tokens.motion.duration.fast, easing: tokens.motion.easing.standard }.`,
        });
        return null;
      }
      const cssProp = isCssProp(step.property)
        ? cssPropertyName(step.property)
        : step.property === "overlay" || step.property === "content-visibility"
          ? step.property
          : undefined;
      if (cssProp === undefined) {
        diagnostics.push({
          code: "bad-keyword",
          severity: "error",
          message: `${name}: "${String(step.property)}" is not transitionable.`,
          fix: `Use a camelCase property, "overlay", "display", or "content-visibility".`,
        });
        return null;
      }
      const dur = tokenCss(name, prop, step.duration?.token, tokenExists, diagnostics);
      if (dur === null) return null;
      const ease =
        typeof step.easing === "string"
          ? step.easing
          : tokenCss(name, prop, step.easing?.token, tokenExists, diagnostics);
      if (ease === null) return null;
      parts.push(`${cssProp} ${dur} ${ease}`);
    }
    return parts.join(",");
  }
  if (isVarRef(value)) return varRefCss(name, prop, value, tokenExists, localVars, diagnostics);
  if (isGradient(value)) {
    if (prop !== "backgroundImage") {
      diagnostics.push({
        code: "raw-value",
        severity: "error",
        message: `${name}: linearGradient() only spells background-image.`,
        fix: `Gradients live on background-image; other props take tokens and keywords.`,
      });
      return null;
    }
    return gradientCss(name, prop, value, tokenExists, diagnostics, localVars);
  }
  if (isRadialGradient(value)) {
    if (prop !== "backgroundImage") {
      diagnostics.push({
        code: "raw-value",
        severity: "error",
        message: `${name}: radialGradient() only spells background-image.`,
        fix: `Gradients live on background-image; other props take tokens and keywords.`,
      });
      return null;
    }
    return radialGradientCss(name, prop, value, tokenExists, diagnostics, localVars);
  }
  if (typeof value === "object" && value !== null && "blur" in value) {
    return blurCss(name, prop, value as { blur: unknown }, tokenExists, diagnostics);
  }
  if (
    (prop === "backdropFilter" || prop === "WebkitBackdropFilter") &&
    typeof value === "string" &&
    value !== "none"
  ) {
    const blur = value.match(/^blur\((-?[\d.]+)(px|%)?\)$/);
    if (blur !== null) return `blur(${blur[1]}${blur[2] ?? "px"})`;
  }
  if (
    (prop === "filter" || prop === "backdropFilter" || prop === "WebkitBackdropFilter") &&
    typeof value === "string"
  ) {
    if (filterFunctionList(value)) return value;
    diagnostics.push({
      code: "bad-keyword",
      severity: "error",
      message: `${name}: "${value}" is not a valid "${prop}".`,
      fix: `Use "none" or filter functions: blur(8px), grayscale(1), brightness(1.2) — or blur().`,
    });
    return null;
  }
  if (prop === "animationName" && typeof value === "string") {
    if (value === "none") return "none";
    if (options.animationExists !== undefined && !options.animationExists(value)) {
      diagnostics.push({
        code: "unknown-value",
        severity: "error",
        message: `${name}: unknown keyframes "${value}".`,
        fix: `Check the name against the animation manifest.`,
      });
      return null;
    }
    options.onKeyframe?.(value);
    return value;
  }
  if ((prop === "animationDuration" || prop === "animationDelay") && typeof value === "string") {
    if (/^-?[\d.]+m?s$/.test(value)) return value;
    diagnostics.push({
      code: "bad-keyword",
      severity: "error",
      message: `${name}: "${value}" is not a valid "${prop}".`,
      fix: `Use a time ("1s", "200ms") or a duration token.`,
    });
    return null;
  }
  if (prop === "animationTimingFunction" && typeof value === "string") {
    const fn = value.match(/^(cubic-bezier|steps|linear)\((.*)\)$/);
    if (fn !== null && balancedSelector(fn[2]!)) return value;
  }
  if (prop === "animationIterationCount" && isGeometryNumber(value)) return String(value);
  if (
    (prop === "anchorName" || prop === "positionAnchor") &&
    typeof value === "string" &&
    /^--[A-Za-z][\w-]*$/.test(value)
  ) {
    return value;
  }
  if (
    prop === "containerName" &&
    typeof value === "string" &&
    (value === "none" || /^-?[A-Za-z_][\w-]*(\s+-?[A-Za-z_][\w-]*)*$/.test(value))
  ) {
    return value;
  }
  if (
    (prop === "backgroundPosition" || prop === "objectPosition" || prop === "maskPosition") &&
    typeof value === "string"
  ) {
    if (positionValue(value)) return value;
    diagnostics.push({
      code: "bad-keyword",
      severity: "error",
      message: `${name}: "${value}" is not a valid "${prop}".`,
      fix: `Use position words and lengths: "center", "top", "50% 50%", "left 10px top".`,
    });
    return null;
  }
  if (prop === "maskImage" && typeof value === "string") {
    if (
      value === "none" ||
      ((/^url\(.+\)$/.test(value) || /^(linear|radial|conic)-gradient\(.+\)$/s.test(value)) &&
        balancedSelector(value))
    ) {
      return value;
    }
    diagnostics.push({
      code: "bad-keyword",
      severity: "error",
      message: `${name}: "${value}" is not a valid "${prop}".`,
      fix: `Use "none", url("…"), or a gradient function.`,
    });
    return null;
  }
  if (prop === "maskSize" && typeof value === "string") {
    const parts = value.trim().split(/\s+/);
    if (
      parts.length >= 1 &&
      parts.length <= 2 &&
      parts.every(
        (p) => p === "auto" || p === "cover" || p === "contain" || POSITION_LENGTH.test(p),
      )
    ) {
      return value;
    }
    diagnostics.push({
      code: "bad-keyword",
      severity: "error",
      message: `${name}: "${value}" is not a valid "${prop}".`,
      fix: `Use "cover", "contain", "auto", or one or two lengths.`,
    });
    return null;
  }
  if (prop === "maskRepeat" && typeof value === "string") {
    if (wordList(value, MASK_REPEAT_WORDS, 2)) return value;
    diagnostics.push({
      code: "bad-keyword",
      severity: "error",
      message: `${name}: "${value}" is not a valid "${prop}".`,
      fix: `Use repeat, no-repeat, repeat-x, repeat-y, space, or round (one or two words).`,
    });
    return null;
  }
  if (prop === "contain" && typeof value === "string") {
    if (wordList(value, CONTAIN_WORDS, 3)) return value;
    diagnostics.push({
      code: "bad-keyword",
      severity: "error",
      message: `${name}: "${value}" is not a valid "${prop}".`,
      fix: `Use none, size, layout, style, paint, strict, content, or inline-size (space-combined).`,
    });
    return null;
  }
  if (prop === "placeContent" && typeof value === "string") {
    if (wordList(value, PLACE_CONTENT_WORDS, 2)) {
      return value
        .trim()
        .split(/\s+/)
        .map((w) =>
          w === "between"
            ? "space-between"
            : w === "around"
              ? "space-around"
              : w === "evenly"
                ? "space-evenly"
                : w,
        )
        .join(" ");
    }
    diagnostics.push({
      code: "bad-keyword",
      severity: "error",
      message: `${name}: "${value}" is not a valid "${prop}".`,
      fix: `Use normal, center, start, end, stretch, between, around, or evenly (one or two words).`,
    });
    return null;
  }
  if (prop === "fontStretch" && typeof value === "string" && /^-?[\d.]+%$/.test(value)) {
    return value;
  }
  const keywords = KEYWORDS[prop];
  if (keywords !== undefined && typeof value === "string") {
    if (keywords.includes(value)) return keywordCss(prop, value);
    const alt = closest(keywords, value);
    diagnostics.push({
      code: "bad-keyword",
      severity: "error",
      message: `${name}: "${value}" is not a valid "${prop}".`,
      fix: alt
        ? `Did you mean "${alt}"? Valid: ${keywords.join(", ")}.`
        : `Valid: ${keywords.join(", ")}.`,
    });
    return null;
  }
  if ((NUMERIC_PROPS as readonly string[]).includes(prop) && isGeometryNumber(value)) {
    return String(value);
  }
  if (
    (TRANSPARENT_PROPS as readonly string[]).includes(prop) &&
    typeof value === "string" &&
    TRANSPARENT_KEYWORDS.includes(value)
  ) {
    return value;
  }
  if (prop === "rotate" && isGeometryNumber(value)) return `${value}deg`;
  if (prop === "backgroundSize" && Array.isArray(value)) {
    const parts: string[] = [];
    for (const part of value as readonly StyleValue[]) {
      if (typeof part === "number") parts.push(pxCss(part));
      else if (typeof part === "object" && part !== null && "pct" in part)
        parts.push(`${(part as { pct: number }).pct}%`);
      else {
        const out = emitValue(name, prop, part, tokenExists, diagnostics, options, localVars);
        if (out === null) return null;
        parts.push(out);
      }
    }
    return parts.join(" ");
  }
  if (prop === "scale") {
    if (isGeometryNumber(value)) return String(value);
    if (Array.isArray(value)) {
      if (!value.every((n) => typeof n === "number")) {
        diagnostics.push({
          code: "raw-value",
          severity: "error",
          message: `${name}: scale pairs take unitless numbers.`,
          fix: `Use scale: 1 or scale: [1, 0.5].`,
        });
        return null;
      }
      return (value as number[]).join(" ");
    }
  }
  if (prop === "transform" && Array.isArray(value)) {
    const parts: string[] = [];
    for (const fn of value as (Translate | ScaleFn | AxisFn)[]) {
      if (
        typeof fn !== "object" ||
        fn === null ||
        !("translate" in fn || "scaleFn" in fn || "axisFn" in fn)
      ) {
        diagnostics.push({
          code: "raw-value",
          severity: "error",
          message: `${name}: transform lists take translate()/scale()/translateX()/translateY().`,
          fix: `Compose transform functions; numbers and strings are not transforms.`,
        });
        return null;
      }
      const out = fnCss(name, prop, fn, tokenExists, diagnostics, false, localVars);
      if (out === null) return null;
      parts.push(out);
    }
    return parts.join(" ");
  }
  if (prop === "transitionProperty" && Array.isArray(value)) {
    const members: string[] = [];
    for (const member of value) {
      if (typeof member !== "string" || !TRANSITIONABLE.has(member)) {
        const alt = typeof member === "string" ? closest([...TRANSITIONABLE], member) : null;
        diagnostics.push({
          code: "bad-keyword",
          severity: "error",
          message: `${name}: "${String(member)}" is not transitionable.`,
          fix: alt ? `Did you mean "${alt}"?` : `Use CSS property names, "overlay", or "display".`,
        });
        return null;
      }
      members.push(member);
    }
    return members.join(",");
  }
  if (
    prop === "gridTemplateColumns" ||
    prop === "gridTemplateRows" ||
    prop === "gridAutoColumns" ||
    prop === "gridAutoRows"
  ) {
    const intrinsic = (v: unknown): string | null => {
      if (typeof v !== "object" || v === null) return null;
      const kind = "autoFill" in v ? "auto-fill" : "autoFit" in v ? "auto-fit" : null;
      if (kind === null) return null;
      const min = (v as Record<string, unknown>)[
        kind === "auto-fill" ? "autoFill" : "autoFit"
      ] as StyleValue;
      const inner = emitValue(name, prop, min, tokenExists, diagnostics, options, localVars);
      return inner === null ? null : `repeat(${kind},minmax(${inner},1fr))`;
    };
    const whole = intrinsic(value);
    if (whole !== null) return whole;
    if (isGeometryNumber(value)) return `repeat(${value},minmax(0,1fr))`;
    if (Array.isArray(value)) {
      const tracks: string[] = [];
      for (const track of value) {
        const repeated = intrinsic(track);
        if (repeated !== null) {
          tracks.push(repeated);
          continue;
        }
        if (typeof track === "number") tracks.push(`minmax(0,${track}fr)`);
        else if (track === "auto") tracks.push("auto");
        else if (typeof track === "object" && track !== null && "token" in track) {
          const path = (track as TokenRef).token;
          if (typeof path !== "string" || !tokenExists(path)) {
            diagnostics.push({
              code: "unknown-token",
              severity: "error",
              message: `${name}: unknown token "${path}" in grid tracks.`,
              fix: `Check the path against the generated token API.`,
            });
            return null;
          }
          tracks.push(`var(${cssVarName(path.split("."))})`);
        } else if (typeof track === "object" && track !== null && "rem" in track) {
          tracks.push(`${(track as Rem).rem}rem`);
        } else if (typeof track === "object" && track !== null && "pct" in track) {
          tracks.push(`${(track as Pct).pct}%`);
        } else {
          diagnostics.push({
            code: "raw-value",
            severity: "error",
            message: `${name}: grid tracks take numbers (fr), "auto", tokens, or lengths.`,
            fix: `Use columns: 3, columns: [1, "auto"], or columns: [rem(13), 1].`,
          });
          return null;
        }
      }
      return tracks.join(" ");
    }
  }
  if ((prop === "gridColumn" || prop === "gridRow") && typeof value === "string") {
    if (/^span \d+$/.test(value)) return value;
    if (/^-?\d+\s*\/\s*-?\d+$/.test(value)) return value;
    if (/^-?\d+\s*\/\s*span\s+\d+$/.test(value)) return value;
    if (/^[A-Za-z_][\w-]*\s*\/\s*[A-Za-z_][\w-]*$/.test(value)) return value;
    diagnostics.push({
      code: "raw-value",
      severity: "error",
      message: `${name}: "${value}" is not a valid "${prop}".`,
      fix: `Use "span 2", a line number, or placement like "2 / 5".`,
    });
    return null;
  }
  if (
    (TOKEN_PROPS as readonly string[]).includes(prop) &&
    typeof value === "string" &&
    /^-?[\d.]+%$/.test(value)
  ) {
    return value;
  }
  if ((TOKEN_PROPS as readonly string[]).includes(prop) && typeof value === "string") {
    const frac = value.match(/^(\d+)\/(\d+)$/);
    if (frac !== null) {
      const den = Number(frac[2]);
      if (den === 0) {
        diagnostics.push({
          code: "raw-value",
          severity: "error",
          message: `${name}: "${value}" divides by zero in "${prop}".`,
          fix: `Use a valid fraction like "1/2".`,
        });
        return null;
      }
      return `${Number(((Number(frac[1]) / den) * 100).toFixed(4))}%`;
    }
  }
  if ((TOKEN_PROPS as readonly string[]).includes(prop) && isGeometryNumber(value)) {
    return pxCss(value);
  }
  if (typeof value === "object" && value !== null) {
    const unit = lengthUnitCss(value);
    if (unit !== null) return unit;
  }
  if (typeof value === "object" && value !== null && "neg" in value) {
    const inner = (value as { neg: unknown }).neg;
    if (typeof inner === "object" && inner !== null && "token" in inner) {
      const path = (inner as { token: string }).token;
      if (typeof path !== "string" || !tokenExists(path)) {
        diagnostics.push({
          code: "unknown-token",
          severity: "error",
          message: `${name}: unknown token "${path}" in neg().`,
          fix: `Check the path against the generated token API.`,
        });
        return null;
      }
      return `calc(-1 * var(${cssVarName(path.split("."))}))`;
    }
    if (typeof inner === "number") return `calc(-1 * ${inner}px)`;
  }
  if (
    (GEOMETRY_PROPS as readonly string[]).includes(prop) &&
    typeof value === "string" &&
    value in NAMED_GEOMETRY
  ) {
    return NAMED_GEOMETRY[value]!;
  }
  diagnostics.push({
    code: "raw-value",
    severity: "violation",
    message: `${name}: raw value for "${prop}" (${JSON.stringify(value)}).`,
    fix: `"${prop}" takes a token reference: tokens.color.primary. See sys/tokens.ts.`,
  });
  return null;
}

function blurCss(
  name: string,
  prop: CssProp,
  value: { blur: unknown },
  tokenExists: (path: string) => boolean,
  diagnostics: Diagnostic[],
): string | null {
  if (prop !== "backdropFilter" && prop !== "WebkitBackdropFilter" && prop !== "filter") {
    diagnostics.push({
      code: "raw-value",
      severity: "error",
      message: `${name}: blur() only applies to filter properties.`,
      fix: `Use blur() on filter or backdropFilter, or a token reference here.`,
    });
    return null;
  }
  const radius = value.blur;
  if (typeof radius === "object" && radius !== null && "token" in radius) {
    const path = (radius as { token: string }).token;
    if (typeof path !== "string" || !tokenExists(path)) {
      diagnostics.push({
        code: "unknown-token",
        severity: "error",
        message: `${name}: unknown token "${path}" in blur().`,
        fix: `Check the path against the generated token API.`,
      });
      return null;
    }
    return `blur(var(${cssVarName(path.split("."))}))`;
  }
  if (typeof radius === "number") return `blur(${radius}px)`;
  diagnostics.push({
    code: "raw-value",
    severity: "error",
    message: `${name}: blur() takes a token or px number.`,
    fix: `Use blur(tokens.radius.md) or blur(8).`,
  });
  return null;
}

const TRANSITION_DEFAULT =
  "color,background-color,border-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,translate,scale,rotate";

function keywordCss(prop: CssProp, value: string): string {
  if (
    value === "start" &&
    (prop === "alignItems" ||
      prop === "justifyContent" ||
      prop === "placeItems" ||
      prop === "alignContent")
  )
    return "flex-start";
  if (
    value === "end" &&
    (prop === "alignItems" ||
      prop === "justifyContent" ||
      prop === "placeItems" ||
      prop === "alignContent")
  )
    return "flex-end";
  if (
    (prop === "justifyContent" || prop === "alignContent") &&
    (value === "between" || value === "around" || value === "evenly")
  )
    return `space-${value}`;
  if (prop === "order" && value === "first") return "-9999";
  if (prop === "order" && value === "last") return "9999";
  if (prop === "gridAutoFlow" && value === "row-dense") return "row dense";
  if (prop === "gridAutoFlow" && value === "column-dense") return "column dense";
  if (prop === "visibility" && value === "invisible") return "hidden";
  if (prop === "transitionProperty" && value === "default") return TRANSITION_DEFAULT;
  if (prop === "transitionProperty" && value === "colors") {
    return "color,background-color,border-color,text-decoration-color,fill,stroke";
  }
  if (prop === "transitionProperty" && value === "shadow") return "box-shadow";
  return value;
}

function tokenCss(
  name: string,
  prop: CssProp,
  path: string | undefined,
  tokenExists: (path: string) => boolean,
  diagnostics: Diagnostic[],
): string | null {
  if (typeof path !== "string" || !tokenExists(path)) {
    diagnostics.push({
      code: "unknown-token",
      severity: "error",
      message: `${name}: unknown token "${path}" for "${prop}".`,
      fix: `Check the path against the generated token API.`,
    });
    return null;
  }
  return `var(${cssVarName(path.split("."))})`;
}

function mixCss(
  name: string,
  prop: CssProp,
  mix: Mix,
  tokenExists: (path: string) => boolean,
  diagnostics: Diagnostic[],
  localVars: ReadonlySet<string> = new Set(),
): string | null {
  if (!Array.isArray(mix.mix)) {
    diagnostics.push({
      code: "raw-value",
      severity: "error",
      message: `${name}: mix() takes color tokens, var() references, or "transparent".`,
      fix: `Both mix() sides take color.* tokens, v() references, or "transparent".`,
    });
    return null;
  }
  const [a, b, percent] = mix.mix;
  const endpoint = (side: TokenRef | VarRef | "transparent" | "currentColor"): string | null => {
    if (side === "transparent" || side === "currentColor") return side;
    if (typeof side === "object" && side !== null && "varRef" in side) {
      return varRefCss(name, prop, side, tokenExists, localVars, diagnostics);
    }
    if (typeof side !== "object" || side === null || !("token" in side)) {
      diagnostics.push({
        code: "raw-value",
        severity: "error",
        message: `${name}: mix() takes color tokens, var() references, or "transparent".`,
        fix: `Both mix() sides take color.* tokens, v() references, or "transparent".`,
      });
      return null;
    }
    if (typeof side.token !== "string" || !side.token.startsWith("color.")) {
      diagnostics.push({
        code: "raw-value",
        severity: "error",
        message: `${name}: mix() takes color tokens ("${side.token}" is not one).`,
        fix: `Both mix() sides take color.* tokens or "transparent".`,
      });
      return null;
    }
    return tokenCss(name, prop, side.token, tokenExists, diagnostics);
  };
  const left = endpoint(a);
  const right = endpoint(b);
  if (left === null || right === null) return null;
  if (typeof percent !== "number") {
    diagnostics.push({
      code: "raw-value",
      severity: "error",
      message: `${name}: mix() takes a numeric percent.`,
      fix: `Use mix(a, b, 50).`,
    });
    return null;
  }
  return `color-mix(in oklab, ${left} ${percent}%, ${right})`;
}

function lengthCss(
  name: string,
  prop: CssProp,
  value: TokenRef | number | Calc | Pct | VarRef,
  tokenExists: (path: string) => boolean,
  diagnostics: Diagnostic[],
  localVars: ReadonlySet<string> = new Set(),
): string | null {
  if (typeof value === "number") return pxCss(value);
  if (typeof value === "object" && value !== null && "token" in value)
    return tokenCss(name, prop, (value as TokenRef).token, tokenExists, diagnostics);
  if (typeof value === "object" && value !== null && "calc" in value)
    return calcCss(name, prop, value as Calc, tokenExists, diagnostics, localVars);
  if (typeof value === "object" && value !== null && "pct" in value)
    return `${(value as Pct).pct}%`;
  if (typeof value === "object" && value !== null && "varRef" in value)
    return varRefCss(name, prop, value as VarRef, tokenExists, localVars, diagnostics);
  diagnostics.push({
    code: "raw-value",
    severity: "error",
    message: `${name}: ${JSON.stringify(value)} is not a length for "${prop}".`,
    fix: `Use a token, a px number, or a calc() step.`,
  });
  return null;
}

const CALC_SYMBOLS: Record<string, string> = { add: "+", sub: "-", mul: "*", div: "/" };

function calcArg(
  name: string,
  prop: CssProp,
  bareScalars: boolean,
  value: CalcArg,
  tokenExists: (path: string) => boolean,
  diagnostics: Diagnostic[],
  localVars: ReadonlySet<string> = new Set(),
): string | null {
  if (typeof value === "number") {
    if (bareScalars) return String(value);
    return pxCss(value);
  }
  if (typeof value === "object" && value !== null) {
    if ("varRef" in value) return varRefCss(name, prop, value, tokenExists, localVars, diagnostics);
    if ("token" in value) return tokenCss(name, prop, value.token, tokenExists, diagnostics);
    const unit = lengthUnitCss(value);
    if (unit !== null) return unit;
  }
  return calcCss(name, prop, value as Calc, tokenExists, diagnostics, localVars);
}

function calcCss(
  name: string,
  prop: CssProp,
  value: Calc,
  tokenExists: (path: string) => boolean,
  diagnostics: Diagnostic[],
  localVars: ReadonlySet<string> = new Set(),
): string | null {
  if (typeof value !== "object" || value === null || !Array.isArray(value.calc)) {
    diagnostics.push({
      code: "raw-value",
      severity: "error",
      message: `${name}: malformed calc() for "${prop}".`,
      fix: `Build calcs with min()/max()/add()/sub()/mul()/div().`,
    });
    return null;
  }
  const [op, ...args] = value.calc;
  if (op === "min" || op === "max") {
    const parts: string[] = [];
    for (const arg of args) {
      const out = calcArg(name, prop, false, arg, tokenExists, diagnostics, localVars);
      if (out === null) return null;
      parts.push(out);
    }
    return `${op}(${parts.join(",")})`;
  }
  if (!(op in CALC_SYMBOLS)) {
    diagnostics.push({
      code: "raw-value",
      severity: "error",
      message: `${name}: malformed calc() for "${prop}".`,
      fix: `Build calcs with min()/max()/add()/sub()/mul()/div().`,
    });
    return null;
  }
  const parts: string[] = [];
  for (const arg of args) {
    const out = calcArg(
      name,
      prop,
      op === "mul" || op === "div",
      arg,
      tokenExists,
      diagnostics,
      localVars,
    );
    if (out === null) return null;
    parts.push(out);
  }
  return `calc(${parts.join(` ${CALC_SYMBOLS[op]!} `)})`;
}

function sideCss(
  name: string,
  prop: CssProp,
  value: Side,
  tokenExists: (path: string) => boolean,
  diagnostics: Diagnostic[],
): string | null {
  if (!Array.isArray(value.side)) {
    diagnostics.push({
      code: "raw-value",
      severity: "error",
      message: `${name}: side() takes [width, style, color?].`,
      fix: `Use side(width, "solid", color).`,
    });
    return null;
  }
  const [width, style, color] = value.side;
  if (typeof style !== "string") {
    diagnostics.push({
      code: "raw-value",
      severity: "error",
      message: `${name}: side() takes [width, style, color?].`,
      fix: `Use side(width, "solid", color).`,
    });
    return null;
  }
  const w =
    typeof width === "number"
      ? pxCss(width)
      : tokenCss(name, prop, (width as TokenRef | undefined)?.token, tokenExists, diagnostics);
  if (w === null) return null;
  if (color === undefined) return `${w} ${style}`;
  const c = tokenCss(name, prop, (color as TokenRef | undefined)?.token, tokenExists, diagnostics);
  if (c === null) return null;
  return `${w} ${style} ${c}`;
}

function clipCss(
  name: string,
  prop: CssProp,
  value: ClipShape,
  diagnostics: Diagnostic[],
): string | null {
  const malformed = (): null => {
    diagnostics.push({
      code: "raw-value",
      severity: "error",
      message: `${name}: malformed clip-path for "${prop}".`,
      fix: `Use inset(...) or polygon(...) shapes.`,
    });
    return null;
  };
  const shape = value.clip;
  if (typeof shape !== "object" || shape === null) return malformed();
  const unit = (n: { pct: number } | number): string =>
    typeof n === "number" ? pxCss(n) : `${n.pct}%`;
  const isUnit = (n: unknown): n is { pct: number } | number =>
    typeof n === "number" || (typeof n === "object" && n !== null && "pct" in n);
  if (shape.kind === "inset") {
    if (!Array.isArray(shape.args) || !shape.args.every(isUnit)) return malformed();
    return `inset(${shape.args.map(unit).join(" ")})`;
  }
  if (
    shape.kind !== "polygon" ||
    !Array.isArray(shape.points) ||
    !shape.points.every((p) => Array.isArray(p) && isUnit(p[0]) && isUnit(p[1]))
  )
    return malformed();
  return `polygon(${shape.points.map(([x, y]) => `${unit(x)} ${unit(y)}`).join(",")})`;
}

function fnCss(
  name: string,
  prop: CssProp,
  value: Translate | ScaleFn | AxisFn,
  tokenExists: (path: string) => boolean,
  diagnostics: Diagnostic[],
  bare: boolean,
  localVars: ReadonlySet<string> = new Set(),
): string | null {
  if ("scaleFn" in value) {
    if (!Array.isArray(value.scaleFn)) {
      diagnostics.push({
        code: "raw-value",
        severity: "error",
        message: `${name}: scale() takes unitless numbers.`,
        fix: `Use scale: 1 or scale: [1, 0.5].`,
      });
      return null;
    }
    const parts: string[] = [];
    for (const arg of value.scaleFn) {
      if (typeof arg === "number") {
        parts.push(String(arg));
      } else if (
        arg !== null &&
        typeof arg === "object" &&
        arg.fallback !== undefined &&
        typeof arg.fallback === "number"
      ) {
        parts.push(`var(${arg.varRef}, ${arg.fallback})`);
      } else if (arg === null || typeof arg !== "object") {
        diagnostics.push({
          code: "raw-value",
          severity: "error",
          message: `${name}: scale() takes unitless numbers.`,
          fix: `Use scale: 1 or scale: [1, 0.5].`,
        });
        return null;
      } else {
        const out = varRefCss(name, prop, arg, tokenExists, localVars, diagnostics);
        if (out === null) return null;
        parts.push(out);
      }
    }
    return (bare ? parts : [`scale(${parts.join(",")})`]).join(" ");
  }
  if ("axisFn" in value) {
    if (!Array.isArray(value.axisFn)) {
      diagnostics.push({
        code: "raw-value",
        severity: "error",
        message: `${name}: translateX()/translateY() takes one length.`,
        fix: `Use translateX(token) or translateY(token).`,
      });
      return null;
    }
    const [axis, v] = value.axisFn;
    const out = lengthCss(name, prop, v, tokenExists, diagnostics, localVars);
    if (out === null) return null;
    return bare ? out : `translate${String(axis).toUpperCase()}(${out})`;
  }
  if (!Array.isArray(value.translate)) {
    diagnostics.push({
      code: "raw-value",
      severity: "error",
      message: `${name}: translate() takes two lengths.`,
      fix: `Use translate(x, y) with tokens or px numbers.`,
    });
    return null;
  }
  const axes: string[] = [];
  for (const axis of value.translate) {
    const out = lengthCss(name, prop, axis, tokenExists, diagnostics, localVars);
    if (out === null) return null;
    axes.push(out);
  }
  return bare ? axes.join(" ") : `translate(${axes.join(",")})`;
}

function translateCss(
  name: string,
  prop: CssProp,
  value: Translate,
  tokenExists: (path: string) => boolean,
  diagnostics: Diagnostic[],
  localVars: ReadonlySet<string> = new Set(),
): string | null {
  return fnCss(name, prop, value, tokenExists, diagnostics, prop === "translate", localVars);
}

function keyframesCss(
  name: string,
  prop: CssProp,
  value: Keyframes,
  tokenExists: (path: string) => boolean,
  diagnostics: Diagnostic[],
  animationExists: ((keyframe: string) => boolean) | undefined,
  onKeyframe: ((name: string) => void) | undefined,
): string | null {
  const keyframesShape = value.keyframes;
  if (typeof keyframesShape !== "object" || keyframesShape === null) {
    diagnostics.push({
      code: "raw-value",
      severity: "error",
      message: `${name}: animate() takes { name, duration, easing, iteration }.`,
      fix: `Use animate("name", durationToken, easingToken).`,
    });
    return null;
  }
  const { name: keyframe, duration, easing, iteration } = keyframesShape;
  if (animationExists !== undefined && !animationExists(keyframe)) {
    diagnostics.push({
      code: "unknown-value",
      severity: "error",
      message: `${name}: unknown keyframes "${keyframe}".`,
      fix: `Check the name against the animation manifest.`,
    });
    return null;
  }
  const dur = tokenCss(
    name,
    prop,
    (duration as TokenRef | undefined)?.token,
    tokenExists,
    diagnostics,
  );
  if (dur === null) return null;
  const ease = tokenCss(
    name,
    prop,
    (easing as TokenRef | undefined)?.token,
    tokenExists,
    diagnostics,
  );
  if (ease === null) return null;
  onKeyframe?.(keyframe);
  return `${keyframe} ${dur} ${ease} ${iteration}`;
}

function fallbackCss(
  name: string,
  prop: CssProp,
  fallback: VarFallback,
  tokenExists: (path: string) => boolean,
  diagnostics: Diagnostic[],
): string | null {
  if (typeof fallback === "string") return fallback;
  if (typeof fallback === "number") return pxCss(fallback);
  if (typeof fallback === "object" && fallback !== null && "token" in fallback) {
    return tokenCss(name, prop, (fallback as TokenRef).token, tokenExists, diagnostics);
  }
  if (typeof fallback === "object" && fallback !== null && "pct" in fallback) {
    return `${(fallback as Pct).pct}%`;
  }
  diagnostics.push({
    code: "unknown-value",
    severity: "error",
    message: `${name}: unknown fallback for "${prop}".`,
    fix: `Fall back to a token, a number, a pct(), or "transparent".`,
  });
  return null;
}

function varRefCss(
  name: string,
  prop: CssProp,
  value: VarRef,
  tokenExists: (path: string) => boolean,
  localVars: ReadonlySet<string>,
  diagnostics: Diagnostic[],
): string | null {
  if (value.fallback !== undefined) {
    const fallback = fallbackCss(name, prop, value.fallback, tokenExists, diagnostics);
    return fallback === null ? null : `var(${value.varRef}, ${fallback})`;
  }
  if (!localVars.has(value.varRef)) {
    diagnostics.push({
      code: "unknown-value",
      severity: "error",
      message: `${name}: "${value.varRef}" is not assigned on this rule.`,
      fix: `Assign it in vars on the same rule, give it a fallback default, or reference a theme token with tokens.`,
    });
    return null;
  }
  return `var(${value.varRef})`;
}

function gradientStopsCss(
  name: string,
  prop: CssProp,
  stopsIn: readonly GradientStop[],
  tokenExists: (path: string) => boolean,
  diagnostics: Diagnostic[],
  localVars: ReadonlySet<string>,
): string | null {
  if (!Array.isArray(stopsIn)) {
    diagnostics.push({
      code: "raw-value",
      severity: "error",
      message: `${name}: gradients take stops.`,
      fix: `Use linearGradient(angle, [color, pos], ...) stops.`,
    });
    return null;
  }
  const stops: string[] = [];
  for (const stop of stopsIn) {
    if (!Array.isArray(stop)) {
      diagnostics.push({
        code: "raw-value",
        severity: "error",
        message: `${name}: gradient stops take [color, ...positions].`,
        fix: `Use [colorToken, pct(50)] stop shapes.`,
      });
      return null;
    }
    const [color, ...positions] = stop;
    let head: string | null;
    if (typeof color === "string") head = color;
    else if (typeof color === "object" && color !== null && "varRef" in color)
      head = varRefCss(name, prop, color, tokenExists, localVars, diagnostics);
    else
      head = tokenCss(name, prop, (color as TokenRef | undefined)?.token, tokenExists, diagnostics);
    if (head === null) return null;
    const parts = [head];
    for (const pos of positions) {
      if (typeof pos === "number") parts.push(pos === 0 ? "0" : `${pos}%`);
      else if (typeof pos === "object" && pos !== null && "varRef" in pos) {
        const out = varRefCss(name, prop, pos, tokenExists, localVars, diagnostics);
        if (out === null) return null;
        parts.push(out);
      } else if (typeof pos === "object" && pos !== null && "pct" in pos) {
        parts.push(`${(pos as Pct).pct}%`);
      } else {
        diagnostics.push({
          code: "raw-value",
          severity: "error",
          message: `${name}: gradient stops take token, pct(), or var() positions.`,
          fix: `Use pct(50), a number, or a var() position.`,
        });
        return null;
      }
    }
    stops.push(parts.join(" "));
  }
  return stops.join(", ");
}

function gradientCss(
  name: string,
  prop: CssProp,
  value: Gradient,
  tokenExists: (path: string) => boolean,
  diagnostics: Diagnostic[],
  localVars: ReadonlySet<string>,
): string | null {
  const gradientShape = value.gradient;
  if (typeof gradientShape !== "object" || gradientShape === null) {
    diagnostics.push({
      code: "raw-value",
      severity: "error",
      message: `${name}: malformed linear-gradient.`,
      fix: `Build gradients with linearGradient(angle, ...stops).`,
    });
    return null;
  }
  const stops = gradientStopsCss(
    name,
    prop,
    gradientShape.stops,
    tokenExists,
    diagnostics,
    localVars,
  );
  if (stops === null) return null;
  const angle =
    typeof gradientShape.angle === "number"
      ? `${gradientShape.angle}deg`
      : typeof gradientShape.angle === "string"
        ? gradientShape.angle
        : null;
  if (angle === null) {
    diagnostics.push({
      code: "raw-value",
      severity: "error",
      message: `${name}: linear-gradient() takes an angle or direction.`,
      fix: `Use a degree number or "to right" direction.`,
    });
    return null;
  }
  return `linear-gradient(${angle}, ${stops})`;
}

function radialGradientCss(
  name: string,
  prop: CssProp,
  value: RadialGradient,
  tokenExists: (path: string) => boolean,
  diagnostics: Diagnostic[],
  localVars: ReadonlySet<string>,
): string | null {
  const radialShape = value.radialGradient;
  if (typeof radialShape !== "object" || radialShape === null) {
    diagnostics.push({
      code: "raw-value",
      severity: "error",
      message: `${name}: malformed radial-gradient.`,
      fix: `Build gradients with radialGradient(...stops).`,
    });
    return null;
  }
  const stops = gradientStopsCss(
    name,
    prop,
    radialShape.stops,
    tokenExists,
    diagnostics,
    localVars,
  );
  if (stops === null) return null;
  return `radial-gradient(${stops})`;
}

function expandComposite(
  name: string,
  style: string,
  tokenExists: (path: string) => boolean,
  diagnostics: Diagnostic[],
  composites: CompositeTable,
): string[] {
  const group = composites["font.style"] ?? {};
  const composite = group[style];
  if (!composite) {
    const alt = closest(Object.keys(group), style);
    diagnostics.push({
      code: "unknown-value",
      severity: "error",
      message: `${name}: unknown text style "${style}".`,
      fix: alt
        ? `Did you mean "${alt}"? Valid: ${Object.keys(group).join(", ")}.`
        : `No text styles registered.`,
    });
    return [];
  }
  const rows: string[] = [];
  for (const member of Object.keys(composite)) {
    const prop = TYPE_MEMBERS[member];
    if (!prop) {
      diagnostics.push({
        code: "unknown-value",
        severity: "error",
        message: `${name}: unknown composite member "${member}" in "${style}".`,
        fix: `Valid members: ${Object.keys(TYPE_MEMBERS).join(", ")}.`,
      });
      continue;
    }
    // Reference the composite's own var (semantic layer preserved);
    // never expand to primitives, never inline.
    const ref = `font.style.${style}.${member}`;
    if (!tokenExists(ref)) {
      diagnostics.push({
        code: "unknown-token",
        severity: "error",
        message: `${name}: theme emits no "${ref}".`,
        fix: `Check the style name against the theme's font styles.`,
      });
      continue;
    }
    rows.push(`${cssPropertyName(prop)}:var(${cssVarName(ref.split("."))})`);
  }
  return rows;
}

const MOTION_PROPERTIES: ReadonlySet<string> = new Set([
  "transition",
  "transitionProperty",
  "transitionDuration",
  "transitionTimingFunction",
  "transitionDelay",
  "transitionBehavior",
  "animation",
  "animationName",
  "animationDuration",
  "animationTimingFunction",
  "animationDelay",
  "animationIterationCount",
  "animationDirection",
  "animationFillMode",
  "animationPlayState",
]);

/** Declarations to rows through the one emitter: primitives and static share it. */
export function emitDeclarations(
  name: string,
  declarations: StyleDecls,
  tokenExists: (path: string) => boolean,
  diagnostics: Diagnostic[],
  options: CompileOptions = {},
): string[] {
  if (typeof declarations !== "object" || declarations === null) {
    diagnostics.push({
      code: "raw-value",
      severity: "error",
      message: `${name}: declarations must be an object.`,
      fix: `Pass style declarations as an object.`,
    });
    return [];
  }
  const rows: string[] = [];
  const { textStyle, vars, ...rest } = declarations;
  const localVars = new Set(Object.keys(vars ?? {}));
  for (const [key, value] of Object.entries(vars ?? {})) {
    const out = varAssignCss(name, key, value, tokenExists, diagnostics);
    if (out !== null) rows.push(`${key}:${out}`);
  }
  if (textStyle !== undefined)
    rows.push(
      ...expandComposite(name, textStyle, tokenExists, diagnostics, options.composites ?? {}),
    );
  const image = rest.backgroundImage;
  const size = rest.backgroundSize;
  if (
    image !== undefined &&
    (isGradient(image) || isRadialGradient(image)) &&
    size !== undefined &&
    !Array.isArray(size) &&
    !(typeof size === "string" && ["auto", "cover", "contain"].includes(size))
  ) {
    diagnostics.push({
      code: "raw-value",
      severity: "error",
      message: `${name}: a single background-size length sizes only the tile width; the gradient stretches along the other axis.`,
      fix: `Pass a pair, e.g. backgroundSize: [tokens.spacing[4], tokens.spacing[4]], or spread dotGrid(color, size).`,
    });
  }
  for (const [prop, value] of Object.entries(rest) as [CssProp, StyleValue][]) {
    if ((prop as string) === "nest" || (prop as string) === "at") continue;
    const out = emitValue(name, prop, value, tokenExists, diagnostics, options, localVars);
    if (out !== null) {
      if (
        MOTION_PROPERTIES.has(prop) &&
        !((prop === "transitionProperty" || prop === "animationName") && out === "none")
      ) {
        options.onMotion?.();
      }
      rows.push(`${cssPropertyName(prop)}:${out}`);
    }
  }
  return rows;
}

/** One custom-property assignment; shared by primitives and the static registry. */
export function varAssignCss(
  name: string,
  key: string,
  value: TokenRef | number | "transparent",
  tokenExists: (path: string) => boolean,
  diagnostics: Diagnostic[],
): string | null {
  if (typeof value === "number") return pxCss(value);
  if (typeof value === "string") return value;
  return tokenCss(
    name,
    key as CssProp,
    (value as TokenRef | undefined)?.token,
    tokenExists,
    diagnostics,
  );
}

export interface PropTrace {
  readonly prop: CssProp;
  readonly winner: string;
  readonly shadowed: string[];
}

export interface Compiled {
  readonly css: string;
  readonly diagnostics: Diagnostic[];
  readonly classes: string[];
  readonly trace: Record<string, PropTrace[]>;
}

/** The at-rule wrapping one block, diagnosed when outside the closed set. */
function atWrap(
  name: string,
  declarations: StyleDecls,
  diagnostics: Diagnostic[],
): string | undefined {
  const at = declarations.at;
  if (at === undefined) return undefined;
  if (at !== "starting-style") {
    diagnostics.push({
      code: "unknown-value",
      severity: "error",
      message: `${name}: unknown at-rule "${at}".`,
      fix: `Valid at-rules: starting-style.`,
    });
    return undefined;
  }
  return at;
}

/** Resolve + emit one primitive for proven selections. Unknowns diagnose, never emit. */
export function compilePrimitive(
  name: string,
  primitive: Primitive,
  selections: Record<string, string>[],
  tokenExists: (path: string) => boolean,
  options: CompileOptions = {},
): Compiled {
  const diagnostics: Diagnostic[] = [];
  const axes = primitive.variants ?? {};
  const proven: Record<string, string>[] = [];
  for (const selection of selections) {
    const full: Record<string, string> = { ...primitive.defaultVariants };
    let ok = true;
    for (const [axis, value] of Object.entries(full)) {
      const values = axes[axis];
      if (!values || !values[value]) {
        diagnostics.push({
          code: "unknown-value",
          severity: "error",
          message: `${name}: unknown default "${value}" for "${axis}".`,
          fix: `Valid: ${Object.keys(values ?? {}).join(", ")}.`,
        });
        ok = false;
      }
    }
    if (!ok) continue;
    for (const [axis, value] of Object.entries(selection)) {
      const values = axes[axis];
      if (!values) {
        const alt = closest(Object.keys(axes), axis);
        diagnostics.push({
          code: "unknown-variant",
          severity: "error",
          message: `${name}: unknown variant axis "${axis}".`,
          fix: alt
            ? `Did you mean "${alt}"? Valid axes: ${Object.keys(axes).join(", ")}.`
            : `Valid axes: ${Object.keys(axes).join(", ")}.`,
        });
        ok = false;
        continue;
      }
      if (!values[value]) {
        const alt = closest(Object.keys(values), value);
        diagnostics.push({
          code: "unknown-value",
          severity: "error",
          message: `${name}: unknown value "${value}" for "${axis}".`,
          fix: alt
            ? `Did you mean "${alt}"? Valid: ${Object.keys(values).join(", ")}.`
            : `Valid: ${Object.keys(values).join(", ")}.`,
        });
        ok = false;
        continue;
      }
      full[axis] = value;
    }
    if (ok) proven.push(full);
  }
  if (proven.length === 0) return { css: "", diagnostics, classes: [], trace: {} };
  const expandKeys = (declarations: StyleDecls | undefined): CssProp[] => {
    if (!declarations) return [];
    const { textStyle, ...rest } = declarations as StyleDecls & { textStyle?: string };
    const out = Object.keys(rest) as CssProp[];
    if (textStyle !== undefined) {
      const group = (options.composites ?? {})["font.style"]?.[textStyle] ?? {};
      for (const member of Object.keys(group)) {
        const mapped = TYPE_MEMBERS[member];
        if (mapped) out.push(mapped);
      }
    }
    return out;
  };
  const trace: Record<string, PropTrace[]> = {};
  const traceSelection = (key: string, selection: Record<string, string>): void => {
    const layers: [string, StyleDecls | undefined][] = [["base", primitive.base]];
    for (const [axis, value] of Object.entries(selection)) {
      layers.push([`${axis}=${value}`, axes[axis]?.[value]]);
    }
    const won = new Map<CssProp, { winner: string; shadowed: string[] }>();
    for (const [source, declarations] of layers) {
      for (const prop of expandKeys(declarations)) {
        const prev = won.get(prop);
        if (prev) {
          prev.shadowed.push(prev.winner);
          prev.winner = source;
        } else won.set(prop, { winner: source, shadowed: [] });
      }
    }
    trace[key] = [...won.entries()].map(([prop, w]) => ({ prop, ...w }));
  };
  const blocks: { selector: string; body: string; media?: string; at?: string }[] = [];
  const push = (selector: string, declarations: StyleDecls, media?: string): void => {
    const rows = emitDeclarations(name, declarations, tokenExists, diagnostics, options);
    const at = atWrap(name, declarations, diagnostics);
    if (rows.length > 0)
      blocks.push({
        selector,
        body: rows.join(";"),
        ...(media ? { media } : {}),
        ...(at ? { at } : {}),
      });
    for (const [sub, nested] of Object.entries(declarations.nest ?? {})) {
      if (sub.trim() === "" || !balancedSelector(sub)) {
        diagnostics.push({
          code: "bad-selector",
          severity: "error",
          message: `${name}: nested selector "${sub}" is unbalanced or empty.`,
          fix: `Close every bracket, paren, and functional pseudo in the selector.`,
        });
        continue;
      }
      const bodies = (Array.isArray(nested) ? nested : [nested]) as FlatDecls[];
      for (const body of bodies) {
        if ("nest" in body || "vars" in body) {
          diagnostics.push({
            code: "unknown-value",
            severity: "error",
            message: `${name}: nest is one level deep; "${sub}" nests again.`,
            fix: `Flatten the rule: nested bodies take declarations only.`,
          });
          continue;
        }
        const nestedRows = emitDeclarations(
          `${name} ${sub}`,
          body as StyleDecls,
          tokenExists,
          diagnostics,
          options,
        );
        if (nestedRows.length === 0) continue;
        const nestedSelector = splitSelectorBranches(sub)
          .map((branch) =>
            branch.includes("&") ? branch.replaceAll("&", selector) : `${selector} ${branch}`,
          )
          .join(", ");
        const nestedAt = atWrap(`${name} ${sub}`, body as StyleDecls, diagnostics);
        blocks.push({
          selector: nestedSelector,
          body: nestedRows.join(";"),
          ...(media ? { media } : {}),
          ...(nestedAt ? { at: nestedAt } : {}),
        });
      }
    }
  };
  if (primitive.base) push(`.${name}`, primitive.base);
  const used = new Map<string, Set<string>>();
  for (const selection of proven) {
    traceSelection(JSON.stringify(selection), selection);
    for (const [axis, value] of Object.entries(selection)) {
      let set = used.get(axis);
      if (!set) {
        set = new Set();
        used.set(axis, set);
      }
      if (!set.has(value)) {
        set.add(value);
        const declarations = axes[axis]?.[value];
        if (declarations !== undefined) push(`.${name}--${axis}-${value}`, declarations);
      }
    }
  }
  for (const [state, declarations] of Object.entries(primitive.states ?? {})) {
    const pseudo = STATE_PSEUDO[state];
    if (pseudo === undefined) {
      diagnostics.push({
        code: "unknown-value",
        severity: "error",
        message: `${name}: unknown state "${state}".`,
        fix: `Valid states: ${Object.keys(STATE_PSEUDO).join(", ")}.`,
      });
      continue;
    }
    push(`.${name}${pseudo}`, declarations as StyleDecls, stateMedia(state));
    // Base states emit once: variant classes ride the base class, so
    // per-value copies would match the same elements with the same
    // declarations. Compounds (below) carry per-value state differences.
  }
  for (const compound of primitive.compoundVariants ?? []) {
    if (
      !proven.some((selection) =>
        Object.entries(compound.when).every(([a, v]) => selection[a] === v),
      )
    ) {
      continue;
    }
    // Compounds qualify the variant classes the call already attaches —
    // no compound-specific classes are ever minted.
    const combo = Object.entries(compound.when)
      .map(([a, v]) => `.${name}--${a}-${v}`)
      .join("");
    if (compound.state !== undefined) {
      const pseudo = STATE_PSEUDO[compound.state];
      if (pseudo === undefined) {
        diagnostics.push({
          code: "unknown-value",
          severity: "error",
          message: `${name}: unknown compound state "${compound.state}".`,
          fix: `Valid states: ${Object.keys(STATE_PSEUDO).join(", ")}.`,
        });
        continue;
      }
      push(`${combo}${pseudo}`, compound.apply, stateMedia(compound.state));
    } else {
      push(combo, compound.apply);
    }
  }
  let inner = "";
  const classes: string[] = [];
  for (const block of blocks) {
    let rule = `${block.selector}{${block.body}}`;
    if (block.at !== undefined) rule = `@${block.at}{${rule}}`;
    inner += block.media ? `${block.media}{${rule}}` : rule;
    classes.push(block.selector.slice(1));
  }
  return { css: `@layer primitives{${inner}}`, diagnostics, classes, trace };
}
