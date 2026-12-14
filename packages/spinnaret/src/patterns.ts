// Layout patterns: Stack/Row/Box with responsive props. Geometry takes
// scale tokens, px numbers, or pct(); identity stays token-bound.
import { breakpointOrder, cssPropertyName, emitValue } from "./compiler.ts";
import { closest, type Diagnostic } from "./diagnostics.ts";
import type { CssProp, StyleValue } from "./schema.ts";
import { parseBreakpointKey, stableStringify } from "./utilities.ts";
import { isValueObject, type AutoFill, type AutoFit, type Geometry } from "./values.ts";

/**
 * A value, or one per breakpoint. Keys: `base`, a breakpoint name (`md` =
 * media query), `@md` (nearest container), `@sidebar.md` (named container).
 */
export type Responsive<T> =
  | T
  | { base?: T; sm?: T; md?: T; lg?: T; xl?: T; [key: string]: T | undefined };

export type Direction = "row" | "column";
export type Align = "start" | "center" | "end" | "stretch" | "baseline";
export type Justify = "start" | "center" | "end" | "between" | "around" | "evenly";
export type Display = "flex" | "inline-flex" | "block" | "none" | "grid";

export interface BoxProps {
  display?: Responsive<Display>;
  direction?: Responsive<Direction>;
  gap?: Responsive<Geometry>;
  align?: Responsive<Align>;
  justify?: Responsive<Justify>;
  padding?: Responsive<Geometry>;
  width?: Responsive<Geometry | "full" | "fit">;
  maxWidth?: Responsive<Geometry | "full" | "none">;
  marginInline?: Responsive<"auto">;
  textAlign?: Responsive<"left" | "center" | "right">;
  flex?: Responsive<number | "none">;
  minWidth?: Responsive<Geometry>;
  minHeight?: Responsive<Geometry>;
  columns?: Responsive<number | readonly (number | "auto")[] | AutoFill | AutoFit>;
  rows?: Responsive<number | readonly (number | "auto")[] | AutoFill | AutoFit>;
  wrap?: Responsive<"wrap" | "nowrap">;
}

const patternClass = (fn: string, props: Record<string, unknown>): string =>
  `pat-${hashProps(resolveProps(fn, props))}`;

export function Box(props: BoxProps): string {
  return patternClass("Box", props as Record<string, unknown>);
}
export function Stack(props: BoxProps): string {
  return patternClass("Stack", props as Record<string, unknown>);
}
export function Row(props: Omit<BoxProps, "direction">): string {
  return patternClass("Row", props as Record<string, unknown>);
}
export function Grid(props: BoxProps): string {
  return patternClass("Grid", props as Record<string, unknown>);
}

/** Pattern-name defaults: flex/grid patterns shrink below content (min-width:0; Stack also min-height:0). */
export function resolveProps(fn: string, props: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = { ...(props ?? {}) };
  const isFlexPattern = fn === "Row" || fn === "Stack";
  if ((isFlexPattern || fn === "Grid") && !("minWidth" in out)) out.minWidth = 0;
  if (fn === "Stack" && !("minHeight" in out)) out.minHeight = 0;
  if (fn === "Grid" && !("display" in out)) out.display = "grid";
  if (isFlexPattern && !("direction" in out)) out.direction = fn === "Row" ? "row" : "column";
  if (isFlexPattern && !("display" in out)) out.display = "flex";
  return out;
}

export function hashProps(props: unknown): string {
  const text = stableStringify(props);
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, "0");
}

export interface CompiledPattern {
  readonly cls: string;
  readonly css: string;
  readonly diagnostics: Diagnostic[];
}

const PATTERN_CSS_PROPS: Readonly<Record<string, CssProp>> = {
  display: "display",
  direction: "flexDirection",
  gap: "gap",
  align: "alignItems",
  justify: "justifyContent",
  padding: "padding",
  width: "width",
  maxWidth: "maxWidth",
  marginInline: "marginInline",
  textAlign: "textAlign",
  flex: "flex",
  wrap: "flexWrap",
  minWidth: "minWidth",
  minHeight: "minHeight",
  columns: "gridTemplateColumns",
  rows: "gridTemplateRows",
};

const DISPLAY_KEYWORDS: readonly Display[] = ["flex", "inline-flex", "block", "none", "grid"];

/** A responsive map is a plain record that is not a constructed style value. */
const isResponsiveMap = (raw: unknown): raw is Record<string, StyleValue> =>
  typeof raw === "object" && raw !== null && !Array.isArray(raw) && !isValueObject(raw);

/** Compile one pattern call. Unknown breakpoints diagnose and never emit; media emit in breakpoint precedence order, wider last. */
export function compilePattern(
  props: Record<string, StyleValue | Record<string, StyleValue>>,
  knownBreakpoints: readonly string[],
  breakpointValues: Record<string, string> = {},
  tokenExists: (path: string) => boolean = () => true,
  defaultDisplay?: Display,
): CompiledPattern {
  props = props ?? {};
  knownBreakpoints = Array.isArray(knownBreakpoints) ? knownBreakpoints : [];
  breakpointValues = breakpointValues ?? {};
  const cls = `pat-${hashProps(props)}`;
  const diagnostics: Diagnostic[] = [];
  const base: string[] = [];
  const per: Record<string, string[]> = {};
  for (const [prop, raw] of Object.entries(props)) {
    const cssProp = PATTERN_CSS_PROPS[prop] ?? null;
    if (cssProp === null) continue;
    const emitOne = (value: StyleValue): string | null => {
      const out = emitValue(cls, cssProp, value, tokenExists, diagnostics);
      return out === null ? null : out;
    };
    if (isResponsiveMap(raw)) {
      for (const [bp, value] of Object.entries(raw as Record<string, StyleValue>)) {
        const parsedKey = bp === "base" ? null : parseBreakpointKey(bp);
        if (bp === "base") {
          const out = emitOne(value);
          if (out !== null) base.push(`${cssPropertyName(cssProp)}:${out}`);
        } else if (parsedKey === null) {
          diagnostics.push({
            code: "unknown-value",
            severity: "error",
            message: `malformed responsive key "${bp}" for "${prop}".`,
            fix: `Use a breakpoint ("md"), "@md" (nearest container), or "@sidebar.md" (named container).`,
          });
        } else if (knownBreakpoints.includes(parsedKey.breakpoint)) {
          if (breakpointValues[parsedKey.breakpoint] !== undefined) {
            const out = emitOne(value);
            if (out !== null) (per[bp] ??= []).push(`${cssPropertyName(cssProp)}:${out}`);
          }
        } else {
          const hint = closest(knownBreakpoints, parsedKey.breakpoint);
          diagnostics.push({
            code: "unknown-value",
            severity: "error",
            message: `unknown breakpoint "${bp}" for "${prop}".`,
            fix:
              hint !== null
                ? `Did you mean "${hint}"? Valid breakpoints: ${knownBreakpoints.join(", ") || "(none)"}.`
                : `Valid breakpoints: ${knownBreakpoints.join(", ") || "(none)"}.`,
          });
        }
      }
    } else {
      const out = emitOne(raw as StyleValue);
      if (out !== null) base.push(`${cssPropertyName(cssProp)}:${out}`);
    }
  }
  // Containment fallback for direct calls without resolveProps defaults.
  const responsiveValues = (raw: unknown): unknown[] =>
    isResponsiveMap(raw) ? Object.values(raw) : [raw];
  const displays = "display" in props ? responsiveValues(props["display"]) : [];
  const isGrid = displays.includes("grid") || "columns" in props || "rows" in props;
  const validDefaultDisplay =
    defaultDisplay !== undefined && DISPLAY_KEYWORDS.includes(defaultDisplay)
      ? defaultDisplay
      : undefined;
  const isFlexOrGrid =
    isGrid ||
    displays.includes("flex") ||
    displays.includes("inline-flex") ||
    validDefaultDisplay === "flex" ||
    validDefaultDisplay === "inline-flex" ||
    validDefaultDisplay === "grid";
  const isColumn = responsiveValues(props["direction"]).includes("column");
  if (isFlexOrGrid && !("minWidth" in props)) base.push("min-width:0");
  if (isColumn && !("minHeight" in props)) base.push("min-height:0");
  if (validDefaultDisplay !== undefined && !("display" in props))
    base.unshift(`display:${validDefaultDisplay}`);
  if (
    ("columns" in props || "rows" in props) &&
    !("display" in props) &&
    validDefaultDisplay === undefined
  ) {
    base.unshift("display:grid");
  }
  const valuedBreakpoints: Record<string, string> = {};
  for (const bp of knownBreakpoints) {
    const value = breakpointValues[bp];
    if (value !== undefined) valuedBreakpoints[bp] = value;
  }
  const precedence = breakpointOrder(valuedBreakpoints);
  const orderedBreakpoints = [
    ...precedence.filter((bp) => bp in per),
    ...knownBreakpoints.filter((bp) => bp in per && !precedence.includes(bp)),
  ];
  let inner = `.${cls}{${base.join(";")}}`;
  for (const bp of orderedBreakpoints) {
    const declarations = per[bp]!;
    inner += `@media(min-width:${breakpointValues[bp]}){.${cls}{${declarations.join(";")}}}`;
  }
  const parsedByKey = new Map(
    Object.keys(per).map((key) => [key, parseBreakpointKey(key)] as const),
  );
  const bpRank = (key: string): number => {
    const parsed = parsedByKey.get(key) ?? null;
    return parsed === null ? -1 : precedence.indexOf(parsed.breakpoint);
  };
  const maxKeys = Object.keys(per)
    .filter((key) => key.startsWith("max-"))
    .sort((a, b) => bpRank(a) - bpRank(b));
  for (const key of maxKeys) {
    const parsed = parsedByKey.get(key) ?? null;
    if (parsed === null) continue;
    const width = breakpointValues[parsed.breakpoint];
    inner += `@media(width < ${width}){.${cls}{${per[key]!.join(";")}}}`;
  }
  const containerKeys = Object.keys(per)
    .filter((key) => key.startsWith("@"))
    .sort((a, b) => bpRank(a) - bpRank(b));
  for (const key of containerKeys) {
    const parsed = parsedByKey.get(key) ?? null;
    if (parsed === null) continue;
    const width = breakpointValues[parsed.breakpoint];
    const query = parsed.max ? `(width < ${width})` : `(min-width:${width})`;
    const declarations = per[key]!;
    inner +=
      parsed.container === ""
        ? `@container${query}{.${cls}{${declarations.join(";")}}}`
        : `@container ${parsed.container} ${query}{.${cls}{${declarations.join(";")}}}`;
  }
  // Direct-child containment: flex/grid items must be able to shrink.
  if (isFlexOrGrid) {
    const childDecls = ["min-width:0"];
    if (isColumn) childDecls.push("min-height:0");
    inner += `.${cls}>*{${childDecls.join(";")}}`;
  }
  return { cls, css: `@layer patterns{${inner}}`, diagnostics };
}
