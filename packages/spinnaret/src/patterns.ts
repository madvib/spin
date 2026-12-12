// Layout patterns: Stack/Row/Box with responsive props. Geometry takes
// scale tokens, px numbers, or pct(); identity stays token-bound.
import { breakpointOrder, cssPropertyName, emitValue } from "./compiler.ts";
import { closest, type Diagnostic } from "./diagnostics.ts";
import type { CssProp, StyleValue } from "./schema.ts";
import { parseBreakpointKey } from "./utilities.ts";
import type { AutoFill, AutoFit, Geometry } from "./values.ts";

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

export function Box(props: BoxProps): string {
  return `pat-${hashProps(resolveProps("Box", props as Record<string, unknown>))}`;
}
export function Stack(props: BoxProps): string {
  return `pat-${hashProps(resolveProps("Stack", props as Record<string, unknown>))}`;
}
export function Row(props: Omit<BoxProps, "direction">): string {
  return `pat-${hashProps(resolveProps("Row", props as Record<string, unknown>))}`;
}
export function Grid(props: BoxProps): string {
  return `pat-${hashProps(resolveProps("Grid", props as Record<string, unknown>))}`;
}

/** Pattern-name defaults, shared by runtime calls and the compiler.
 *  Containment: flex/grid patterns default to min-width:0 on the container
 *  (Stack also min-height:0) so a pattern used as a flex/grid item can shrink
 *  below its content instead of blowing out its parent. compilePattern emits
 *  the matching direct-child rule; the pattern compiler has no nest API, so
 *  that rule is built next to the container rule rather than via nest. */
export function resolveProps(fn: string, props: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = { ...props };
  if ((fn === "Row" || fn === "Stack" || fn === "Grid") && !("minWidth" in out)) out.minWidth = 0;
  if (fn === "Stack" && !("minHeight" in out)) out.minHeight = 0;
  if (fn === "Grid" && !("display" in out)) out.display = "grid";
  if ((fn === "Row" || fn === "Stack") && !("direction" in out))
    out.direction = fn === "Row" ? "row" : "column";
  if ((fn === "Row" || fn === "Stack") && !("display" in out)) out.display = "flex";
  return out;
}

export function hashProps(props: unknown): string {
  const text = JSON.stringify(props);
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

/** Compile one pattern call. Unknown breakpoints diagnose and never emit; media emit in breakpoint precedence order, wider last. */
export function compilePattern(
  props: Record<string, StyleValue | Record<string, StyleValue>>,
  knownBreakpoints: readonly string[],
  breakpointValues: Record<string, string> = {},
  tokenExists: (path: string) => boolean = () => true,
  defaultDisplay?: string,
): CompiledPattern {
  const cls = `pat-${hashProps(props)}`;
  const diagnostics: Diagnostic[] = [];
  const base: string[] = [];
  const per: Record<string, string[]> = {};
  const cssPropFor = (prop: string): CssProp | null => {
    const map: Record<string, CssProp> = {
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
    return map[prop] ?? null;
  };
  for (const [prop, raw] of Object.entries(props)) {
    const cssProp = cssPropFor(prop);
    if (cssProp === null) continue;
    const emitOne = (value: StyleValue): string | null => {
      const out = emitValue(cls, cssProp, value, tokenExists, diagnostics);
      return out === null ? null : out;
    };
    if (
      typeof raw === "object" &&
      raw !== null &&
      !Array.isArray(raw) &&
      !("token" in raw) &&
      !("pct" in raw) &&
      !("rem" in raw) &&
      !("mix" in raw) &&
      !("neg" in raw) &&
      !("blur" in raw) &&
      !("autoFill" in raw) &&
      !("autoFit" in raw)
    ) {
      for (const [bp, value] of Object.entries(raw as Record<string, StyleValue>)) {
        const parsedKey = bp === "base" ? null : parseBreakpointKey(bp);
        if (bp === "base") {
          const out = emitOne(value);
          if (out !== null) base.push(`${cssName(cssProp)}:${out}`);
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
            if (out !== null) (per[bp] ??= []).push(`${cssName(cssProp)}:${out}`);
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
      if (out !== null) base.push(`${cssName(cssProp)}:${out}`);
    }
  }
  // Containment fallback for direct compilePattern calls (project/runtime
  // calls already carry the resolveProps defaults above): a flex/grid
  // container gets min-width:0, a column container min-height:0, unless the
  // author already set them.
  const responsiveValues = (raw: unknown): unknown[] =>
    typeof raw === "object" &&
    raw !== null &&
    !Array.isArray(raw) &&
    !("token" in raw) &&
    !("pct" in raw) &&
    !("rem" in raw) &&
    !("mix" in raw) &&
    !("neg" in raw) &&
    !("blur" in raw) &&
    !("autoFill" in raw) &&
    !("autoFit" in raw)
      ? Object.values(raw as Record<string, unknown>)
      : [raw];
  const displays = "display" in props ? responsiveValues(props["display"]) : [];
  const isGrid = displays.includes("grid") || "columns" in props || "rows" in props;
  const isFlexOrGrid =
    isGrid ||
    displays.includes("flex") ||
    displays.includes("inline-flex") ||
    defaultDisplay === "flex" ||
    defaultDisplay === "inline-flex" ||
    defaultDisplay === "grid";
  const isColumn = responsiveValues(props["direction"]).includes("column");
  if (isFlexOrGrid && !("minWidth" in props)) base.push("min-width:0");
  if (isColumn && !("minHeight" in props)) base.push("min-height:0");
  if (defaultDisplay !== undefined && !("display" in props))
    base.unshift(`display:${defaultDisplay}`);
  if (
    ("columns" in props || "rows" in props) &&
    !("display" in props) &&
    defaultDisplay === undefined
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
  const bpRank = (key: string): number => {
    const parsed = parseBreakpointKey(key);
    return parsed === null ? -1 : precedence.indexOf(parsed.breakpoint);
  };
  const maxKeys = Object.keys(per)
    .filter((key) => key.startsWith("max-"))
    .sort((a, b) => bpRank(a) - bpRank(b));
  for (const key of maxKeys) {
    const parsed = parseBreakpointKey(key);
    if (parsed === null) continue;
    const width = breakpointValues[parsed.breakpoint];
    inner += `@media(width < ${width}){.${cls}{${per[key]!.join(";")}}}`;
  }
  const containerKeys = Object.keys(per)
    .filter((key) => key.startsWith("@"))
    .sort((a, b) => bpRank(a) - bpRank(b));
  for (const key of containerKeys) {
    const parsed = parseBreakpointKey(key);
    if (parsed === null) continue;
    const width = breakpointValues[parsed.breakpoint];
    const query = parsed.max ? `(width < ${width})` : `(min-width:${width})`;
    const declarations = per[key]!;
    inner +=
      parsed.container === ""
        ? `@container${query}{.${cls}{${declarations.join(";")}}}`
        : `@container ${parsed.container} ${query}{.${cls}{${declarations.join(";")}}}`;
  }
  // Direct-child containment: flex/grid items default to min-width:auto,
  // which refuses to shrink below content size and blows out the track.
  // No nest API in this compiler — emitted beside the container rule.
  if (isFlexOrGrid) {
    const childDecls = ["min-width:0"];
    if (isColumn) childDecls.push("min-height:0");
    inner += `.${cls}>*{${childDecls.join(";")}}`;
  }
  return { cls, css: `@layer patterns{${inner}}`, diagnostics };
}

const cssName = cssPropertyName;
