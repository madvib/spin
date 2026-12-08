/**
 * The .spin codemod: utility strings to typed ui() calls, file by file.
 *
 * Each class string maps token by token: plain utilities become declarations,
 * state prefixes nest under states, primitives and machine hooks stay literal,
 * and anything conditional or unknown skips the file with its reason rather
 * than guessing. Bag keys convert independently — base first, states after,
 * the order the sheet reads them in.
 *
 *   bun scripts/spin-codemod.ts [--write] <paths...>
 *
 * Default is a dry run: per-file converted/skipped plus every unmapped token.
 * --write applies the conversions in place.
 */

import { tokens } from "@spinjs/theme/tokens";
import { parse, type Node } from "../packages/components/src/runtime/syntax/index.ts";
import { isCssProp } from "../packages/spinnaret/src/schema.ts";
import { readFileSync, writeFileSync } from "node:fs";

export type EmitOut =
  | { js: string; imports: string[] }
  | { keep: true }
  | { keep: string }
  | { skip: string };

export interface Decl {
  readonly prop: string;
  readonly value: string;
  readonly imports: readonly string[];
}

export const SPACING = new Set([
  "0",
  "1",
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
  "10",
  "12",
  "14",
  "16",
  "20",
  "24",
  "36",
  "40",
  "56",
  "60",
  "64",
]);

/** Flat, then progressively nested: a-b-c tries a_b_c, a.b_c, a.b.c. */
function flatPath(root: Record<string, unknown>, segments: string[]): string | null {
  for (let splits = 0; splits < segments.length; splits++) {
    const path: string[] = [];
    for (let i = 0; i < segments.length; i++) {
      if (i < segments.length - splits) {
        if (i === 0) path.push(segments.slice(0, segments.length - splits).join("_"));
      } else {
        path.push(segments[i]!);
      }
    }
    let node: unknown = root;
    let ok = true;
    for (const key of path) {
      if (typeof node !== "object" || node === null || !(key in node)) {
        ok = false;
        break;
      }
      node = (node as Record<string, unknown>)[key];
    }
    if (ok && typeof node === "object" && node !== null && "token" in node) {
      return (node as { token: string }).token;
    }
  }
  return null;
}

/** Token reference source for a color subtree and dash name, if it resolves. */
function colorRef(subtree: string, name: string): { expr: string; path: string } | null {
  const root = (tokens as unknown as Record<string, unknown>)[subtree];
  if (typeof root !== "object" || root === null) return null;
  const dotted = flatPath(root as Record<string, unknown>, name.split("-"));
  if (dotted === null) return null;
  const access = dotted
    .split(".")
    .map((seg) => (/^\d+$/.test(seg) ? `[${seg}]` : `.${seg.replace(/-/g, "_")}`))
    .join("")
    .replace(/^\./, "");
  return { expr: `tokens.${access}`, path: dotted };
}

const TRANSPARENT = new Set(["transparent", "inherit", "currentColor"]);

const SIDE_PROPS: Record<string, Record<string, string>> = {
  padding: { t: "paddingTop", r: "paddingRight", b: "paddingBottom", l: "paddingLeft", x: "paddingInline", y: "paddingBlock", s: "paddingInlineStart", e: "paddingInlineEnd" },
  margin: { t: "marginTop", r: "marginRight", b: "marginBottom", l: "marginLeft", x: "marginInline", y: "marginBlock", s: "marginInlineStart", e: "marginInlineEnd" },
  inset: { t: "top", r: "right", b: "bottom", l: "left", x: "insetInline", y: "insetBlock", s: "insetInlineStart", e: "insetInlineEnd" },
  borderWidth: { t: "borderTopWidth", r: "borderRightWidth", b: "borderBottomWidth", l: "borderLeftWidth", s: "borderInlineStartWidth", e: "borderInlineEndWidth" },
};

/** A bare scale step, fraction, percent, or named measure to a value expression. */
function measure(step: string, imports: Set<string>): string | null {
  if (step === "0") return "0";
  if (step === "full") return `"full"`;
  if (step === "auto") return `"auto"`;
  if (step === "none") return `"none"`;
  if (step === "fit") return `"fit"`;
  if (step === "max") return `"max-content"`;
  if (step === "max-content") return `"max-content"`;
  if (step === "min-content") return `"min-content"`;
  if (/^\d+\/\d+$/.test(step)) return `"${step}"`;
  const percent = step.match(/^(-?[\d.]+)%$/);
  if (percent !== null) {
    imports.add("pct");
    return `pct(${percent[1]})`;
  }
  if (SPACING.has(step)) {
    imports.add("tokens");
    return `tokens.spacing[${step}]`;
  }
  if (/^\d+$/.test(step)) return step;
  return null;
}

/** An arbitrary [..] body to a value expression. */
function arbitrary(body: string, imports: Set<string>): string | null {
  const single = (text: string): string | null => {
    const rem = text.match(/^(-?[\d.]+)rem$/);
    if (rem !== null) {
      imports.add("rem");
      return `rem(${rem[1]})`;
    }
    const px = text.match(/^(-?[\d.]+)px$/);
    if (px !== null) return px[1]!;
    const vw = text.match(/^(-?[\d.]+)vw$/);
    if (vw !== null) {
      imports.add("vw");
      return `vw(${vw[1]})`;
    }
    const vh = text.match(/^(-?[\d.]+)vh$/);
    if (vh !== null) {
      imports.add("vh");
      return `vh(${vh[1]})`;
    }
    const unit = measure(text, imports);
    if (unit !== null) return unit;
    const ch = text.match(/^(-?[\d.]+)ch$/);
    if (ch !== null) {
      imports.add("ch");
      return `ch(${ch[1]})`;
    }
    return null;
  };
  const calc = body.match(/^calc\((.+)\)$/);
  if (calc !== null) {
    // Simple two-operand differences only: the observed corpus shape.
    const diff = calc[1]!.match(/^(.+?)-([^-\s].*)$/);
    if (diff !== null) {
      const left = single(diff[1]!);
      const right = single(diff[2]!);
      if (left !== null && right !== null) {
        imports.add("sub");
        return `sub(${left}, ${right})`;
      }
    }
    return null;
  }
  return single(body);
}

const BORDER_STYLES = new Set(["solid", "dashed", "dotted", "none"]);
const BORDER_WIDTHS: Record<string, string> = { 0: "0", 2: "tokens.border.width_2", 4: "tokens.border.width_4", 8: "tokens.border.width_8" };

interface RingAcc {
  width: number | null;
  color: string | null;
}

export const STATE_MAP: Record<string, string> = {
  hover: "hover",
  focus: "focus",
  "focus-visible": "focusVisible",
  "focus-within": "focusWithin",
  active: "active",
  disabled: "disabled",
  checked: "checked",
  first: "first",
  last: "last",
  placeholder: "placeholder",
};

const KEEP_PREFIX = [
  "button-",
  "badge-",
  "alert-",
  "field-",
  "stat-",
  "table-",
  "input-",
  "icon-",
  "i-",
  "tile-",
];

const KEEP_EXACT = new Set([
  "button",
  "badge",
  "alert",
  "field",
  "stat",
  "table",
  "input",
  "icon",
  "panel",
  "panel-list",
  "visually-hidden",
  "hue",
  "hex",
  "start",
  "pause",
  "resume",
  "reset",
  "default",
  "minimized",
  "maximized",
  "ascending",
  "descending",
  "horizontal",
  "vertical",
  "signature",
  "name",
  "logout",
  "scroll-contain",
  "scroll-text",
  "n",
  "s",
  "e",
  "w",
  "ne",
  "nw",
  "se",
  "sw",
  "Clear",
]);

const SWAP: Record<string, string> = {
  "sr-only": "visually-hidden",
  secondary: "button-secondary",
  ghost: "button-ghost",
  bare: "button-bare",
  "s-sm": "button-sm",
  "s-lg": "button-lg",
};

const PLAIN: Record<string, Decl[]> = {
  flex: [{ prop: "display", value: `"flex"`, imports: [] }],
  "inline-flex": [{ prop: "display", value: `"inline-flex"`, imports: [] }],
  block: [{ prop: "display", value: `"block"`, imports: [] }],
  inline: [{ prop: "display", value: `"inline"`, imports: [] }],
  "inline-block": [{ prop: "display", value: `"inline-block"`, imports: [] }],
  grid: [{ prop: "display", value: `"grid"`, imports: [] }],
  hidden: [{ prop: "display", value: `"none"`, imports: [] }],
  contents: [{ prop: "display", value: `"contents"`, imports: [] }],
  static: [{ prop: "position", value: `"static"`, imports: [] }],
  relative: [{ prop: "position", value: `"relative"`, imports: [] }],
  absolute: [{ prop: "position", value: `"absolute"`, imports: [] }],
  fixed: [{ prop: "position", value: `"fixed"`, imports: [] }],
  sticky: [{ prop: "position", value: `"sticky"`, imports: [] }],
  visible: [{ prop: "visibility", value: `"visible"`, imports: [] }],
  invisible: [{ prop: "visibility", value: `"invisible"`, imports: [] }],
  "flex-1": [{ prop: "flex", value: `1`, imports: [] }],
  "flex-none": [{ prop: "flex", value: `"none"`, imports: [] }],
  "flex-auto": [{ prop: "flex", value: `"auto"`, imports: [] }],
  "flex-row": [{ prop: "flexDirection", value: `"row"`, imports: [] }],
  "flex-col": [{ prop: "flexDirection", value: `"column"`, imports: [] }],
  "flex-wrap": [{ prop: "flexWrap", value: `"wrap"`, imports: [] }],
  "flex-nowrap": [{ prop: "flexWrap", value: `"nowrap"`, imports: [] }],
  grow: [{ prop: "flexGrow", value: `1`, imports: [] }],
  "grow-0": [{ prop: "flexGrow", value: `0`, imports: [] }],
  shrink: [{ prop: "flexShrink", value: `1`, imports: [] }],
  "shrink-0": [{ prop: "flexShrink", value: `0`, imports: [] }],
  truncate: [
    { prop: "overflow", value: `"hidden"`, imports: [] },
    { prop: "textOverflow", value: `"ellipsis"`, imports: [] },
    { prop: "whiteSpace", value: `"nowrap"`, imports: [] },
  ],
  "whitespace-nowrap": [{ prop: "whiteSpace", value: `"nowrap"`, imports: [] }],
  "whitespace-normal": [{ prop: "whiteSpace", value: `"normal"`, imports: [] }],
  "whitespace-pre": [{ prop: "whiteSpace", value: `"pre"`, imports: [] }],
  "text-left": [{ prop: "textAlign", value: `"left"`, imports: [] }],
  "text-center": [{ prop: "textAlign", value: `"center"`, imports: [] }],
  "text-right": [{ prop: "textAlign", value: `"right"`, imports: [] }],
  uppercase: [{ prop: "textTransform", value: `"uppercase"`, imports: [] }],
  lowercase: [{ prop: "textTransform", value: `"lowercase"`, imports: [] }],
  capitalize: [{ prop: "textTransform", value: `"capitalize"`, imports: [] }],
  "normal-case": [{ prop: "textTransform", value: `"none"`, imports: [] }],
  italic: [{ prop: "fontStyle", value: `"italic"`, imports: [] }],
  "not-italic": [{ prop: "fontStyle", value: `"normal"`, imports: [] }],
  underline: [{ prop: "textDecorationLine", value: `"underline"`, imports: [] }],
  "no-underline": [{ prop: "textDecorationLine", value: `"none"`, imports: [] }],
  "line-through": [{ prop: "textDecorationLine", value: `"line-through"`, imports: [] }],
  "tabular-nums": [{ prop: "fontVariantNumeric", value: `"tabular-nums"`, imports: [] }],
  "list-none": [{ prop: "listStyleType", value: `"none"`, imports: [] }],
  "list-disc": [{ prop: "listStyleType", value: `"disc"`, imports: [] }],
  "list-decimal": [{ prop: "listStyleType", value: `"decimal"`, imports: [] }],
  "pointer-events-none": [{ prop: "pointerEvents", value: `"none"`, imports: [] }],
  "pointer-events-auto": [{ prop: "pointerEvents", value: `"auto"`, imports: [] }],
  "select-none": [{ prop: "userSelect", value: `"none"`, imports: [] }],
  "select-text": [{ prop: "userSelect", value: `"text"`, imports: [] }],
  "select-all": [{ prop: "userSelect", value: `"all"`, imports: [] }],
  "select-auto": [{ prop: "userSelect", value: `"auto"`, imports: [] }],
  "touch-none": [{ prop: "touchAction", value: `"none"`, imports: [] }],
  "touch-manipulation": [{ prop: "touchAction", value: `"manipulation"`, imports: [] }],
  "touch-auto": [{ prop: "touchAction", value: `"auto"`, imports: [] }],
  "resize-none": [{ prop: "resize", value: `"none"`, imports: [] }],
  "resize-x": [{ prop: "resize", value: `"horizontal"`, imports: [] }],
  "resize-y": [{ prop: "resize", value: `"vertical"`, imports: [] }],
  resize: [{ prop: "resize", value: `"both"`, imports: [] }],
  "overflow-auto": [{ prop: "overflow", value: `"auto"`, imports: [] }],
  "overflow-hidden": [{ prop: "overflow", value: `"hidden"`, imports: [] }],
  "overflow-visible": [{ prop: "overflow", value: `"visible"`, imports: [] }],
  "overflow-scroll": [{ prop: "overflow", value: `"scroll"`, imports: [] }],
  "overflow-x-auto": [{ prop: "overflowX", value: `"auto"`, imports: [] }],
  "overflow-x-hidden": [{ prop: "overflowX", value: `"hidden"`, imports: [] }],
  "overflow-x-scroll": [{ prop: "overflowX", value: `"scroll"`, imports: [] }],
  "overflow-y-auto": [{ prop: "overflowY", value: `"auto"`, imports: [] }],
  "overflow-y-hidden": [{ prop: "overflowY", value: `"hidden"`, imports: [] }],
  "overflow-y-scroll": [{ prop: "overflowY", value: `"scroll"`, imports: [] }],
  "overscroll-contain": [{ prop: "overscrollBehavior", value: `"contain"`, imports: [] }],
  "overscroll-auto": [{ prop: "overscrollBehavior", value: `"auto"`, imports: [] }],
  "overscroll-none": [{ prop: "overscrollBehavior", value: `"none"`, imports: [] }],
  "scroll-smooth": [{ prop: "scrollBehavior", value: `"smooth"`, imports: [] }],
  "fill-none": [{ prop: "fill", value: `"none"`, imports: [] }],
  "animate-spin": [{ prop: "animation", value: `animate("spin", tokens.motion.duration.loop, tokens.motion.easing.linear)`, imports: ["animate", "tokens"] }],
  "scroll-auto": [{ prop: "scrollBehavior", value: `"auto"`, imports: [] }],
  "snap-none": [{ prop: "scrollSnapType", value: `"none"`, imports: [] }],
  "snap-x": [{ prop: "scrollSnapType", value: `"x"`, imports: [] }],
  "snap-y": [{ prop: "scrollSnapType", value: `"y"`, imports: [] }],
  "snap-both": [{ prop: "scrollSnapType", value: `"both"`, imports: [] }],
  "snap-x-mandatory": [{ prop: "scrollSnapType", value: `"x mandatory"`, imports: [] }],
  "snap-y-mandatory": [{ prop: "scrollSnapType", value: `"y mandatory"`, imports: [] }],
  "snap-both-mandatory": [{ prop: "scrollSnapType", value: `"both mandatory"`, imports: [] }],
  "snap-start": [{ prop: "scrollSnapAlign", value: `"start"`, imports: [] }],
  "snap-end": [{ prop: "scrollSnapAlign", value: `"end"`, imports: [] }],
  "snap-center": [{ prop: "scrollSnapAlign", value: `"center"`, imports: [] }],
  "object-cover": [{ prop: "objectFit", value: `"cover"`, imports: [] }],
  "object-contain": [{ prop: "objectFit", value: `"contain"`, imports: [] }],
  "object-fill": [{ prop: "objectFit", value: `"fill"`, imports: [] }],
  "object-none": [{ prop: "objectFit", value: `"none"`, imports: [] }],
  "object-scale-down": [{ prop: "objectFit", value: `"scale-down"`, imports: [] }],
  "origin-center": [{ prop: "transformOrigin", value: `"center"`, imports: [] }],
  "origin-top": [{ prop: "transformOrigin", value: `"top"`, imports: [] }],
  "origin-bottom": [{ prop: "transformOrigin", value: `"bottom"`, imports: [] }],
  "origin-left": [{ prop: "transformOrigin", value: `"left"`, imports: [] }],
  "origin-right": [{ prop: "transformOrigin", value: `"right"`, imports: [] }],
  "origin-top-left": [{ prop: "transformOrigin", value: `"top left"`, imports: [] }],
  "origin-top-right": [{ prop: "transformOrigin", value: `"top right"`, imports: [] }],
  "origin-bottom-left": [{ prop: "transformOrigin", value: `"bottom left"`, imports: [] }],
  "origin-bottom-right": [{ prop: "transformOrigin", value: `"bottom right"`, imports: [] }],
  "transition-all": [{ prop: "transitionProperty", value: `"all"`, imports: [] }],
  "transition-none": [{ prop: "transitionProperty", value: `"none"`, imports: [] }],
  "transition-colors": [{ prop: "transitionProperty", value: `"colors"`, imports: [] }],
  transition: [{ prop: "transitionProperty", value: `"default"`, imports: [] }],
  "transition-shadow": [{ prop: "transitionProperty", value: `["box-shadow"]`, imports: [] }],
  "transition-opacity": [{ prop: "transitionProperty", value: `["opacity"]`, imports: [] }],
  "transition-transform": [{ prop: "transitionProperty", value: `["transform"]`, imports: [] }],
  "duration-fast": [{ prop: "transitionDuration", value: `tokens.motion.duration.fast`, imports: ["tokens"] }],
  "duration-base": [{ prop: "transitionDuration", value: `tokens.motion.duration.base`, imports: ["tokens"] }],
  "duration-slow": [{ prop: "transitionDuration", value: `tokens.motion.duration.slow`, imports: ["tokens"] }],
  "duration-loop": [{ prop: "transitionDuration", value: `tokens.motion.duration.loop`, imports: ["tokens"] }],
  "ease-linear": [{ prop: "transitionTimingFunction", value: `tokens.motion.easing.linear`, imports: ["tokens"] }],
  "ease-standard": [{ prop: "transitionTimingFunction", value: `tokens.motion.easing.standard`, imports: ["tokens"] }],
  "ease-decelerate": [{ prop: "transitionTimingFunction", value: `tokens.motion.easing.decelerate`, imports: ["tokens"] }],
  "ease-accelerate": [{ prop: "transitionTimingFunction", value: `tokens.motion.easing.accelerate`, imports: ["tokens"] }],
  "flow-list": [
    { prop: "listStyleType", value: `"none"`, imports: [] },
    { prop: "margin", value: `0`, imports: [] },
    { prop: "padding", value: `0`, imports: [] },
  ],
  "content-start": [{ prop: "alignContent", value: `"start"`, imports: [] }],
  "aspect-square": [{ prop: "aspectRatio", value: `1`, imports: [] }],
  "bg-button-primary": [{ prop: "backgroundColor", value: `tokens.color.primary`, imports: ["tokens"] }],
};

const CURSORS = new Set(["pointer", "not-allowed", "progress", "default", "help", "grab", "grabbing", "text", "context-menu", "col-resize", "row-resize", "ns-resize", "ew-resize", "nesw-resize", "nwse-resize"]);

export function mapPlain(token: string, imports: Set<string>): Decl[] | null {
  const direct = PLAIN[token];
  if (direct !== undefined) {
    for (const d of direct) for (const i of d.imports) imports.add(i);
    return direct.map((d) => ({ ...d }));
  }
  if (token.startsWith("-") && !token.startsWith("--") && !token.startsWith("-translate-") && !token.startsWith("-rotate-")) {
    const inner = mapPlainInner(token.slice(1), imports);
    if (inner === null) return null;
    const out: Decl[] = [];
    for (const d of inner) {
      const negated = negateValue(d.value, imports);
      if (negated === null) return null;
      out.push({ prop: d.prop, value: negated, imports: [...imports] });
    }
    return out;
  }
  return mapPlainInner(token, imports);
}

function mapPlainInner(token: string, imports: Set<string>): Decl[] | null {
  const direct = PLAIN[token];
  let m: RegExpMatchArray | null;
  if (direct !== undefined) {
    for (const d of direct) for (const i of d.imports) imports.add(i);
    return direct.map((d) => ({ ...d }));
  }
  if (token.startsWith("type-")) {
    return [{ prop: "textStyle", value: `"${token.slice(5)}"`, imports: [] }];
  }
  if (token.startsWith("cursor-") && CURSORS.has(token.slice(7))) {
    return [{ prop: "cursor", value: `"${token.slice(7)}"`, imports: [] }];
  }
  if (token.startsWith("items-")) {
    const v = token.slice(6);
    if (["center", "start", "end", "stretch", "baseline"].includes(v)) {
      return [{ prop: "alignItems", value: `"${v}"`, imports: [] }];
    }
    return null;
  }
  if (token.startsWith("place-items-")) {
    const v = token.slice(12);
    if (["center", "start", "end", "stretch", "baseline"].includes(v)) {
      return [{ prop: "placeItems", value: `"${v}"`, imports: [] }];
    }
    return null;
  }
  if (token.startsWith("justify-items-")) {
    const v = token.slice(14);
    if (["center", "start", "end", "stretch"].includes(v)) {
      return [{ prop: "justifyItems", value: `"${v}"`, imports: [] }];
    }
    return null;
  }
  if (token.startsWith("justify-self-")) {
    const v = token.slice(13);
    if (["center", "start", "end", "stretch"].includes(v)) {
      return [{ prop: "justifySelf", value: `"${v}"`, imports: [] }];
    }
    return null;
  }
  if (token.startsWith("justify-")) {
    const v = token.slice(8);
    if (["center", "start", "end", "between", "around", "evenly"].includes(v)) {
      return [{ prop: "justifyContent", value: `"${v}"`, imports: [] }];
    }
    return null;
  }
  if (token.startsWith("self-")) {
    const v = token.slice(5);
    if (["center", "start", "end", "stretch", "baseline"].includes(v)) {
      return [{ prop: "alignSelf", value: `"${v}"`, imports: [] }];
    }
    return null;
  }
  if (token.startsWith("content-")) {
    const v = token.slice(8);
    if (["center", "start", "end", "between", "around", "stretch"].includes(v)) {
      return [{ prop: "alignContent", value: `"${v}"`, imports: [] }];
    }
    return null;
  }
  m = token.match(/^(p|m)([trblxyse])-(-?[\w.[\]%\/]+)$/);
  if (m !== null) {
    const group = m[1] === "p" ? "padding" : "margin";
    const prop = SIDE_PROPS[group]![m[2]!]!;
    return singleProp(prop, m[3]!, imports);
  }
  m = token.match(/^(p|m)-(-?[\w.[\]%\/]+)$/);
  if (m !== null) {
    const prop = m[1] === "p" ? "padding" : "margin";
    return singleProp(prop, m[2]!, imports);
  }
  m = token.match(/^gap-([xy])-([\w.[\]%]+)$/);
  if (m !== null) {
    const prop = m[1] === "x" ? "columnGap" : "rowGap";
    return singleProp(prop, m[2]!, imports);
  }
  m = token.match(/^gap-([\w.[\]%]+)$/);
  if (m !== null) return singleProp("gap", m[1]!, imports);
  m = token.match(/^(w|h|min-w|max-w|min-h|max-h)-(.+)$/);
  if (m !== null) {
    const prop = { w: "width", h: "height", "min-w": "minWidth", "max-w": "maxWidth", "min-h": "minHeight", "max-h": "maxHeight" }[m[1]!]!;
    if (m[1] === "max-w" && ["sm", "md", "lg", "xl"].includes(m[2]!)) {
      imports.add("tokens");
      return [{ prop, value: `tokens.breakpoint.${m[2]}`, imports: ["tokens"] }];
    }
    return singleProp(prop, m[2]!, imports);
  }
  m = token.match(/^(top|right|bottom|left)-(.+)$/);
  if (m !== null) return singleProp(m[1]!, m[2]!, imports);
  m = token.match(/^inset-([xy])-([\w.[\]%\/]+)$/);
  if (m !== null) {
    const prop = m[1] === "x" ? "insetInline" : "insetBlock";
    return singleProp(prop, m[2]!, imports);
  }
  m = token.match(/^inset-([se])-([\w.[\]%\/]+)$/);
  if (m !== null) {
    const prop = m[1] === "s" ? "insetInlineStart" : "insetInlineEnd";
    return singleProp(prop, m[2]!, imports);
  }
  m = token.match(/^inset-(.+)$/);
  if (m !== null) return singleProp("inset", m[1]!, imports);
  m = token.match(/^rounded-(ss|se|es|ee)-(.+)$/);
  if (m !== null) {
    const prop = { ss: "borderStartStartRadius", se: "borderStartEndRadius", es: "borderEndStartRadius", ee: "borderEndEndRadius" }[m[1]!]!;
    if (m[2] === "none") return [{ prop, value: `0`, imports: [] }];
    if (!["sm", "md", "lg", "full"].includes(m[2]!)) return null;
    imports.add("tokens");
    return [{ prop, value: `tokens.radius.${m[2]}`, imports: ["tokens"] }];
  }
  if (token === "start-full") {
    imports.add("pct");
    return [{ prop: "insetInlineStart", value: `pct(100)`, imports: ["pct"] }];
  }
  if (token === "end-full") {
    imports.add("pct");
    return [{ prop: "insetInlineEnd", value: `pct(100)`, imports: ["pct"] }];
  }
  m = token.match(/^position-area-(.+)$/);
  if (m !== null) {
    const parts = m[1]!.split("-");
    const merged: string[] = [];
    for (let i = 0; i < parts.length; i++) {
      if (parts[i] === "span" && i + 1 < parts.length) {
        merged.push(`span-${parts[i + 1]}`);
        i++;
      } else {
        merged.push(parts[i]!);
      }
    }
    const value = merged.join(" ");
    if (!["top", "bottom", "left", "right", "center", "top left", "top right", "bottom left", "bottom right", "bottom span-right"].includes(value)) return null;
    return [{ prop: "positionArea", value: `"${value}"`, imports: [] }];
  }
  m = token.match(/^rounded-(.+)$/);
  if (m !== null) {
    if (["sm", "md", "lg", "full", "none"].includes(m[1]!)) {
      if (m[1] === "none") return [{ prop: "borderRadius", value: `0`, imports: [] }];
      imports.add("tokens");
      return [{ prop: "borderRadius", value: `tokens.radius.${m[1]}`, imports: ["tokens"] }];
    }
    return null;
  }
  m = token.match(/^shadow-(sm|md|lg)$/);
  if (m !== null) {
    imports.add("tokens");
    return [{ prop: "boxShadow", value: `tokens.shadow.${m[1]}`, imports: ["tokens"] }];
  }
  if (token === "shadow-none") return [{ prop: "boxShadow", value: `"none"`, imports: [] }];
  m = token.match(/^opacity-(\d+)$/);
  if (m !== null) return [{ prop: "opacity", value: `${Number(m[1]) / 100}`, imports: [] }];
  m = token.match(/^z-(\d+)$/);
  if (m !== null) return [{ prop: "zIndex", value: m[1]!, imports: [] }];
  m = token.match(/^z-(base|dropdown|modal|toast)$/);
  if (m !== null) {
    imports.add("tokens");
    return [{ prop: "zIndex", value: `tokens.z_index.${m[1]}`, imports: ["tokens"] }];
  }
  m = token.match(/^order-(\d+)$/);
  if (m !== null) return [{ prop: "order", value: m[1]!, imports: [] }];
  if (token === "order-first") return [{ prop: "order", value: `"first"`, imports: [] }];
  if (token === "order-last") return [{ prop: "order", value: `"last"`, imports: [] }];
  m = token.match(/^grid-cols-(\d+)$/);
  if (m !== null) return [{ prop: "gridTemplateColumns", value: m[1]!, imports: [] }];
  m = token.match(/^grid-rows-(\d+)$/);
  if (m !== null) return [{ prop: "gridTemplateRows", value: m[1]!, imports: [] }];
  m = token.match(/^grid-cols-\[(.+)\]$/);
  if (m !== null) {
    const tracks: string[] = [];
    for (const part of m[1]!.split("_")) {
      if (part === "auto") tracks.push(`"auto"`);
      else if (/^\d+$/.test(part)) tracks.push(part);
      else {
        const fr = part.match(/^(\d+)fr$/);
        if (fr !== null) {
          tracks.push(fr[1]!);
          continue;
        }
        const r = part.match(/^(-?[\d.]+)rem$/);
        if (r === null) return null;
        imports.add("rem");
        tracks.push(`rem(${r[1]})`);
      }
    }
    return [{ prop: "gridTemplateColumns", value: `[${tracks.join(", ")}]`, imports: [...imports] }];
  }
  m = token.match(/^col-span-(\d+)$/);
  if (m !== null) return [{ prop: "gridColumn", value: `"span ${m[1]}"`, imports: [] }];
  m = token.match(/^row-span-(\d+)$/);
  if (m !== null) return [{ prop: "gridRow", value: `"span ${m[1]}"`, imports: [] }];
  m = token.match(/^col-start-(\d+)$/);
  if (m !== null) return [{ prop: "gridColumn", value: m[1]!, imports: [] }];
  m = token.match(/^row-start-(\d+)$/);
  if (m !== null) return [{ prop: "gridRow", value: m[1]!, imports: [] }];
  m = token.match(/^scale-(\d+)$/);
  if (m !== null) return [{ prop: "scale", value: `${Number(m[1]) / 100}`, imports: [] }];
  m = token.match(/^scale-([xy])-(\d+)$/);
  if (m !== null) {
    const v = Number(m[2]) / 100;
    return [{ prop: "scale", value: m[1] === "x" ? `scale(${v}, 1)` : `scale(1, ${v})`, imports: ["scale"] }];
  }
  m = token.match(/^(-?)rotate-(\d+)$/);
  if (m !== null) return [{ prop: "rotate", value: `${m[1] === "-" ? "-" : ""}${m[2]}`, imports: [] }];
  m = token.match(/^(-?)translate-([xy])-(.+)$/);
  if (m !== null) {
    const axis = translateAxis(m[3]!, imports);
    if (axis === null) return null;
    const fn = m[2] === "x" ? "translateX" : "translateY";
    imports.add(fn);
    return [{ prop: "translate", value: `${fn}(${m[1] === "-" ? negateValue(axis, imports) ?? axis : axis})`, imports: [...imports] }];
  }
  m = token.match(/^(-?)translate-(.+)$/);
  if (m !== null) {
    const axis = translateAxis(m[2]!, imports);
    if (axis === null) return null;
    imports.add("translate");
    const signed = m[1] === "-" ? negateValue(axis, imports) ?? axis : axis;
    return [{ prop: "translate", value: `translate(${signed}, ${signed})`, imports: [...imports] }];
  }
  m = token.match(/^border-([trblse])(?:-(\d+))?$/);
  if (m !== null) {
    const side = { t: "borderTopWidth", r: "borderRightWidth", b: "borderBottomWidth", l: "borderLeftWidth", s: "borderInlineStartWidth", e: "borderInlineEndWidth" }[m[1]!]!;
    return borderTriple(side, m[2], imports);
  }
  if (token === "border") return borderTriple("borderWidth", undefined, imports);
  m = token.match(/^border-(\d+)$/);
  if (m !== null) return borderTriple("borderWidth", m[1], imports);
  if (token.startsWith("border-") && BORDER_STYLES.has(token.slice(7))) {
    return [{ prop: "borderStyle", value: `"${token.slice(7)}"`, imports: [] }];
  }
  if (token.startsWith("border-")) {
    const name = token.slice(7);
    if (TRANSPARENT.has(name)) {
      return [{ prop: "borderColor", value: `"${name}"`, imports: [] }];
    }
    const ref = colorRef("color", name) ?? colorRef("color", `border_${name.replace(/-/g, "_")}`);
    if (ref !== null) {
      imports.add("tokens");
      return [{ prop: "borderColor", value: ref.expr, imports: ["tokens"] }];
    }
    return null;
  }
  m = token.match(/^outline-(solid|dashed|dotted)$/);
  if (m !== null) return [{ prop: "outlineStyle", value: `"${m[1]}"`, imports: [] }];
  for (const [prefix, prop, subtree] of [["bg-", "backgroundColor", "color"], ["text-", "color", "color"], ["fill-", "fill", "color"], ["stroke-", "stroke", "color"], ["outline-", "outlineColor", "color"], ["decoration-", "textDecorationColor", "color"]] as const) {
    if (!token.startsWith(prefix)) continue;
    const name = token.slice(prefix.length);
    if (prefix === "outline-" && name === "none") {
      return [
        { prop: "outlineWidth", value: `tokens.focus.width`, imports: ["tokens"] },
        { prop: "outlineStyle", value: `"solid"`, imports: [] },
        { prop: "outlineColor", value: `"transparent"`, imports: [] },
      ];
    }
    if (TRANSPARENT.has(name)) {
      if (prefix === "fill-" || prefix === "stroke-") return null;
      return [{ prop, value: `"${name}"`, imports: [] }];
    }
    const ref = colorRef(subtree, name) ?? (prefix === "text-" ? colorRef(subtree, `text_${name.replace(/-/g, "_")}`) : null);
    if (ref === null) return null;
    imports.add("tokens");
    return [{ prop, value: ref.expr, imports: ["tokens"] }];
  }
  m = token.match(/^outline-offset-(\d+)$/);
  if (m !== null) {
    if (!SPACING.has(m[1]!)) return null;
    imports.add("tokens");
    return [{ prop: "outlineOffset", value: `tokens.spacing[${m[1]}]`, imports: ["tokens"] }];
  }
  return null;
}

function borderTriple(widthProp: string, width: string | undefined, imports: Set<string>): Decl[] | null {
  let widthExpr: string;
  if (width === undefined) {
    imports.add("tokens");
    widthExpr = "tokens.border.width";
  } else if (width === "0") {
    widthExpr = "0";
  } else {
    const known = BORDER_WIDTHS[width];
    if (known === undefined) return null;
    imports.add("tokens");
    widthExpr = known;
  }
  imports.add("tokens");
  return [
    { prop: widthProp, value: widthExpr, imports: ["tokens"] },
    { prop: "borderStyle", value: `"solid"`, imports: [] },
    { prop: "borderColor", value: `tokens.color.border`, imports: ["tokens"] },
  ];
}

function singleProp(prop: string, step: string, imports: Set<string>): Decl[] | null {
  if (step.startsWith("-")) {
    const inner = step.slice(1);
    if (inner === "0") return [{ prop, value: `0`, imports: [] }];
    const value = measure(inner, imports);
    if (value === null) return null;
    if (value.startsWith("tokens.")) {
      imports.add("neg");
      const ref = value;
      return [{ prop, value: `neg(${ref})`, imports: ["neg", "tokens"] }];
    }
    return null;
  }
  if (step === "auto") {
    if (!["margin", "marginInline", "marginBlock", "marginTop", "marginRight", "marginBottom", "marginLeft", "marginBlockStart", "marginBlockEnd", "marginInlineStart", "marginInlineEnd", "inset", "insetInline", "insetBlock", "top", "left", "bottom", "right", "width", "height", "maxWidth", "minWidth", "flex"].includes(prop)) return null;
    return [{ prop, value: `"auto"`, imports: [] }];
  }
  const bracket = step.match(/^\[(.+)\]$/);
  if (bracket !== null) {
    const value = arbitrary(bracket[1]!, imports);
    if (value === null) return null;
    return [{ prop, value, imports: [...imports] }];
  }
  const value = measure(step, imports);
  if (value === null) return null;
  return [{ prop, value, imports: [...imports] }];
}

function translateAxis(step: string, imports: Set<string>): string | null {
  if (/^\d+\/\d+$/.test(step)) {
    const [a, b] = step.split("/").map(Number);
    imports.add("pct");
    return `pct(${(a! / b!) * 100})`;
  }
  const pct = step.match(/^(-?[\d.]+)%$/);
  if (pct !== null) {
    imports.add("pct");
    return `pct(${pct[1]})`;
  }
  if (SPACING.has(step)) {
    imports.add("tokens");
    return `tokens.spacing[${step}]`;
  }
  if (step === "full") {
    imports.add("pct");
    return `pct(100)`;
  }
  const px = step.match(/^(-?[\d.]+)px$/);
  if (px !== null) return px[1]!;
  if (/^\d+$/.test(step)) return step;
  return null;
}

/** Negate a value expression: tokens via neg(), numbers by sign, zero stays. */
function negateValue(expr: string, imports: Set<string>): string | null {
  if (expr === "0") return "0";
  const pct = expr.match(/^pct\((-?[\d.]+)\)$/);
  if (pct !== null) return `pct(${-Number(pct[1])})`;
  if (expr.startsWith("tokens.")) {
    imports.add("neg");
    return `neg(${expr})`;
  }
  if (/^-?[\d.]+$/.test(expr)) return expr.startsWith("-") ? expr.slice(1) : `-${expr}`;
  return null;
}

export function emitClassString(input: string): EmitOut {
  const kept: string[] = [];
  let swapped = false;
  const base: Decl[] = [];
  const states: Record<string, Decl[]> = {};
  const imports = new Set<string>();
  const ring: Record<string, RingAcc> = {};
  const tokensOf = [...input.split(/\s+/).filter(Boolean)];
  if (tokensOf.includes("snap-mandatory")) {
    const axis = tokensOf.find((t) => t === "snap-x" || t === "snap-y" || t === "snap-both");
    if (axis === undefined) return { skip: "snap-mandatory" };
    tokensOf.splice(tokensOf.indexOf("snap-mandatory"), 1);
    tokensOf.splice(tokensOf.indexOf(axis), 1, `${axis}-mandatory`);
  }
  for (const token of tokensOf) {
    const swap = SWAP[token];
    if (swap !== undefined) {
      kept.push(swap);
      swapped = true;
      continue;
    }
    if (KEEP_EXACT.has(token) || KEEP_PREFIX.some((p) => token.startsWith(p))) {
      kept.push(token);
      continue;
    }
    let state: string | null = null;
    let base_token = token;
    const colon = token.indexOf(":");
    if (colon > 0) {
      const prefix = token.slice(0, colon);
      if (prefix === "not-last") {
        if (token !== "not-last:flex-1") return { skip: token };
        base.push({ prop: "flex", value: `1`, imports: [] });
        (states["last"] ??= []).push({ prop: "flex", value: `"none"`, imports: [] });
        continue;
      }
      const mapped = STATE_MAP[prefix];
      if (mapped === undefined) return { skip: token };
      state = mapped;
      base_token = token.slice(colon + 1);
    }
    if (base_token === "ring-0") return { skip: token };
    if (base_token === "row-list") return { skip: token };
    const ringWidth = base_token.match(/^ring-(\d+)$/);
    if (ringWidth !== null) {
      const key = state ?? "";
      const acc = ring[key] ?? { width: null, color: null };
      acc.width = Number(ringWidth[1]);
      ring[key] = acc;
      continue;
    }
    if (base_token.startsWith("ring-")) {
      const ref = colorRef("color", base_token.slice(5));
      if (ref === null) return { skip: token };
      const key = state ?? "";
      const acc = ring[key] ?? { width: null, color: null };
      acc.color = ref.expr;
      ring[key] = acc;
      imports.add("tokens");
      continue;
    }
    const decls = mapPlain(base_token, imports);
    if (decls === null) return { skip: token };
    if (state === null) base.push(...decls);
    else (states[state] ??= []).push(...decls);
  }
  for (const [key, acc] of Object.entries(ring)) {
    if (acc.width === null || acc.color === null) {
      const missing = acc.width === null ? "ring color without width" : "ring width without color";
      return { skip: missing };
    }
    imports.add("outset");
    imports.add("tokens");
    imports.add("ui");
    const decl: Decl = {
      prop: "boxShadow",
      value: `outset(0, 0, 0, ${acc.width}, ${acc.color})`,
      imports: ["outset", "tokens"],
    };
    if (key === "") base.push(decl);
    else (states[key] ??= []).push(decl);
  }
  if (base.length === 0 && Object.keys(states).length === 0) {
    if (!swapped) return { keep: true };
    return { keep: kept.join(" ") };
  }
  const parts: string[] = [];
  for (const d of base) {
    parts.push(`${d.prop}: ${d.value}`);
    for (const i of d.imports) imports.add(i);
  }
  for (const [state, decls] of Object.entries(states)) {
    const inner = decls
      .map((d) => {
        for (const i of d.imports) imports.add(i);
        return `${d.prop}: ${d.value}`;
      })
      .join(", ");
    parts.push(`states: { ${state}: { ${inner} } }`);
  }
  imports.add("ui");
  const call = `ui({ ${parts.join(", ")} })`;
  const js = kept.length === 0 ? call : `\`${[...kept, `\${${call}}`].join(" ")}\``;
  return { js, imports: [...imports].sort() };
}

/* ──────────────────────────────────────────────────────────────────────────
 * FILES.
 * ────────────────────────────────────────────────────────────────────────── */

interface Edit {
  readonly start: number;
  readonly end: number;
  readonly text: string;
}

/** Bag keys whose string values are data, never classes. Style states map; everything else camelCase is a CssProp. */
const DATA_KEYS = new Set([
  "action", "type", "stage", "channel", "value", "path", "axis", "handle",
  "handleHorizontal", "handleVertical", "rect", "circle", "overValue", "underValue",
  "branch", "leaf", "minW", "needle", "diameter", "column", "direction",
]);

/** Top-level class strings in an expression: bag values under style keys, never data or ui() internals. */
function stringSpans(expr: string, base: number): { start: number; end: number; body: string }[] {
  const out: { start: number; end: number; body: string }[] = [];
  let depth = 0;
  let key: string | null = null;
  let i = 0;
  const readKey = (at: number): string | null => {
    const m = /^[A-Za-z_$][\w$]*/.exec(expr.slice(at));
    if (m === null) return null;
    let j = at + m[0].length;
    while (j < expr.length && /\s/.test(expr[j]!)) j++;
    return expr[j] === ":" ? m[0] : null;
  };
  while (i < expr.length) {
    const ch = expr[i]!;
    if (ch === "\"") {
      let j = i + 1;
      let body = "";
      while (j < expr.length && expr[j] !== "\"") {
        if (expr[j] === "\\" && j + 1 < expr.length) {
          body += expr.slice(j, j + 2);
          j += 2;
        } else {
          body += expr[j]!;
          j++;
        }
      }
      if (j < expr.length && depth === 2 && key !== null && !DATA_KEYS.has(key)) {
        if (/^[A-Za-z0-9_]+$/.test(body) && isCssProp(key)) continue;
        out.push({ start: base + i, end: base + j + 1, body });
      }
      i = j + 1;
      continue;
    }
    if (ch === "{") {
      depth++;
      if (depth === 2) key = null;
      i++;
      continue;
    }
    if (ch === "(" || ch === "[") {
      depth++;
      i++;
      continue;
    }
    if (ch === "}" || ch === ")" || ch === "]") {
      depth--;
      i++;
      continue;
    }
    if (depth === 2 && /[A-Za-z_$]/.test(ch)) {
      const found = readKey(i);
      if (found !== null) {
        key = found;
        i += found.length;
        continue;
      }
    }
    i++;
  }
  return out;
}

/** A class string rewritten: ui() call, template, kept literal, or skip. */
function rewriteString(body: string): { text: string; imports: string[] } | { keep: string } | { skip: string } {
  const out = emitClassString(body);
  if ("skip" in out) return { skip: out.skip };
  if ("keep" in out) {
    if (out.keep === true) return { keep: body };
    return { keep: out.keep };
  }
  return { text: out.js, imports: out.imports };
}

export function convertFile(source: string): { text: string; skipped: string[] } | { skipped: string[] } {
  const noScript = source
    .replace(/<!--[\s\S]*?-->/g, (m) => " ".repeat(m.length))
    .replace(/<script(\s[^>]*)?>[\s\S]*?<\/script\s*>/g, (m) => " ".repeat(m.length));
  let ir: ReturnType<typeof parse>;
  try {
    ir = parse(noScript);
  } catch {
    return { skipped: ["unparseable markup"] };
  }
  const edits: Edit[] = [];
  const skipped: string[] = [];
  const imports = new Set<string>();
  const visit = (nodes: readonly Node[]): void => {
    for (const node of nodes) {
      if (node.kind === "element") {
        for (const attr of node.attrs) {
          if (attr.name !== "class" && attr.name !== "className") continue;
          if (attr.value.kind !== "static") continue;
          const body = attr.value.value;
          if (body.trim() === "") continue;
          const rewritten = rewriteString(body);
          if ("skip" in rewritten) {
            skipped.push(rewritten.skip);
            continue;
          }
          const raw = source.slice(attr.span.start, attr.span.end);
          const quote = raw.includes(`"`) ? `"` : `'`;
          const open = source.indexOf(quote, attr.span.start);
          const close = source.lastIndexOf(quote, attr.span.end - 1);
          if (open < 0 || close <= open) {
            skipped.push("unreadable class attribute");
            continue;
          }
          if ("keep" in rewritten) {
            if (rewritten.keep !== body) {
              edits.push({ start: open + 1, end: close, text: rewritten.keep });
            }
            continue;
          }
          for (const i of rewritten.imports) imports.add(i);
          edits.push({ start: open, end: close + 1, text: `{${rewritten.text}}` });
        }
        for (const spread of node.spreads) {
          const base = source.indexOf(spread.expr, spread.span.start);
          if (base < 0 || base >= spread.span.end) {
            skipped.push("unreadable spread");
            continue;
          }
          for (const span of stringSpans(spread.expr, base)) {
            if (span.body.trim() === "") continue;
            const rewritten = rewriteString(span.body);
            if ("skip" in rewritten) {
              skipped.push(rewritten.skip);
              continue;
            }
            if ("keep" in rewritten) {
              if (rewritten.keep !== span.body) {
                edits.push({ start: span.start, end: span.end, text: `"${rewritten.keep}"` });
              }
              continue;
            }
            for (const i of rewritten.imports) imports.add(i);
            edits.push({ start: span.start, end: span.end, text: rewritten.text });
          }
        }
        visit(node.children);
      } else if (node.kind === "for") {
        visit(node.body);
      }
    }
  };
  visit(ir.nodes);
  if (skipped.length > 0) return { skipped: [...new Set(skipped)] };
  if (edits.length === 0) return { text: source, skipped: [] };
  if (imports.size > 0 && !source.includes("<script")) {
    return { skipped: ["needs a script block for imports"] };
  }
  let text = source;
  for (const edit of edits.sort((a, b) => b.start - a.start)) {
    text = text.slice(0, edit.start) + edit.text + text.slice(edit.end);
  }
  if (imports.size > 0) {
    const need = (name: string): boolean => imports.has(name);
    const values: string[] = [];
    for (const name of ["animate", "blur", "ch", "cx", "em", "insetShadow", "neg", "outset", "pct", "polygon", "rem", "scale", "side", "translate", "translateX", "translateY", "v", "vh", "vw"]) {
      if (need(name)) values.push(name);
    }
    if (need("ui")) values.push("ui");
    const lines: string[] = [];
    if (values.length > 0) lines.push(`import { ${values.join(", ")} } from "@spinjs/spinnaret/runtime";`);
    if (need("tokens")) lines.push(`import { tokens } from "@spinjs/theme/tokens";`);
    text = text.replace(/<script(\s[^>]*)?>\n/, (m) => `${m}${lines.join("\n")}\n`);
  }
  return { text, skipped: [] };
}

if (import.meta.main) {
  const args = process.argv.slice(2);
  const write = args.includes("--write");
  const roots = args.filter((a) => a !== "--write");
  if (roots.length === 0) {
    console.error("usage: bun scripts/spin-codemod.ts [--write] <paths...>");
    process.exit(2);
  }
  const { readdirSync, statSync } = await import("node:fs");
  const { join } = await import("node:path");
  const files: string[] = [];
  const walk = (p: string): void => {
    const st = statSync(p);
    if (st.isDirectory()) {
      for (const e of readdirSync(p)) walk(join(p, e));
    } else if (p.endsWith(".spin")) {
      files.push(p);
    }
  };
  for (const root of roots) walk(root);
  let converted = 0;
  const skipReasons = new Map<string, number>();
  for (const path of files.sort()) {
    const source = readFileSync(path, "utf8");
    const out = convertFile(source);
    if (out.skipped.length > 0) {
      for (const s of out.skipped) skipReasons.set(s, (skipReasons.get(s) ?? 0) + 1);
      console.log(`SKIP ${path}: ${out.skipped.join("; ")}`);
    } else if ("text" in out && out.text !== source) {
      converted++;
      console.log(`CONVERT ${path}`);
      if (write) writeFileSync(path, out.text);
    }
  }
  console.log(`\n${converted}/${files.length} convertible`);
  for (const [reason, count] of [...skipReasons.entries()].sort((a, b) => b[1] - a[1]).slice(0, 20)) {
    console.log(`  ${count}x ${reason}`);
  }
}
