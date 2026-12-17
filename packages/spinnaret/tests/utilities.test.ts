import { test } from "bun:test";
import assert, { deepStrictEqual } from "node:assert/strict";
import { parseSync } from "oxc-parser";
import { readValue, setParseSync, type Oxc } from "../src/usage.ts";

setParseSync(parseSync);
import {
  compileUtilities,
  escapeClassName,
  flattenUiProps,
  serializeValue,
  stableStringify,
  ui,
  utilityClassName,
  type UiProps,
  type UtilityDecl,
} from "../src/utilities.ts";
import { inset, mix, pct, side, text, translate, v } from "../src/values.ts";
import { tokens } from "@spinjs/theme/tokens";
import { accessorMap, minimalLanguage, parseTokens } from "@spinjs/theme";
import type { StyleValue } from "../src/schema.ts";

const treeOf = (): Map<string, string> => {
  const parsed = parseTokens(minimalLanguage);
  if (!parsed.ok) throw new Error("minimal must parse");
  return accessorMap(parsed.tree);
};
const ACCESSORS = treeOf();
const resolve = (segments: string[]): string | null => ACCESSORS.get(segments.join(".")) ?? null;

const expr = (code: string): Oxc => {
  const ast = parseSync("t.ts", `const x = ${code};`) as unknown as Oxc;
  const program = ast.program as Oxc;
  const body = program.body as Oxc[];
  const decl = body[0]!.declarations as Oxc[];
  return decl[0]!.init as Oxc;
};

const BREAKPOINTS = { sm: "40rem", lg: "64rem" };
const exists = (_path: string): boolean => true;

test("flattenUiProps splits flat, responsive, and state entries", () => {
  const { decls, rejected } = flattenUiProps(
    {
      display: "flex",
      gap: { base: tokens.spacing[4], sm: tokens.spacing[2] },
      states: { hover: { display: "block" } },
    } as Record<string, unknown>,
    (value) => value as StyleValue,
  );
  deepStrictEqual(rejected, []);
  deepStrictEqual(decls, [
    { prop: "display", value: "flex" },
    { prop: "gap", value: { token: "spacing.4" } },
    { prop: "gap", value: { token: "spacing.2" }, breakpoint: "sm" },
    { prop: "display", value: "block", state: "hover" },
  ]);
});

test("flattenUiProps reads autoFill/autoFit as values, not responsive maps", () => {
  const { decls, rejected } = flattenUiProps(
    {
      gridTemplateColumns: { autoFill: { rem: 5.75 } },
      gridTemplateRows: { autoFit: { token: "spacing.4" } },
    } as Record<string, unknown>,
    (value) => value as StyleValue,
  );
  deepStrictEqual(rejected, []);
  deepStrictEqual(decls, [
    { prop: "gridTemplateColumns", value: { autoFill: { rem: 5.75 } } },
    { prop: "gridTemplateRows", value: { autoFit: { token: "spacing.4" } } },
  ]);
});

test("ui() emits content declarations for pseudo-element states", () => {
  assert.equal(ui({ states: { before: { content: text("*") } } }), "u-before:content_text(*)");
  const pseudoStates: UiProps = {
    states: {
      before: { content: text("*") },
      after: { content: text("after") },
      marker: { content: text("• ") },
      selection: { content: text("") },
    },
  };
  void pseudoStates;
  // @ts-expect-error content is not accepted at the top level of ui()
  const topLevel: UiProps = { content: text("*") };
  void topLevel;
  // @ts-expect-error content is accepted only in pseudo-element states
  const hover: UiProps = { states: { hover: { content: text("*") } } };
  void hover;
});

test("flattenUiProps rejects nest, vars, and unreadable values", () => {
  const { decls, rejected } = flattenUiProps(
    { display: "flex", nest: { "& b": {} }, vars: {}, gap: undefined },
    (value) => (value === undefined ? null : (value as StyleValue)),
  );
  deepStrictEqual(decls, [{ prop: "display", value: "flex" }]);
  deepStrictEqual(rejected, ["nest", "vars", "gap"]);
});

test("runtime values and extracted values canonicalize identically", () => {
  const pairs: [StyleValue, string][] = [
    [tokens.color.primary, `tokens.color.primary`],
    [tokens.color.text_muted, `tokens.color.text_muted`],
    [tokens.spacing[4], `tokens.spacing[4]`],
    [
      mix(tokens.color.primary, tokens.color.text, 50),
      `mix(tokens.color.primary, tokens.color.text, 50)`,
    ],
    [
      mix(tokens.color.surface, "transparent", 40),
      `mix(tokens.color.surface, "transparent", 40)`,
    ],
    [
      side(tokens.border.width, "solid", tokens.color.border),
      `side(tokens.border.width, "solid", tokens.color.border)`,
    ],
    [translate(0, tokens.spacing[2]), `translate(0, tokens.spacing[2])`],
    [pct(50), `pct(50)`],
  ];
  for (const [live, source] of pairs) {
    deepStrictEqual(
      stableStringify(live),
      stableStringify(readValue(expr(source), new Map(), new Set(), resolve)),
      source,
    );
  }
});

test("utilityClassName derives readable conditions-first names", () => {
  deepStrictEqual(utilityClassName({ prop: "display", value: "flex" }), "u-display_flex");
  deepStrictEqual(
    utilityClassName({ prop: "display", value: "flex", state: "hover" }),
    "u-hover:display_flex",
  );
  deepStrictEqual(
    utilityClassName({ prop: "display", value: "flex", breakpoint: "sm" }),
    "u-sm:display_flex",
  );
  deepStrictEqual(
    utilityClassName({ prop: "display", value: "flex", state: "hover", breakpoint: "sm" }),
    "u-sm:hover:display_flex",
  );
  deepStrictEqual(
    utilityClassName({ prop: "backgroundColor", value: { token: "color.primary" } }),
    "u-backgroundColor_color.primary",
  );
  deepStrictEqual(utilityClassName({ prop: "opacity", value: 0.5 }), "u-opacity_0.5");
  deepStrictEqual(
    utilityClassName({ prop: "display", value: "flex" }),
    utilityClassName({ prop: "display", value: "flex" }),
    "stable",
  );
});

test("serializeValue spells inputs distinctly", () => {
  deepStrictEqual(serializeValue({ token: "color.primary" }), "color.primary");
  deepStrictEqual(serializeValue("flex"), "flex");
  deepStrictEqual(serializeValue(0), "0");
  deepStrictEqual(serializeValue(pct(50)), "pct(50)");
  deepStrictEqual(
    serializeValue(mix(tokens.color.primary, tokens.color.text, 50)),
    "mix(color.primary,color.text,50)",
  );
  deepStrictEqual(
    serializeValue(mix(tokens.color.primary, "transparent", 40)),
    "mix(color.primary,transparent,40)",
  );
  // A raw spelling and a constructed twin never share a name.
  assert.notEqual(serializeValue(50), serializeValue(pct(50)));
  // Spaces and quotes encode: the name stays one attribute-safe token.
  deepStrictEqual(serializeValue("span 2"), "span~_2");
  deepStrictEqual(serializeValue(v("--panel-width")), "v(--panel-width)");
  deepStrictEqual(
    serializeValue(v("--panel-width", tokens.spacing[4])),
    "v(--panel-width,spacing.4)",
  );
  deepStrictEqual(serializeValue(inset(pct(50)) as never), "inset(pct(50))");
});

test("space and underscore twins stay distinct", () => {
  assert.notEqual(
    utilityClassName({ prop: "fontFamily", value: "a b" }),
    utilityClassName({ prop: "fontFamily", value: "a_b" }),
  );
});

test("escapeClassName escapes selector-hostile characters only", () => {
  deepStrictEqual(escapeClassName("u-display_flex"), "u-display_flex");
  deepStrictEqual(escapeClassName("u-hover:color_red"), "u-hover\\:color_red");
  deepStrictEqual(escapeClassName("u-width_pct(50)"), "u-width_pct\\(50\\)");
  deepStrictEqual(escapeClassName("u-x_span~_2"), "u-x_span\\~_2");
});

test("ui() joins one class per declaration, throws on rejected shapes", () => {
  const two = ui({ display: "flex", gap: tokens.spacing[4] });
  deepStrictEqual(two.split(" ").length, 2);
  deepStrictEqual(ui({ display: "flex" }), ui({ display: "flex" }));
  assert.throws(() => ui({ nest: { "& b": {} } } as never), /not utility-shaped/);
});

test("compileUtilities dedupes identical declarations across calls", () => {
  const decls: UtilityDecl[] = [
    { prop: "display", value: "flex" },
    { prop: "gap", value: { token: "spacing.4" } },
    { prop: "display", value: "flex" },
  ];
  const out = compileUtilities(decls, BREAKPOINTS, exists, []);
  deepStrictEqual(out.diagnostics, []);
  const cls = utilityClassName({ prop: "display", value: "flex" });
  deepStrictEqual(out.css.split(`.${escapeClassName(cls)}{`).length - 1, 1, "one rule");
  assert.ok(out.css.includes("@layer utilities{"), "layered");
});

test("compileUtilities orders base, state, then breakpoint, then property", () => {
  const decls: UtilityDecl[] = [
    { prop: "color", value: { token: "color.primary" }, state: "hover" },
    { prop: "display", value: "flex", breakpoint: "sm" },
    { prop: "display", value: "block" },
  ];
  const out = compileUtilities(decls, BREAKPOINTS, exists, []);
  deepStrictEqual(out.diagnostics, []);
  const baseAt = out.css.indexOf("display:block");
  const hoverAt = out.css.indexOf(":hover");
  const smAt = out.css.indexOf("@media(min-width:40rem)");
  assert.ok(baseAt >= 0 && hoverAt > baseAt && smAt > hoverAt, "base, state, breakpoint");
  assert.ok(out.css.includes("@media(hover:hover)"), "hover gated");
});

test("compileUtilities emits group states as ancestor-prefixed selectors", () => {
  const decls: UtilityDecl[] = [
    { prop: "display", value: "flex", state: "groupHover" },
    { prop: "display", value: "grid", state: "groupFocus" },
  ];
  const out = compileUtilities(decls, BREAKPOINTS, exists, []);
  deepStrictEqual(out.diagnostics, []);
  const hoverCls = utilityClassName(decls[0]!);
  const focusCls = utilityClassName(decls[1]!);
  assert.ok(
    out.css.includes(`.group:hover .${escapeClassName(hoverCls)}{display:flex}`),
    "group hover prefix",
  );
  assert.ok(
    out.css.includes(`.group:focus-visible .${escapeClassName(focusCls)}{display:grid}`),
    "group focus prefix",
  );
});

test("compileUtilities emits positional states as suffix selectors", () => {
  const decls: UtilityDecl[] = [
    { prop: "display", value: "flex", state: "first" },
    { prop: "display", value: "grid", state: "last" },
  ];
  const out = compileUtilities(decls, BREAKPOINTS, exists, []);
  deepStrictEqual(out.diagnostics, []);
  const firstCls = utilityClassName(decls[0]!);
  const lastCls = utilityClassName(decls[1]!);
  assert.ok(
    out.css.includes(`.${escapeClassName(firstCls)}:first-child{display:flex}`),
    "first suffix",
  );
  assert.ok(
    out.css.includes(`.${escapeClassName(lastCls)}:last-child{display:grid}`),
    "last suffix",
  );
});

test("compileUtilities orders structural states before interactive ones", () => {
  const decls: UtilityDecl[] = [
    { prop: "display", value: "flex", state: "hover" },
    { prop: "display", value: "block", state: "first" },
    { prop: "display", value: "grid", state: "groupHover" },
  ];
  const out = compileUtilities(decls, BREAKPOINTS, exists, []);
  deepStrictEqual(out.diagnostics, []);
  const firstAt = out.css.indexOf(":first-child");
  const hoverAt = out.css.indexOf(":hover");
  const groupAt = out.css.indexOf(".group:hover");
  assert.ok(firstAt >= 0 && hoverAt > firstAt && groupAt > hoverAt, "first, hover, group order");
});

test("textOverflow emits clip and ellipsis", () => {
  const out = compileUtilities(
    [
      { prop: "textOverflow", value: "ellipsis" },
      { prop: "textOverflow", value: "clip" },
    ],
    BREAKPOINTS,
    exists,
    [],
  );
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("text-overflow:ellipsis"), "ellipsis emits");
  assert.ok(out.css.includes("text-overflow:clip"), "clip emits");
});

test("order emits numbers as-is and first/last keywords", () => {
  const out = compileUtilities(
    [
      { prop: "order", value: 1 },
      { prop: "order", value: "first" },
      { prop: "order", value: "last" },
    ],
    BREAKPOINTS,
    exists,
    [],
  );
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("order:1}"), "number as-is");
  assert.ok(out.css.includes("order:-9999"), "first maps");
  assert.ok(out.css.includes("order:9999"), "last maps");
});

test("gridColumn and gridRow accept span strings", () => {
  const out = compileUtilities(
    [
      { prop: "gridColumn", value: "span 2" },
      { prop: "gridRow", value: "span 3" },
    ],
    BREAKPOINTS,
    exists,
    [],
  );
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("grid-column:span 2"), "column spans");
  assert.ok(out.css.includes("grid-row:span 3"), "row spans");
});

test("grid span rejects non-span strings with the fix", () => {
  const out = compileUtilities([{ prop: "gridColumn", value: "span x" }], BREAKPOINTS, exists, []);
  deepStrictEqual(out.diagnostics.length, 1);
  deepStrictEqual(out.diagnostics[0]!.code, "raw-value");
  assert.ok(out.diagnostics[0]!.fix.includes("span 2"), "fix names the form");
});

test("placeItems mirrors the alignItems keyword set", () => {
  const out = compileUtilities(
    [
      { prop: "placeItems", value: "center" },
      { prop: "placeItems", value: "start" },
    ],
    BREAKPOINTS,
    exists,
    [],
  );
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("place-items:center"), "center emits");
  assert.ok(out.css.includes("place-items:flex-start"), "start maps");
});

test("writingMode emits the closed keyword set", () => {
  const out = compileUtilities(
    [
      { prop: "writingMode", value: "vertical-lr" },
      { prop: "writingMode", value: "vertical-rl" },
      { prop: "writingMode", value: "horizontal-tb" },
    ],
    BREAKPOINTS,
    exists,
    [],
  );
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("writing-mode:vertical-lr"), "vertical-lr emits");
  assert.ok(out.css.includes("writing-mode:vertical-rl"), "vertical-rl emits");
  assert.ok(out.css.includes("writing-mode:horizontal-tb"), "horizontal-tb emits");
});

test("scrollbarWidth emits auto and thin", () => {
  const out = compileUtilities(
    [
      { prop: "scrollbarWidth", value: "thin" },
      { prop: "scrollbarWidth", value: "auto" },
    ],
    BREAKPOINTS,
    exists,
    [],
  );
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("scrollbar-width:thin"), "thin emits");
  assert.ok(out.css.includes("scrollbar-width:auto"), "auto emits");
});

test("fontStyle emits normal and italic", () => {
  const out = compileUtilities(
    [
      { prop: "fontStyle", value: "italic" },
      { prop: "fontStyle", value: "normal" },
    ],
    BREAKPOINTS,
    exists,
    [],
  );
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("font-style:italic"), "italic emits");
  assert.ok(out.css.includes("font-style:normal"), "normal emits");
});

test("flexShrink emits numbers and flex extends keywords and integers", () => {
  const out = compileUtilities(
    [
      { prop: "flexShrink", value: 0 },
      { prop: "flex", value: "auto" },
      { prop: "flex", value: "initial" },
      { prop: "flex", value: 1 },
      { prop: "flex", value: 2 },
    ],
    BREAKPOINTS,
    exists,
    [],
  );
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("flex-shrink:0"), "shrink emits");
  assert.ok(out.css.includes("flex:auto"), "auto emits");
  assert.ok(out.css.includes("flex:initial"), "initial emits");
  assert.ok(out.css.includes("flex:1 1 0%"), "one expands");
  assert.ok(out.css.includes("flex:2 1 0%"), "two expands");
});

test("alignContent maps the justify keyword set", () => {
  const out = compileUtilities(
    [
      { prop: "alignContent", value: "between" },
      { prop: "alignContent", value: "start" },
      { prop: "alignContent", value: "stretch" },
    ],
    BREAKPOINTS,
    exists,
    [],
  );
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("align-content:space-between"), "between maps");
  assert.ok(out.css.includes("align-content:flex-start"), "start maps");
  assert.ok(out.css.includes("align-content:stretch"), "stretch emits");
});

test("scrollMargin and scrollMarginTop take tokens and numbers", () => {
  const out = compileUtilities(
    [
      { prop: "scrollMargin", value: tokens.spacing[4] },
      { prop: "scrollMarginTop", value: 8 },
    ],
    BREAKPOINTS,
    exists,
    [],
  );
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("scroll-margin:var(--spacing-4)"), "token lowers");
  assert.ok(out.css.includes("scroll-margin-top:8px"), "number lowers");
});

test("gridAutoFlow maps compound directions", () => {
  const out = compileUtilities(
    [
      { prop: "gridAutoFlow", value: "row-dense" },
      { prop: "gridAutoFlow", value: "column" },
    ],
    BREAKPOINTS,
    exists,
    [],
  );
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("grid-auto-flow:row dense"), "compound maps");
  assert.ok(out.css.includes("grid-auto-flow:column"), "single emits");
});

test("border side widths take tokens and numbers", () => {
  const out = compileUtilities(
    [
      { prop: "borderTopWidth", value: 1 },
      { prop: "borderBottomWidth", value: tokens.border.width },
      { prop: "borderLeftWidth", value: 2 },
      { prop: "borderRightWidth", value: 0 },
      { prop: "borderInlineEndWidth", value: 1 },
    ],
    BREAKPOINTS,
    exists,
    [],
  );
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("border-top-width:1px"), "top emits");
  assert.ok(out.css.includes("border-bottom-width:var(--border-width)"), "token lowers");
  assert.ok(out.css.includes("border-left-width:2px"), "left emits");
  assert.ok(out.css.includes("border-right-width:0"), "zero emits");
  assert.ok(out.css.includes("border-inline-end-width:1px"), "logical emits");
});

test("border side styles take the borderStyle keyword set", () => {
  const out = compileUtilities(
    [
      { prop: "borderTopStyle", value: "solid" },
      { prop: "borderBottomStyle", value: "dashed" },
      { prop: "borderLeftStyle", value: "dotted" },
      { prop: "borderRightStyle", value: "none" },
    ],
    BREAKPOINTS,
    exists,
    [],
  );
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("border-top-style:solid"), "top emits");
  assert.ok(out.css.includes("border-bottom-style:dashed"), "bottom emits");
  assert.ok(out.css.includes("border-left-style:dotted"), "left emits");
  assert.ok(out.css.includes("border-right-style:none"), "right emits");
});

test("visibility gains collapse and invisible", () => {
  const out = compileUtilities(
    [
      { prop: "visibility", value: "collapse" },
      { prop: "visibility", value: "invisible" },
    ],
    BREAKPOINTS,
    exists,
    [],
  );
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("visibility:collapse"), "collapse emits");
  assert.ok(out.css.includes("visibility:hidden"), "invisible maps");
});

test("cursor gains grab and grabbing", () => {
  const out = compileUtilities(
    [
      { prop: "cursor", value: "grab" },
      { prop: "cursor", value: "grabbing" },
    ],
    BREAKPOINTS,
    exists,
    [],
  );
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("cursor:grab;") || out.css.includes("cursor:grab}"), "grab emits");
  assert.ok(out.css.includes("cursor:grabbing"), "grabbing emits");
});

test("token props accept fraction percents", () => {
  const out = compileUtilities(
    [
      { prop: "width", value: "1/3" },
      { prop: "width", value: "1/2" },
      { prop: "left", value: "2/3" },
    ],
    BREAKPOINTS,
    exists,
    [],
  );
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("width:33.3333%"), "third rounds to 4dp");
  assert.ok(out.css.includes("width:50%"), "half trims zeros");
  assert.ok(out.css.includes("left:66.6667%"), "two-thirds rounds");
});

test("zero-denominator fractions fail with the fix", () => {
  const out = compileUtilities([{ prop: "width", value: "1/0" }], BREAKPOINTS, exists, []);
  deepStrictEqual(out.diagnostics.length, 1);
  deepStrictEqual(out.diagnostics[0]!.code, "raw-value");
  assert.ok(out.diagnostics[0]!.fix.includes("1/2"), "fix names the form");
});

test("compileUtilities diagnoses unknown props, states, and breakpoints", () => {
  const out = compileUtilities(
    [
      { prop: "displey", value: "flex" },
      { prop: "display", value: "flex", state: "hovering" as never },
      { prop: "display", value: "flex", breakpoint: "xl" },
      { prop: "content", value: "x" },
    ],
    BREAKPOINTS,
    exists,
    [],
  );
  deepStrictEqual(out.diagnostics.length, 4);
  assert.ok(out.diagnostics.every((d) => d.severity === "error"));
  assert.ok(out.diagnostics[0]!.fix.includes("display"), "suggests the prop");
});

test("compileUtilities expands textStyle through composites", () => {
  const out = compileUtilities([{ prop: "textStyle", value: "label" }], BREAKPOINTS, exists, [], {
    composites: { "font.style": { label: { family: "tokens.font.family.sans" } } },
  });
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("font-family:"), "composite expands");
});

test("longhands sort after shorthands regardless of input order", () => {
  const out = compileUtilities(
    [
      { prop: "paddingInline", value: 8 },
      { prop: "padding", value: 16 },
      { prop: "marginTop", value: 8 },
      { prop: "margin", value: "auto" },
    ],
    BREAKPOINTS,
    exists,
    [],
  );
  deepStrictEqual(out.diagnostics, []);
  assert.ok(
    out.css.indexOf("padding:16px") < out.css.indexOf("padding-inline:8px"),
    "padding-inline wins",
  );
  assert.ok(out.css.indexOf("margin:auto") < out.css.indexOf("margin-top:8px"), "margin-top wins");
});

test("percent dimensions emit for token props", () => {
  const out = compileUtilities([{ prop: "width", value: "100%" }], BREAKPOINTS, exists, []);
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("width:100%"), "percent passes through");
});

test("background-clip and animation longhands emit", () => {
  const out = compileUtilities(
    [
      { prop: "backgroundClip", value: "text" },
      { prop: "animationName", value: "spin" },
      { prop: "animationDuration", value: "1s" },
      { prop: "animationTimingFunction", value: "cubic-bezier(0.4, 0, 0.2, 1)" },
      { prop: "animationIterationCount", value: "infinite" },
      { prop: "animationIterationCount", value: 3 },
    ],
    BREAKPOINTS,
    exists,
    [],
  );
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("background-clip:text"), "clip emits");
  assert.ok(out.css.includes("animation-name:spin"), "name emits");
  assert.ok(out.css.includes("animation-duration:1s"), "duration emits");
  assert.ok(out.css.includes("cubic-bezier(0.4, 0, 0.2, 1)"), "easing emits");
});

test("unknown keyframes and bad times fail with the manifest", () => {
  const out = compileUtilities(
    [{ prop: "animationName", value: "nope" }],
    BREAKPOINTS,
    exists,
    [],
    {
      animationExists: (name) => name === "spin",
    },
  );
  deepStrictEqual(out.diagnostics.length, 1);
  assert.equal(out.diagnostics[0]!.code, "unknown-value");
  const bad = compileUtilities(
    [{ prop: "animationDuration", value: "soon" }],
    BREAKPOINTS,
    exists,
    [],
  );
  assert.equal(bad.diagnostics[0]!.code, "bad-keyword");
});

test("backdrop blur strings normalize, filter functions emit", () => {
  const out = compileUtilities(
    [{ prop: "backdropFilter", value: "blur(8)" }],
    BREAKPOINTS,
    exists,
    [],
  );
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("backdrop-filter:blur(8px)"), "unit added");
  const fn = compileUtilities(
    [{ prop: "backdropFilter", value: "saturate(2)" }],
    BREAKPOINTS,
    exists,
    [],
  );
  deepStrictEqual(fn.diagnostics, []);
  assert.ok(fn.css.includes("backdrop-filter:saturate(2)"), "filter functions are valid");
  const bad = compileUtilities(
    [{ prop: "backdropFilter", value: "sparkle(2)" }],
    BREAKPOINTS,
    exists,
    [],
  );
  assert.equal(bad.diagnostics[0]!.code, "bad-keyword");
  assert.ok(bad.diagnostics[0]!.fix.includes("grayscale(1)"), "names the function set");
});

test("anchor idents emit, non-idents fall to violations", () => {
  const out = compileUtilities(
    [
      { prop: "anchorName", value: "--tipbtn" },
      { prop: "positionAnchor", value: "--tipbtn" },
      { prop: "positionArea", value: "top" },
    ],
    BREAKPOINTS,
    exists,
    [],
  );
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("anchor-name:--tipbtn"), "anchor emits");
  assert.ok(out.css.includes("position-area:top"), "area emits");
  const bad = compileUtilities([{ prop: "anchorName", value: "tipbtn" }], BREAKPOINTS, exists, []);
  assert.equal(bad.diagnostics[0]!.code, "raw-value");
});

test("compileUtilities traces classes to declarations on request", () => {
  const decls: UtilityDecl[] = [{ prop: "display", value: "flex", state: "hover" }];
  const out = compileUtilities(decls, BREAKPOINTS, exists, [], { trace: true });
  const cls = utilityClassName(decls[0]!);
  deepStrictEqual(out.trace?.get(cls), { prop: "display", value: "flex", state: "hover" });
  const plain = compileUtilities(decls, BREAKPOINTS, exists, []);
  deepStrictEqual(plain.trace, undefined);
  deepStrictEqual(plain.css, out.css);
});

test("compileUtilities emits focus and placeholder selectors", () => {
  const decls: UtilityDecl[] = [
    { prop: "backgroundColor", value: { token: "color.surface" }, state: "focus" },
    { prop: "color", value: { token: "color.text-muted" }, state: "placeholder" },
  ];
  const out = compileUtilities(decls, BREAKPOINTS, exists, []);
  deepStrictEqual(out.diagnostics, []);
  const focusCls = utilityClassName(decls[0]!);
  const holderCls = utilityClassName(decls[1]!);
  assert.ok(out.css.includes(`.${escapeClassName(focusCls)}:focus{`), "bare focus suffix");
  assert.ok(
    out.css.includes(`.${escapeClassName(holderCls)}::placeholder{`),
    "placeholder element",
  );
});

test("flattenUiProps parses container breakpoint keys", () => {
  const { decls, rejected } = flattenUiProps(
    {
      display: { base: "flex", "@lg": "grid" },
      gap: { "@sidebar.lg": tokens.spacing[2] },
      states: { hover: { display: { "@md": "block" } } },
    } as Record<string, unknown>,
    (value) => value as StyleValue,
  );
  deepStrictEqual(rejected, []);
  deepStrictEqual(decls, [
    { prop: "display", value: "flex" },
    { prop: "display", value: "grid", breakpoint: "lg", container: "" },
    { prop: "gap", value: { token: "spacing.2" }, breakpoint: "lg", container: "sidebar" },
    { prop: "display", value: "block", state: "hover", breakpoint: "md", container: "" },
  ]);
});

test("flattenUiProps rejects malformed container keys", () => {
  const { rejected } = flattenUiProps(
    { display: { "@": "flex", "@.lg": "grid", "@sidebar.": "block" } } as Record<string, unknown>,
    (value) => value as StyleValue,
  );
  deepStrictEqual(rejected, ["display.@", "display.@.lg", "display.@sidebar."]);
});

test("container declarations name and emit @container rules after media", () => {
  const decls: UtilityDecl[] = [
    { prop: "display", value: "flex" },
    { prop: "display", value: "grid", breakpoint: "lg" },
    { prop: "display", value: "block", breakpoint: "lg", container: "" },
    { prop: "display", value: "none", breakpoint: "sm", container: "sidebar" },
  ];
  deepStrictEqual(decls.map(utilityClassName), [
    "u-display_flex",
    "u-lg:display_grid",
    "u-@lg:display_block",
    "u-@sidebar.sm:display_none",
  ]);
  const out = compileUtilities(decls, BREAKPOINTS, exists, []);
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("@media(min-width:64rem)"), "media rule");
  assert.ok(out.css.includes("@container(min-width:64rem)"), "unnamed container rule");
  assert.ok(out.css.includes("@container sidebar (min-width:40rem)"), "named container rule");
  assert.ok(
    out.css.indexOf("@media(min-width:64rem)") < out.css.indexOf("@container(min-width:64rem)"),
    "container rules sort after media at the same breakpoint",
  );
});

test("pseudo-element states emit content rules", () => {
  const decls: UtilityDecl[] = [
    { prop: "content", value: { text: "✓ " }, state: "before" },
    { prop: "content", value: { text: "→ " }, state: "after" },
    { prop: "color", value: { token: "color.primary" }, state: "selection" },
    { prop: "content", value: { text: "• " }, state: "marker" },
  ];
  const out = compileUtilities(decls, BREAKPOINTS, exists, []);
  deepStrictEqual(out.diagnostics, []);
  const beforeCls = utilityClassName(decls[0]!);
  assert.ok(
    out.css.includes(`.${escapeClassName(beforeCls)}::before{content:"✓ "}`),
    "before carries generated content",
  );
  const afterCls = utilityClassName(decls[1]!);
  assert.ok(
    out.css.includes(`.${escapeClassName(afterCls)}::after{content:"→ "}`),
    "after carries generated content",
  );
  assert.ok(out.css.includes("::selection{color:var(--color-primary)}"), "selection emits");
  assert.ok(out.css.includes("::marker{content:"), "marker emits");
});

test("content outside pseudo-element states diagnoses", () => {
  const decls: UtilityDecl[] = [
    { prop: "content", value: { text: "x" } },
    { prop: "content", value: { text: "x" }, state: "hover" },
  ];
  for (const decl of decls) {
    const out = compileUtilities([decl], BREAKPOINTS, exists, []);
    assert.equal(out.diagnostics[0]!.code, "unknown-value");
  }
});

test("max breakpoint keys emit below-breakpoint rules", () => {
  const decls: UtilityDecl[] = [
    { prop: "display", value: "flex" },
    { prop: "transform", value: "none", breakpoint: "lg", container: "shell", max: true },
    { prop: "display", value: "none", breakpoint: "sm", max: true },
  ];
  deepStrictEqual(decls.map(utilityClassName), [
    "u-display_flex",
    "u-@shell.max-lg:transform_none",
    "u-max-sm:display_none",
  ]);
  const out = compileUtilities(decls, BREAKPOINTS, () => false, []);
  assert.ok(out.css.includes("@container shell (width < 64rem)"), "named container max rule");
  assert.ok(out.css.includes("@media(width < 40rem)"), "media max rule");
  const flat = flattenUiProps(
    { position: { base: "static", "@shell.max-md": "fixed" } } as Record<string, unknown>,
    (value) => value as StyleValue,
  );
  deepStrictEqual(flat.decls, [
    { prop: "position", value: "static" },
    { prop: "position", value: "fixed", breakpoint: "md", container: "shell", max: true },
  ]);
});

test("compileUtilities diagnoses unknown container breakpoints", () => {
  const out = compileUtilities(
    [{ prop: "display", value: "grid", breakpoint: "xxl", container: "" }],
    BREAKPOINTS,
    exists,
    [],
  );
  assert.equal(out.diagnostics[0]!.code, "unknown-value");
});
