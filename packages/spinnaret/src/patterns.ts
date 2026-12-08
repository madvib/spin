// Layout patterns: Stack/Row/Box with responsive props. Geometry takes
// scale tokens, px numbers, or pct(); identity stays token-bound.
import { cssPropertyName, emitValue } from "./compiler.ts";
import type { Diagnostic } from "./diagnostics.ts";
import type { CssProp, StyleValue } from "./schema.ts";
import type { Geometry } from "./values.ts";

export type Responsive<T> = T | { base?: T; sm?: T; md?: T; lg?: T; xl?: T };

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
  columns?: Responsive<number | readonly (number | "auto")[]>;
  rows?: Responsive<number | readonly (number | "auto")[]>;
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

/** Pattern-name defaults, shared by runtime calls and the compiler. */
export function resolveProps(fn: string, props: Record<string, unknown>): Record<string, unknown> {
  if (fn === "Grid" && !("display" in props)) return { display: "grid", ...props };
  if ((fn === "Row" || fn === "Stack") && !("display" in props)) {
    const direction = fn === "Row" ? "row" : "column";
    return "direction" in props
      ? { display: "flex", ...props }
      : { display: "flex", direction, ...props };
  }
  if (fn === "Row" && !("direction" in props)) return { direction: "row", ...props };
  if (fn === "Stack" && !("direction" in props)) return { direction: "column", ...props };
  return props;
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

/** Compile one pattern call. Unknown breakpoints are ignored, never emitted. */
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
      !("blur" in raw)
    ) {
      for (const [bp, value] of Object.entries(raw as Record<string, StyleValue>)) {
        if (bp === "base") {
          const out = emitOne(value);
          if (out !== null) base.push(`${cssName(cssProp)}:${out}`);
        } else if (knownBreakpoints.includes(bp) && breakpointValues[bp] !== undefined) {
          const out = emitOne(value);
          if (out !== null) (per[bp] ??= []).push(`${cssName(cssProp)}:${out}`);
        }
      }
    } else {
      const out = emitOne(raw as StyleValue);
      if (out !== null) base.push(`${cssName(cssProp)}:${out}`);
    }
  }
  if (defaultDisplay !== undefined && !("display" in props))
    base.unshift(`display:${defaultDisplay}`);
  if (
    ("columns" in props || "rows" in props) &&
    !("display" in props) &&
    defaultDisplay === undefined
  ) {
    base.unshift("display:grid");
  }
  let inner = `.${cls}{${base.join(";")}}`;
  for (const [bp, declarations] of Object.entries(per)) {
    inner += `@media(min-width:${breakpointValues[bp]}){.${cls}{${declarations.join(";")}}}`;
  }
  return { cls, css: `@layer patterns{${inner}}`, diagnostics };
}

const cssName = cssPropertyName;
