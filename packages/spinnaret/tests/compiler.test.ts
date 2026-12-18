import { test } from "bun:test";
import assert, { deepStrictEqual } from "node:assert/strict";
import { acceptsKeyword, compilePrimitive, emitValue } from "../src/compiler.ts";
import { compileSlotPrimitive } from "../src/slots.ts";
import { keywordsFor, NUMERIC_PROPS, TOKEN_PROPS } from "../src/index.ts";
import { minimalLanguage } from "@spinjs/theme";
import { loadTheme } from "../src/theme.ts";
import type { TokenRef } from "@spinjs/theme";
import { tokens } from "@spinjs/theme/tokens";
import type { CssProp, FlatDecls } from "../src/schema";
import {
  checkbox,
  dialog,
} from "@spinjs/primitives";
import {
  add,
  animate,
  autoFill,
  autoFit,
  blur,
  ch,
  cx,
  dvh,
  em,
  flex,
  inset,
  insetShadow,
  dotGrid,
  linearGradient,
  radialGradient,
  min,
  mix,
  mul,
  neg,
  outset,
  pct,
  polygon,
  rem,
  scale,
  side,
  sub,
  text,
  translate,
  translateX,
  translateY,
  v,
  vh,
  vw,
} from "../src/values.ts";

const tokenExists = (p: string): boolean =>
  [
    "color.text",
    "color.primary",
    "color.on-primary",
    "color.secondary",
    "color.on-secondary",
    "color.semantic.warning",
    "color.on-semantic-warning",
    "color.surface",
    "spacing.1",
    "spacing.2",
    "radius.badge",
  ].includes(p);

const badge = {
  base: {
    display: "inline-flex",
    alignItems: "center",
    gap: tokens.spacing[1],
    borderRadius: tokens.radius.badge,
    color: tokens.color.text,
    paddingInline: tokens.spacing[2],
    paddingBlock: tokens.spacing[1],
    lineHeight: 1,
  },
  variants: {
    tone: {
      primary: { backgroundColor: tokens.color.primary, color: tokens.color.on_primary },
      secondary: { backgroundColor: tokens.color.secondary, color: tokens.color.on_secondary },
      warning: {
        backgroundColor: tokens.color.semantic.warning,
        color: tokens.color.on_semantic_warning,
      },
    },
  },
  defaultVariants: { tone: "secondary" },
} as const;

test("used variants emit, unused variants do not", () => {
  const out = compilePrimitive("badge", badge, [{ tone: "primary" }, {}], tokenExists);
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes(".badge{"), "base emits");
  assert.ok(out.css.includes(".badge--tone-primary{"), "used variant emits");
  assert.ok(out.css.includes(".badge--tone-secondary{"), "default fills and emits");
  assert.ok(!out.css.includes("tone-warning"), "unused variant absent");
});

test("token values become custom properties, keywords stay literal", () => {
  const out = compilePrimitive("badge", badge, [{ tone: "primary" }], tokenExists);
  assert.ok(out.css.includes("background-color:var(--color-primary)"), "token ref lowers");
  assert.ok(out.css.includes("display:inline-flex"), "keyword stays literal");
  assert.ok(out.css.includes("line-height:1"), "number stays literal");
});

test("step-16 gap props emit", () => {
  const out = compilePrimitive(
    "x",
    {
      base: {
        borderInlineWidth: 0,
        wordBreak: "break-all",
        isolation: "isolate",
        translate: "none",
        transitionProperty: "opacity",
        whiteSpace: "pre-wrap",
      },
    },
    [{}],
    () => true,
  );
  deepStrictEqual(out.diagnostics, []);
  for (const rule of [
    "border-inline-width:0",
    "word-break:break-all",
    "isolation:isolate",
    "translate:none",
    "transition-property:opacity",
    "white-space:pre-wrap",
  ]) {
    assert.ok(out.css.includes(rule), rule);
  }
});

test("transition and whitespace sets cover the migration", () => {
  for (const value of ["transform", "shadow"] as const) {
    deepStrictEqual(acceptsKeyword("transitionProperty", value), true, value);
  }
  deepStrictEqual(acceptsKeyword("whiteSpace", "pre-line"), true, "pre-line");
  deepStrictEqual(acceptsKeyword("wordBreak", "keep-all"), true, "keep-all");
  deepStrictEqual(acceptsKeyword("isolation", "auto"), true, "auto");
});

test("unknown variant value suggests the closest name", () => {
  const out = compilePrimitive("badge", badge, [{ tone: "primery" }], tokenExists);
  deepStrictEqual(out.diagnostics.length, 1);
  deepStrictEqual(out.diagnostics[0]!.code, "unknown-value");
  assert.ok(out.diagnostics[0]!.fix.includes('"primary"'), "fix suggests primary");
  assert.ok(!out.css.includes("primery"), "nothing emits for unknowns");
});

test("raw values are recorded violations, not silent drops", () => {
  const dirty = {
    ...badge,
    variants: { tone: { ...badge.variants.tone, primary: { backgroundColor: "#ff0000" } } },
  };
  const out = compilePrimitive("badge", dirty as never, [{ tone: "primary" }], tokenExists);
  deepStrictEqual(out.diagnostics.length, 1);
  deepStrictEqual(out.diagnostics[0]!.code, "raw-value");
  deepStrictEqual(out.diagnostics[0]!.severity, "violation");
  assert.ok(!out.css.includes("ff0000"), "raw value never emits");
});

test("dotGrid emits a paired background-size and no diagnostic", () => {
  const out = compilePrimitive(
    "canvas",
    { base: { ...dotGrid(tokens.color.text, tokens.spacing[2]) }, variants: {} } as never,
    [{}],
    tokenExists,
  );
  deepStrictEqual(out.diagnostics, []);
  assert.ok(
    out.css.includes("background-size:var(--spacing-2) var(--spacing-2)"),
    out.css,
  );
  assert.ok(out.css.includes("radial-gradient"), out.css);
});

test("a single background-size under a gradient diagnoses with the pair fix", () => {
  const out = compilePrimitive(
    "canvas",
    {
      base: {
        backgroundImage: radialGradient([tokens.color.text, 1], ["transparent", 2]),
        backgroundSize: tokens.spacing[2],
      },
      variants: {},
    } as never,
    [{}],
    tokenExists,
  );
  deepStrictEqual(out.diagnostics.length, 1);
  deepStrictEqual(out.diagnostics[0]!.code, "raw-value");
  assert.ok(out.diagnostics[0]!.fix.includes("dotGrid"), out.diagnostics[0]!.fix);
});

test("mix() accepts a var() side with a fallback", () => {
  const out = compilePrimitive(
    "alert",
    {
      base: {
        color: mix(v("--alert-tone", tokens.color.text), tokens.color.text, 72),
      },
      variants: {},
    } as never,
    [{}],
    tokenExists,
  );
  deepStrictEqual(out.diagnostics, []);
  assert.ok(
    out.css.includes("color-mix(in oklab, var(--alert-tone,"),
    out.css,
  );
});

test("bad keywords suggest the valid set", () => {
  const dirty = { ...badge, base: { ...badge.base, display: "inline-flek" } };
  const out = compilePrimitive("badge", dirty as never, [{}], tokenExists);
  deepStrictEqual(out.diagnostics[0]!.code, "bad-keyword");
  assert.ok(out.diagnostics[0]!.fix.includes('"inline-flex"'), "fix suggests inline-flex");
});

test("unknown token paths fail closed", () => {
  const dirty = {
    ...badge,
    variants: {
      tone: {
        ...badge.variants.tone,
        primary: { color: { token: "color.nope" } as unknown as TokenRef },
      },
    },
  };
  const out = compilePrimitive("badge", dirty, [{ tone: "primary" }], tokenExists);
  deepStrictEqual(out.diagnostics[0]!.code, "unknown-token");
});

test("shadow trace records which layer won each property", () => {
  const out = compilePrimitive("badge", badge, [{ tone: "primary" }], tokenExists);
  const color = out.trace[JSON.stringify({ tone: "primary" })]!.find((r) => r.prop === "color")!;
  deepStrictEqual(color.winner, "tone=primary");
  deepStrictEqual(color.shadowed, ["base"]);
});

test("mix() emits color-mix over token vars", () => {
  const muted = {
    base: { backgroundColor: mix(tokens.color.surface, tokens.color.primary, 92) },
  };
  const out = compilePrimitive("chip", muted, [{}], tokenExists);
  deepStrictEqual(out.diagnostics, []);
  assert.ok(
    out.css.includes(
      "background-color:color-mix(in oklab, var(--color-surface) 92%, var(--color-primary))",
    ),
    "mix lowers to color-mix",
  );
});

test("mix() takes transparent endpoints for alpha tints", () => {
  const tinted = {
    base: { backgroundColor: mix(tokens.color.surface, "transparent", 40) },
  };
  const out = compilePrimitive("chip", tinted, [{}], tokenExists);
  deepStrictEqual(out.diagnostics, []);
  assert.ok(
    out.css.includes(
      "background-color:color-mix(in oklab, var(--color-surface) 40%, transparent)",
    ),
    "tint lowers to color-mix",
  );
});

test("mix() takes currentColor endpoints", () => {
  const out = compilePrimitive(
    "chip",
    { base: { borderColor: mix("currentColor", "transparent", 20) } },
    [{}],
    tokenExists,
  );
  deepStrictEqual(out.diagnostics, []);
  assert.ok(
    out.css.includes("border-color:color-mix(in oklab, currentColor 20%, transparent)"),
    "currentColor lowers",
  );
});

test("mix() refuses non-color tokens", () => {
  const bad = { base: { backgroundColor: mix(tokens.spacing[1], tokens.color.primary, 92) } };
  const out = compilePrimitive("chip", bad, [{}], tokenExists);
  deepStrictEqual(out.diagnostics[0]!.code, "raw-value");
});

test("geometry helpers shape px, rem, and percent", () => {
  deepStrictEqual(pct(50), { pct: 50 });
  deepStrictEqual(rem(20), { rem: 20 });
});

test("cx joins class names, skipping falsy branches", () => {
  const show = process.env.SHOW_X === "1";
  deepStrictEqual(
    cx("badge", show && "x", undefined, "badge--tone-primary"),
    "badge badge--tone-primary",
  );
});

test("primitive output carries its layer", () => {
  const out = compilePrimitive("badge", badge, [{}], tokenExists);
  assert.ok(out.css.startsWith("@layer primitives{"), "primitives layer wraps");
});

test("declared states emit once on the base class", () => {
  const withHover = {
    ...badge,
    states: { hover: { backgroundColor: tokens.color.secondary } },
  };
  const out = compilePrimitive("badge", withHover, [{ tone: "primary" }], tokenExists);
  assert.ok(out.css.includes(".badge:hover{"), "base hover emits");
  assert.ok(!out.css.includes(".badge--tone-primary:hover{"), "no per-value copies");
});

test("unknown state keys fail with the valid set", () => {
  const bad = { ...badge, states: { hovver: { color: tokens.color.text } } };
  const out = compilePrimitive("badge", bad as never, [{}], tokenExists);
  assert.ok(
    out.diagnostics.some((d) => d.code === "unknown-value"),
    "unknown state diagnosed",
  );
});

test("group states fail in primitives with the valid set", () => {
  const bad = { ...badge, states: { groupHover: { color: tokens.color.text } } };
  const out = compilePrimitive("badge", bad as never, [{}], tokenExists);
  assert.ok(
    out.diagnostics.some((d) => d.code === "unknown-value"),
    "group state diagnosed",
  );
});

test("primitives with no proven selections emit nothing", () => {
  const out = compilePrimitive("badge", badge, [], tokenExists);
  deepStrictEqual(out.css, "");
  deepStrictEqual(out.classes, []);
});

test("empty declaration blocks do not emit", () => {
  const v = { base: { display: "inline-flex" }, variants: { style: { solid: {}, muted: {} } } };
  const out = compilePrimitive("x", v, [{ style: "solid" }], () => true);
  assert.ok(!out.css.includes("--style-solid"), "empty variant emits nothing");
  assert.ok(out.css.includes(".x{"), "base still emits");
});

test("compound states scope pseudos to selections", () => {
  const v = {
    base: { display: "inline-flex" },
    variants: { tone: { outline: { borderColor: tokens.color.primary } } },
    compoundVariants: [
      {
        when: { tone: "outline" },
        state: "hover" as const,
        apply: { backgroundColor: tokens.color.primary },
      },
    ],
  };
  const out = compilePrimitive("btn", v, [{ tone: "outline" }], tokenExists);
  assert.ok(
    out.css.includes(".btn--tone-outline:hover{"),
    "state compound qualifies variant class",
  );
  assert.ok(!out.css.includes("--style-x"), "no compound-specific class minted");
});

test("disabled twins pseudo and aria", () => {
  const v = {
    base: { display: "inline-flex" },
    states: { disabled: { color: tokens.color.text } },
  };
  const out = compilePrimitive("btn", v, [{}], tokenExists);
  assert.ok(out.css.includes(':is(:disabled,[aria-disabled="true"])'), "aria twin included");
});

test("color keywords transparent/inherit/currentColor pass through", () => {
  const v = { base: { backgroundColor: "transparent", color: "inherit" } };
  const out = compilePrimitive("x", v as never, [{}], tokenExists);
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("background-color:transparent"), "transparent passes");
});

test("every color prop takes transparent", () => {
  const v = {
    base: {
      outlineColor: "transparent",
      borderInlineStartColor: "transparent",
      textDecorationColor: "transparent",
    },
  };
  const out = compilePrimitive("x", v as never, [{}], tokenExists);
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("outline-color:transparent"), "outline passes");
  assert.ok(out.css.includes("border-inline-start-color:transparent"), "side passes");
  assert.ok(out.css.includes("text-decoration-color:transparent"), "decoration passes");
});

test("button base props compile", () => {
  const v = {
    base: {
      cursor: "pointer",
      userSelect: "none",
      touchAction: "manipulation",
      textDecoration: "none",
      boxShadow: tokens.shadow.control,
      backdropFilter: blur(tokens.color.surface),
      verticalAlign: "middle",
      textTransform: "none",
      aspectRatio: 1,
    },
  };
  const out = compilePrimitive("btn", v, [{}], (p) =>
    ["shadow.control", "color.surface"].includes(p),
  );
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("cursor:pointer"), "cursor emits");
  assert.ok(out.css.includes("box-shadow:var(--shadow-control)"), "shadow token lowers");
  assert.ok(out.css.includes("backdrop-filter:blur(var(--color-surface))"), "blur wraps token var");
  assert.ok(out.css.includes("aspect-ratio:1"), "aspect emits");
});

test("transition default expands the standard property list", () => {
  const v = {
    base: {
      transitionProperty: "default",
      transitionDuration: tokens.motion.duration.fast,
      transitionTimingFunction: tokens.motion.easing.standard,
    },
  };
  const out = compilePrimitive("x", v, [{}], (p) =>
    ["motion.duration.fast", "motion.easing.standard"].includes(p),
  );
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("transition-property:color,background-color"), "list expands");
  assert.ok(
    out.css.includes("transition-duration:var(--motion-duration-fast)"),
    "duration token lowers",
  );
});

test("tap highlight accepts transparent", () => {
  const v = { base: { WebkitTapHighlightColor: "transparent" } };
  const out = compilePrimitive("x", v, [{}], () => true);
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("-webkit-tap-highlight-color:transparent"), "tap prop emits");
});

test("button extras compile: outline, shadow none, radius zero, min-height token", () => {
  const v = {
    base: {
      outlineWidth: tokens.focus.width,
      outlineStyle: "solid",
      outlineColor: tokens.color.focus_ring,
      outlineOffset: tokens.focus.offset,
      boxShadow: "none",
      borderRadius: 0,
      minHeight: tokens.height.control,
      letterSpacing: "normal",
    },
  };
  const out = compilePrimitive("btn", v, [{}], (p) =>
    ["focus.width", "focus.offset", "color.focus-ring", "height.control"].includes(p),
  );
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("outline-width:var(--focus-width)"), "outline token lowers");
  assert.ok(out.css.includes("outline-style:solid"), "outline style emits");
  assert.ok(out.css.includes("box-shadow:none"), "shadow none emits");
  assert.ok(out.css.includes("border-radius:0;"), "zero radius emits unitless");
  assert.ok(out.css.includes("min-height:var(--height-control)"), "height token lowers");
});

test("state compounds qualify variant classes over the base state", () => {
  const v = {
    base: { display: "inline-flex" },
    variants: { tone: { ghost: { color: tokens.color.text } } },
    states: { hover: { boxShadow: tokens.shadow.control } },
    compoundVariants: [
      { when: { tone: "ghost" }, state: "hover" as const, apply: { boxShadow: "none" } },
    ],
  };
  const out = compilePrimitive(
    "x",
    v,
    [{ tone: "ghost" }],
    (p) => p === "color.text" || p === "shadow.control",
  );
  assert.ok(out.css.includes(".x:hover{box-shadow:var(--shadow-control)}"), "base state emits");
  assert.ok(out.css.includes(".x--tone-ghost:hover{box-shadow:none}"), "compound qualifies");
  assert.ok(
    !out.css.includes(".x--tone-ghost:hover{box-shadow:var(--shadow-control)}"),
    "no redundant copy",
  );
});

test("accent color compiles from a color token", () => {
  const v = { base: { accentColor: tokens.color.primary } };
  const out = compilePrimitive("x", v, [{}], (p) => p === "color.primary");
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("accent-color:var(--color-primary)"), "accent-color emits");
});

test("logical border color compiles", () => {
  const v = { base: { borderInlineStartColor: tokens.color.accent } };
  const out = compilePrimitive("x", v, [{}], (p) => p === "color.accent");
  deepStrictEqual(out.diagnostics, []);
  assert.ok(
    out.css.includes("border-inline-start-color:var(--color-accent)"),
    "logical prop emits",
  );
});

test("neg() negates tokens and numbers for bleed geometry", () => {
  const v = { base: { marginInline: neg(tokens.spacing[4]), marginBlock: neg(8) } };
  const out = compilePrimitive("x", v, [{}], (p) => p === "spacing.4");
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("margin-inline:calc(-1 * var(--spacing-4))"), "token negated");
  assert.ok(out.css.includes("margin-block:calc(-1 * 8px)"), "number negated");
});

test("hover states wrap in hover-capable media", () => {
  const v = { base: { display: "block" }, states: { hover: { color: tokens.color.text } } };
  const out = compilePrimitive("x", v, [{}], (p) => p === "color.text");
  assert.ok(out.css.includes("@media(hover:hover){.x:hover{"), "hover media-gated");
});

test("focusWithin state maps", () => {
  const v = {
    base: { display: "block" },
    states: { focusWithin: { borderColor: tokens.color.primary } },
  };
  const out = compilePrimitive("x", v, [{}], (p) => p === "color.primary");
  assert.ok(out.css.includes(".x:focus-within{"), "focus-within emits");
});

test("logical radius compiles", () => {
  const v = { base: { borderStartStartRadius: tokens.radius.md } };
  const out = compilePrimitive("x", v, [{}], (p) => p === "radius.md");
  assert.ok(out.css.includes("border-start-start-radius:var(--radius-md)"), "logical radius emits");
});

test("logical radius corners map distinctly", () => {
  const v = {
    base: {
      borderStartStartRadius: tokens.radius.md,
      borderStartEndRadius: tokens.radius.md,
      borderEndStartRadius: tokens.radius.md,
      borderEndEndRadius: tokens.radius.md,
    },
  };
  const out = compilePrimitive("x", v, [{}], (p) => p === "radius.md");
  for (const corner of ["start-start", "start-end", "end-start", "end-end"]) {
    assert.ok(out.css.includes(`border-${corner}-radius:var(--radius-md)`), `${corner} maps`);
  }
});

test("outline widths take unitless zero like border widths", () => {
  const v = { base: { outlineWidth: 0, outlineOffset: 0 } };
  const out = compilePrimitive("x", v, [{}], () => false);
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("outline-width:0"), "zero emits bare");
  assert.ok(out.css.includes("outline-offset:0"), "offset zero emits bare");
});

test("translate() emits token axes and none stays a keyword", () => {
  const v = {
    base: { transform: translate(tokens.spacing[4], tokens.spacing[2]) },
  };
  const out = compilePrimitive("x", v, [{}], (p) => p.startsWith("spacing."));
  deepStrictEqual(out.diagnostics, []);
  assert.ok(
    out.css.includes("transform:translate(var(--spacing-4),var(--spacing-2))"),
    "axes emit",
  );
  const none = compilePrimitive("x", { base: { transform: "none" } }, [{}], () => false);
  deepStrictEqual(none.diagnostics, []);
  assert.ok(none.css.includes("transform:none"), "none emits");
});

test("tableLayout takes fixed or auto", () => {
  const out = compilePrimitive("x", { base: { tableLayout: "fixed" } }, [{}], () => false);
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("table-layout:fixed"), "fixed emits");
  const bad = compilePrimitive("x", { base: { tableLayout: "fast" } }, [{}], () => false);
  assert.equal(bad.diagnostics[0]?.code, "bad-keyword");
});

test("visibility takes visible or hidden", () => {
  const out = compilePrimitive("x", { base: { visibility: "hidden" } }, [{}], () => false);
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("visibility:hidden"), "hidden emits");
});

test("zIndex takes tokens and unitless numbers", () => {
  const out = compilePrimitive(
    "x",
    { base: { zIndex: tokens.z_index.dropdown } },
    [{}],
    (p) => p === "z-index.dropdown",
  );
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("z-index:var(--z-index-dropdown)"), "token emits");
  const num = compilePrimitive("x", { base: { zIndex: 1 } }, [{}], () => false);
  assert.ok(num.css.includes("z-index:1"), "number stays unitless");
});

test("width takes max-content", () => {
  const out = compilePrimitive("x", { base: { width: "max-content" } }, [{}], () => false);
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("width:max-content"), "max-content emits");
});

test("popoverOpen state selects :popover-open", () => {
  const out = compilePrimitive(
    "x",
    { base: {}, states: { popoverOpen: { visibility: "visible" } } },
    [{}],
    () => false,
  );
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes(".x:popover-open{visibility:visible}"), "popover state emits");
});

test("margin and listStyleType complete list resets", () => {
  const out = compilePrimitive(
    "x",
    { base: { margin: 0, listStyleType: "none" } },
    [{}],
    () => false,
  );
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("margin:0"), "margin emits");
  assert.ok(out.css.includes("list-style-type:none"), "list style emits");
});

test("logical margin longhands take tokens and zero", () => {
  const out = compilePrimitive(
    "x",
    { base: { marginBlockEnd: tokens.spacing[2], marginInlineStart: 0 } },
    [{}],
    (p) => p === "spacing.2",
  );
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("margin-block-end:var(--spacing-2)"), "end emits");
  assert.ok(out.css.includes("margin-inline-start:0"), "start zero emits");
});

test("surface batch 1: lengths, keywords, and numerics", () => {
  const out = compilePrimitive(
    "x",
    {
      base: {
        bottom: 0,
        right: tokens.spacing[2],
        overflowY: "auto",
        opacity: 0.5,
        flexGrow: 1,
        boxSizing: "border-box",
        borderCollapse: "collapse",
        borderSpacing: 0,
        maxHeight: "none",
        blockSize: tokens.spacing[4],
        inlineSize: "auto",
        minInlineSize: 0,
        interpolateSize: "allow-keywords",
        alignSelf: "center",
        justifyItems: "center",
        appearance: "none",
        textDecorationLine: "underline",
        textDecorationColor: tokens.color.semantic.success,
        textDecorationThickness: tokens.link.underline,
        textUnderlineOffset: tokens.link.offset,
        paddingTop: tokens.spacing[4],
        paddingBlockEnd: tokens.spacing[2],
        marginTop: tokens.spacing[4],
        marginBottom: 0,
        transitionDelay: tokens.motion.duration.fast,
        transitionBehavior: "allow-discrete",
        transformOrigin: "center",
        overflowWrap: "anywhere",
        resize: "vertical",
        borderBlockStartColor: "transparent",
      },
    },
    [{}],
    () => true,
  );
  deepStrictEqual(out.diagnostics, []);
  for (const decl of [
    "bottom:0",
    "right:var(--spacing-2)",
    "overflow-y:auto",
    "opacity:0.5",
    "flex-grow:1",
    "box-sizing:border-box",
    "border-collapse:collapse",
    "border-spacing:0",
    "max-height:none",
    "block-size:var(--spacing-4)",
    "min-inline-size:0",
    "interpolate-size:allow-keywords",
    "align-self:center",
    "justify-items:center",
    "appearance:none",
    "text-decoration-line:underline",
    "text-decoration-color:var(--color-semantic-success)",
    "text-decoration-thickness:var(--link-underline)",
    "text-underline-offset:var(--link-offset)",
    "padding-top:var(--spacing-4)",
    "padding-block-end:var(--spacing-2)",
    "margin-top:var(--spacing-4)",
    "margin-bottom:0",
    "transition-delay:var(--motion-duration-fast)",
    "transition-behavior:allow-discrete",
    "transform-origin:center",
    "overflow-wrap:anywhere",
    "resize:vertical",
    "border-block-start-color:transparent",
  ]) {
    assert.ok(out.css.includes(decl), decl);
  }
});

test("surface batch 1: textDecoration extends to line-through and dotted", () => {
  const out = compilePrimitive(
    "x",
    { base: { textDecoration: "line-through" } },
    [{}],
    () => false,
  );
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("text-decoration:line-through"), "line-through emits");
  const dotted = compilePrimitive(
    "x",
    { base: { textDecoration: "underline dotted" } },
    [{}],
    () => false,
  );
  deepStrictEqual(dotted.diagnostics, []);
  assert.ok(dotted.css.includes("text-decoration:underline dotted"), "dotted emits");
});

test("dual-kind props take keywords and numbers", () => {
  const out = compilePrimitive("x", { base: { maxHeight: 0, fontWeight: 700 } }, [{}], () => false);
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("max-height:0"), "maxHeight zero emits");
  assert.ok(out.css.includes("font-weight:700"), "fontWeight number emits");
});

test("Border triple emits side shorthands and none", () => {
  const out = compilePrimitive(
    "x",
    {
      base: {
        borderBottom: side(tokens.border.width, "solid", tokens.color.border),
        borderTop: "none",
      },
    },
    [{}],
    () => true,
  );
  deepStrictEqual(out.diagnostics, []);
  assert.ok(
    out.css.includes("border-bottom:var(--border-width) solid var(--color-border)"),
    "triple emits",
  );
  assert.ok(out.css.includes("border-top:none"), "none emits");
});

test("calc arithmetic composes tokens and numbers", () => {
  const out = compilePrimitive(
    "x",
    {
      base: {
        width: mul(tokens.spacing[4], -1),
        minWidth: min(tokens.spacing[8], add(tokens.spacing[4], 2)),
      },
    },
    [{}],
    () => true,
  );
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("width:calc(var(--spacing-4) * -1)"), "mul emits");
  assert.ok(
    out.css.includes("min-width:min(var(--spacing-8),calc(var(--spacing-4) + 2px))"),
    "nested emits",
  );
});

test("polygon and inset emit clip-path shapes", () => {
  const out = compilePrimitive(
    "x",
    {
      base: {
        clipPath: polygon([
          [pct(20), pct(100)],
          [pct(70), pct(80)],
        ]),
      },
    },
    [{}],
    () => false,
  );
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("clip-path:polygon(20% 100%,70% 80%)"), "polygon emits");
  const ins = compilePrimitive("x", { base: { clipPath: inset(pct(50)) } }, [{}], () => false);
  assert.ok(ins.css.includes("clip-path:inset(50%)"), "inset emits");
});

test("content takes marked text only", () => {
  const out = compilePrimitive("x", { base: { content: text("/") } }, [{}], () => false);
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes('content:"/"'), "text emits quoted");
  const bad = compilePrimitive("x", { base: { content: "/" } }, [{}], () => false);
  assert.equal(bad.diagnostics[0]?.code, "raw-value");
});

test("transform composes scale and axis fns", () => {
  const out = compilePrimitive(
    "x",
    {
      base: { transform: [translateY(0), scale(1)] },
    },
    [{}],
    () => false,
  );
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("transform:translateY(0) scale(1)"), "array composes");
  const single = compilePrimitive("x", { base: { transform: scale(1, 0.5) } }, [{}], () => false);
  assert.ok(single.css.includes("transform:scale(1,0.5)"), "scale pair emits");
});

test("perspective emits lengths, tokens, and none; raw strings diagnose", () => {
  const numeric = compilePrimitive("x", { base: { perspective: 1600 } }, [{}], () => false);
  deepStrictEqual(numeric.diagnostics, []);
  assert.ok(numeric.css.includes("perspective:1600px"), "numeric perspective emits px");

  const none = compilePrimitive("x", { base: { perspective: "none" } }, [{}], () => false);
  deepStrictEqual(none.diagnostics, []);
  assert.ok(none.css.includes("perspective:none"), "none keyword emits");

  const token = compilePrimitive(
    "x",
    { base: { perspective: { token: "spacing.40" } as unknown as TokenRef } },
    [{}],
    (path) => path === "spacing.40",
  );
  deepStrictEqual(token.diagnostics, []);
  assert.ok(token.css.includes("perspective:var(--spacing-40)"), "spacing token emits");

  const raw = compilePrimitive("x", { base: { perspective: "1600px" } }, [{}], () => false);
  assert.ok(raw.diagnostics.length > 0, "raw length string diagnoses");
  assert.ok(raw.diagnostics[0]!.code === "bad-keyword", raw.diagnostics[0]!.code);

  const willChange = compilePrimitive("x", { base: { willChange: "transform" } }, [{}], () => false);
  deepStrictEqual(willChange.diagnostics, []);
  assert.ok(willChange.css.includes("will-change:transform"), "will-change keyword emits");
  const willChangeBad = compilePrimitive("x", { base: { willChange: "everything" } }, [{}], () => false);
  assert.ok(willChangeBad.diagnostics[0]!.code === "bad-keyword", "unknown will-change keyword diagnoses");
});

test("individual rotate and scale props emit", () => {
  const out = compilePrimitive("x", { base: { rotate: 45, scale: [1, 0.5] } }, [{}], () => false);
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("rotate:45deg"), "rotate emits");
  assert.ok(out.css.includes("scale:1 0.5"), "scale pair emits");
});

test("transform composes runtime translation and scale through custom properties", () => {
  const out = compilePrimitive(
    "x",
    {
      base: {
        transform: [translate(v("--pan-x", 0), v("--pan-y", 0)), scale(v("--zoom", 1))],
      },
    },
    [{}],
    () => false,
  );
  deepStrictEqual(out.diagnostics, []);
  assert.ok(
    out.css.includes("transform:translate(var(--pan-x, 0),var(--pan-y, 0)) scale(var(--zoom, 1))"),
    out.css,
  );
});
test("radial gradient spells a dot-grid background", () => {
  const out = compilePrimitive(
    "x",
    {
      base: {
        backgroundImage: radialGradient(
          [tokens.color.primary, pct(12)] as never,
          ["transparent", pct(13)] as never,
        ),
      },
    },
    [{}],
    () => true,
  );
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("radial-gradient("), out.css);
});

test("keyframe hook names existing animations", () => {
  const out = compilePrimitive(
    "x",
    {
      base: {
        animation: animate(
          "spin-skeleton-pulse",
          tokens.motion.duration.loop,
          tokens.motion.easing.standard,
        ),
      },
    },
    [{}],
    () => true,
    { animationExists: (n) => n === "spin-skeleton-pulse" },
  );
  deepStrictEqual(out.diagnostics, []);
  assert.ok(
    out.css.includes(
      "animation:spin-skeleton-pulse var(--motion-duration-loop) var(--motion-easing-standard) infinite",
    ),
    "hook emits",
  );
  const bad = compilePrimitive(
    "x",
    {
      base: {
        animation: animate(
          "spin-skeleton-pulze",
          tokens.motion.duration.loop,
          tokens.motion.easing.standard,
        ),
      },
    },
    [{}],
    () => true,
    { animationExists: (n) => n === "spin-skeleton-pulse" },
  );
  assert.equal(bad.diagnostics[0]?.code, "unknown-value");
});

test("transitionProperty takes closed prop lists", () => {
  const out = compilePrimitive(
    "x",
    { base: { transitionProperty: ["opacity", "transform", "overlay", "display"] } },
    [{}],
    () => false,
  );
  deepStrictEqual(out.diagnostics, []);
  assert.ok(
    out.css.includes("transition-property:opacity,transform,overlay,display"),
    "list emits",
  );
});

test("individual translate prop joins axes without the fn wrapper", () => {
  const out = compilePrimitive(
    "x",
    { base: { translate: translate(0, tokens.spacing[2]) } },
    [{}],
    () => true,
  );
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("translate:0 var(--spacing-2)"), "bare axes emit");
});

test("native states select their pseudos", () => {
  const out = compilePrimitive(
    "x",
    {
      base: {},
      states: {
        checked: { backgroundColor: tokens.color.primary },
        indeterminate: { backgroundColor: tokens.color.primary },
        open: { visibility: "visible" },
        modal: { visibility: "visible" },
      },
    },
    [{}],
    () => true,
  );
  deepStrictEqual(out.diagnostics, []);
  for (const sel of [".x:checked", ".x:indeterminate", ".x:open", ".x:modal"]) {
    assert.ok(out.css.includes(sel), `${sel} emits`);
  }
});

test("nested bodies emit descendant rules with ampersand substitution", () => {
  const out = compilePrimitive(
    "x",
    {
      base: {},
      variants: {
        striped: {
          true: {
            nest: { "tbody > tr:nth-of-type(odd) > *": { backgroundColor: tokens.color.surface_sunken } },
          },
          boxed: { nest: { "table& tbody": { backgroundColor: tokens.color.surface_sunken } } },
        },
      },
    },
    [{ striped: "true" }, { striped: "boxed" }],
    () => true,
  );
  deepStrictEqual(out.diagnostics, []);
  assert.ok(
    out.css.includes(
      ".x--striped-true tbody > tr:nth-of-type(odd) > *{background-color:var(--color-surface-sunken)}",
    ),
    "descendant emits",
  );
  assert.ok(
    out.css.includes("table.x--striped-boxed tbody{background-color:var(--color-surface-sunken)}"),
    "ampersand substitutes",
  );
});

test("nested bodies diagnose bad selectors and bad declarations", () => {
  const out = compilePrimitive(
    "x",
    {
      base: {},
      variants: { a: { b: { nest: { "li + li::before(": { color: tokens.color.text } } } } },
    },
    [{ a: "b" }],
    () => true,
  );
  assert.equal(out.diagnostics[0]?.code, "bad-selector");
  assert.ok(!out.css.includes("::before("), "bad nested rule skipped");
  const badDecl = compilePrimitive(
    "x",
    {
      base: {},
      variants: { a: { b: { nest: { li: { display: "sideways" } } } } },
    },
    [{ a: "b" }],
    () => true,
  );
  assert.equal(badDecl.diagnostics[0]?.code, "bad-keyword");
});

test("nest is one level deep", () => {
  const out = compilePrimitive(
    "x",
    {
      base: {},
      variants: {
        a: {
          b: {
            nest: {
              li: {
                nest: { span: { display: "block" } },
              } as unknown as FlatDecls,
            },
          },
        },
      },
    },
    [{ a: "b" }],
    () => true,
  );
  assert.ok(
    out.diagnostics.some((d) => d.code === "unknown-value"),
    "deep nest diagnoses",
  );
});

test("vars in primitive declarations emit first", () => {
  const out = compilePrimitive(
    "x",
    {
      base: { vars: { "--sweep-from": "transparent" }, display: "block" },
    },
    [{}],
    () => true,
  );
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes(".x{--sweep-from:transparent;display:block}"), "vars lead");
});

test("backgroundSize pairs percents and lengths", () => {
  const out = compilePrimitive(
    "x",
    { base: { backgroundSize: [pct(300), pct(100)] } },
    [{}],
    () => false,
  );
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("background-size:300% 100%"), "pair emits");
});

test("unassigned var references diagnose", () => {
  const out = compilePrimitive(
    "x",
    {
      base: { backgroundImage: linearGradient(90, [v("--missing"), pct(0), pct(50)]) },
    },
    [{}],
    () => true,
  );
  assert.equal(out.diagnostics[0]?.code, "unknown-value");
});

test("em values spell font-relative lengths", () => {
  const out = compilePrimitive("x", { base: { verticalAlign: em(-0.125) } }, [{}], () => false);
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("vertical-align:-0.125em"), "em emits");
});

test("flex takes none", () => {
  const out = compilePrimitive("x", { base: { flex: "none" } }, [{}], () => false);
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("flex:none"), "flex none emits");
});

test("outline takes triples and none", () => {
  const out = compilePrimitive(
    "x",
    { base: { outline: side(tokens.focus.width, "solid", tokens.color.focus_ring) } },
    [{}],
    () => true,
  );
  deepStrictEqual(out.diagnostics, []);
  assert.ok(
    out.css.includes("outline:var(--focus-width) solid var(--color-focus-ring)"),
    "triple emits",
  );
});

test("borderInlineStartWidth takes calculated lengths", () => {
  const out = compilePrimitive(
    "x",
    { base: { borderInlineStartWidth: mul(tokens.border.width, 3) } },
    [{}],
    () => true,
  );
  deepStrictEqual(out.diagnostics, []);
  assert.ok(
    out.css.includes("border-inline-start-width:calc(var(--border-width) * 3)"),
    "calc width emits",
  );
});

test("logical radius longhands take zero", () => {
  const out = compilePrimitive("x", { base: { borderStartStartRadius: 0 } }, [{}], () => false);
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("border-start-start-radius:0"), "zero emits");
});

test("margin takes named geometry", () => {
  const out = compilePrimitive("x", { base: { margin: "auto" } }, [{}], () => false);
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("margin:auto"), "auto emits");
});

test("textAlign takes logical ends and insets split logically", () => {
  const out = compilePrimitive(
    "x",
    { base: { textAlign: "start", insetBlockStart: 0 } },
    [{}],
    () => false,
  );
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("text-align:start"), "start emits");
  assert.ok(out.css.includes("inset-block-start:0"), "inset emits");
});

test("display takes inline-grid", () => {
  const out = compilePrimitive("x", { base: { display: "inline-grid" } }, [{}], () => false);
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("display:inline-grid"), "inline-grid emits");
});

test("viewport units spell viewport lengths", () => {
  const out = compilePrimitive(
    "x",
    { base: { width: vw(100), height: vh(100) } },
    [{}],
    () => false,
  );
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("width:100vw"), "vw emits");
  assert.ok(out.css.includes("height:100vh"), "vh emits");
});

test("dynamic viewport height spells dvh lengths", () => {
  const out = compilePrimitive(
    "x",
    { base: { minHeight: dvh(100) } },
    [{}],
    () => false,
  );
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("min-height:100dvh"), "dvh emits");
});

test("calc accepts viewport units", () => {
  const out = compilePrimitive(
    "x",
    { base: { width: min(tokens.spacing[10], sub(vw(100), tokens.spacing[8])) } },
    [{}],
    () => true,
  );
  deepStrictEqual(out.diagnostics, []);
  assert.ok(
    out.css.includes("width:min(var(--spacing-10),calc(100vw - var(--spacing-8)))"),
    "viewport calc emits",
  );
});

test("backgroundImage takes none", () => {
  const out = compilePrimitive("x", { base: { backgroundImage: "none" } }, [{}], () => false);
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("background-image:none"), "none emits");
});

test("listStyleType takes disc and decimal", () => {
  const out = compilePrimitive("x", { base: { listStyleType: "disc" } }, [{}], () => false);
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("list-style-type:disc"), "disc emits");
});

test("cursor takes help", () => {
  const out = compilePrimitive("x", { base: { cursor: "help" } }, [{}], () => false);
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("cursor:help"), "help emits");
});

test("transition lists typed property steps", () => {
  const out = compilePrimitive(
    "x",
    {
      base: {
        transition: [
          {
            property: "blockSize",
            duration: tokens.motion.duration.slow,
            easing: tokens.motion.easing.standard,
          },
          {
            property: "content-visibility",
            duration: tokens.motion.duration.slow,
            easing: "allow-discrete",
          },
        ],
      },
    },
    [{}],
    () => true,
  );
  deepStrictEqual(out.diagnostics, []);
  assert.ok(
    out.css.includes(
      "transition:block-size var(--motion-duration-slow) var(--motion-easing-standard),content-visibility var(--motion-duration-slow) allow-discrete",
    ),
    "steps emit",
  );
});

test("side shorthands omit color to currentColor", () => {
  const out = compilePrimitive(
    "x",
    { base: { borderInlineEnd: side(tokens.border.width, "solid") } },
    [{}],
    () => true,
  );
  deepStrictEqual(out.diagnostics, []);
  assert.ok(
    out.css.includes("border-inline-end:var(--border-width) solid"),
    "colorless side emits",
  );
});

test("logical margins take auto", () => {
  const out = compilePrimitive("x", { base: { marginInlineStart: "auto" } }, [{}], () => false);
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("margin-inline-start:auto"), "auto emits");
});

test("marginBlock takes zero", () => {
  const out = compilePrimitive("x", { base: { marginBlock: 0 } }, [{}], () => false);
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("margin-block:0"), "zero emits");
});

test("flex triples spell grow shrink basis", () => {
  const out = compilePrimitive("x", { base: { flex: flex(1, 1, "auto") } }, [{}], () => false);
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("flex:1 1 auto"), "triple emits");
});

test("shadow layers compose outset and inset", () => {
  const out = compilePrimitive(
    "x",
    {
      base: {
        boxShadow: [
          outset(0, tokens.border.width, 0, 0, tokens.color.border),
          insetShadow(0, 0, 0, tokens.border.width, tokens.color.border),
        ],
      },
    },
    [{}],
    () => true,
  );
  deepStrictEqual(out.diagnostics, []);
  assert.ok(
    out.css.includes(
      "box-shadow:0 var(--border-width) 0 0 var(--color-border),inset 0 0 0 var(--border-width) var(--color-border)",
    ),
    "layers emit",
  );
});

test("var refs take fallback defaults for consumer vars", () => {
  const out = compilePrimitive(
    "x",
    { base: { width: v("--range-progress", pct(0)) } },
    [{}],
    () => false,
  );
  deepStrictEqual(out.diagnostics, []);
  assert.ok(
    out.css.includes("width:var(--range-progress, 0%)"),
    "fallback emits without assignment",
  );
});

test("var refs take token fallbacks as nested vars", () => {
  const out = compilePrimitive(
    "x",
    { base: { width: v("--panel-width", tokens.spacing[4]) } },
    [{}],
    () => true,
  );
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("width:var(--panel-width, var(--spacing-4))"), "token fallback nests");
});

test("var refs reject unknown fallback shapes", () => {
  const out = compilePrimitive(
    "x",
    { base: { width: v("--panel-width", { bogus: 1 } as never) } },
    [{}],
    () => false,
  );
  deepStrictEqual(
    out.diagnostics.map((d) => d.code),
    ["unknown-value"],
  );
  assert.ok(!out.css.includes("width:"), "no garbage emits");
});

test("gradients take directions and var positions", () => {
  const out = compilePrimitive(
    "x",
    {
      base: {
        backgroundImage: linearGradient("to right", [
          tokens.color.primary,
          0,
          v("--range-progress", pct(0)),
        ]),
      },
    },
    [{}],
    () => true,
  );
  deepStrictEqual(out.diagnostics, []);
  assert.ok(
    out.css.includes("linear-gradient(to right, var(--color-primary) 0 var(--range-progress, 0%))"),
    "directional gradient emits",
  );
});

test("nest distributes the parent over comma branches", () => {
  const out = compilePrimitive(
    "x",
    {
      base: { nest: { "[a], [b]": { display: "none" } } },
    },
    [{}],
    () => false,
  );
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes(".x [a], .x [b]{display:none}"), "branches prefixed");
});

test("raw content strings fail naming text()", () => {
  const out = compilePrimitive(
    "x",
    { base: { nest: { "&::before": { content: "hi" } } } },
    [{}],
    () => false,
  );
  deepStrictEqual(out.diagnostics.length, 1);
  assert.equal(out.diagnostics[0]!.code, "raw-value");
  assert.equal(out.diagnostics[0]!.severity, "error");
  assert.ok(out.diagnostics[0]!.fix.includes("text("), "names the helper");
  assert.ok(!out.css.includes("content:"), "nothing emitted");
});

test("nest bodies with at wrap in starting-style after the plain rule", () => {
  const out = compilePrimitive(
    "x",
    {
      base: {
        display: "block",
        nest: { "&[open]": [{ opacity: 1 }, { at: "starting-style", opacity: 0 }] },
      },
    },
    [{}],
    tokenExists,
  );
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes(".x[open]{opacity:1}"), "end state emits plain");
  assert.ok(out.css.includes("@starting-style{.x[open]{opacity:0}}"), "start state wraps");
  assert.ok(
    out.css.indexOf(".x[open]{opacity:1}") < out.css.indexOf("@starting-style"),
    "wrapped rule sorts after",
  );
});

test("state bodies with at wrap in starting-style", () => {
  const out = compilePrimitive(
    "x",
    { base: { display: "block" }, states: { open: { at: "starting-style", opacity: 0 } } },
    [{}],
    tokenExists,
  );
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("@starting-style{.x:open{opacity:0}}"), "state wraps");
});

test("unknown at rules fail naming starting-style", () => {
  const out = compilePrimitive(
    "x",
    { base: { nest: { "&[open]": { at: "media-x" as never, opacity: 0 } } } },
    [{}],
    tokenExists,
  );
  deepStrictEqual(out.diagnostics.length, 1);
  deepStrictEqual(out.diagnostics[0]!.code, "unknown-value");
  assert.ok(out.diagnostics[0]!.fix.includes("starting-style"), "names the rule");
});

test("shipped checkbox restores the checked sweep start", () => {
  const out = compilePrimitive("checkbox", checkbox.definition, [{}], () => true);
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("@starting-style{.checkbox:checked::before{"), "sweep start wraps");
  assert.ok(out.css.includes("clip-path:polygon(20% 100%"), "sweep polygon emits");
});

test("shipped dialog restores both open starts", () => {
  const out = compileSlotPrimitive("dialog", dialog.definition, [{}], () => true, {
    composites: loadTheme(minimalLanguage as unknown).composites(),
  });
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("@starting-style{.dialog[open]{"), "open start wraps");
  assert.ok(out.css.includes("@starting-style{.dialog[open]::backdrop{"), "backdrop wraps");
});

test("acceptsKeyword agrees with emitValue on keywords", () => {
  const cases: [CssProp, string][] = [
    ["display", "flex"],
    ["display", "auto"],
    ["marginInline", "auto"],
    ["color", "transparent"],
    ["color", "flex"],
    ["flex", "full"],
    ["order", "first"],
    ["visibility", "invisible"],
    ["bottom", "auto"],
    ["width", "fit"],
  ];
  for (const [prop, value] of cases) {
    const diags: { code: string }[] = [];
    const emitted = emitValue("audit", prop, value, () => true, diags as never);
    deepStrictEqual(acceptsKeyword(prop, value), emitted !== null, `${prop}:${value}`);
  }
});

test("physical margin and inset props spell auto", () => {
  const props: CssProp[] = [
    "marginTop",
    "marginRight",
    "marginBottom",
    "marginLeft",
    "marginBlock",
    "bottom",
    "right",
    "insetBlockStart",
    "insetBlockEnd",
    "insetInlineStart",
    "insetInlineEnd",
  ];
  for (const prop of props) {
    deepStrictEqual(
      emitValue("audit", prop, "auto", () => true, [] as never),
      "auto",
      prop,
    );
    deepStrictEqual(acceptsKeyword(prop, "auto"), true, prop);
  }
});

test("keywordsFor enumerates what emission accepts", () => {
  assert.ok(keywordsFor("display").includes("grid"), "listed set");
  assert.ok(keywordsFor("width").includes("full"), "geometry fallback");
  assert.ok(keywordsFor("color").includes("transparent"), "color fallback");
  deepStrictEqual(keywordsFor("bottom"), ["auto"], "a listed set shadows the fallbacks");
  deepStrictEqual(keywordsFor("zIndex"), [], "numeric-only props spell nothing");
  for (const [prop, value] of [
    ["display", "grid"],
    ["width", "full"],
    ["color", "transparent"],
  ] as const) {
    deepStrictEqual(
      emitValue("audit", prop, value, () => true, [] as never) !== null,
      true,
      `${prop}:${value} emits`,
    );
  }
  const diags: { code: string }[] = [];
  deepStrictEqual(
    emitValue("audit", "bottom", "full", () => true, diags as never),
    null,
    "shadowed geometry rejected",
  );
  deepStrictEqual(
    diags.map((d) => d.code),
    ["bad-keyword"],
  );
});

test("TOKEN_PROPS take fractions and px numbers", () => {
  for (const prop of ["width", "gap", "borderRadius"] as const) {
    assert.ok((TOKEN_PROPS as readonly string[]).includes(prop), `${prop} spends scales`);
    deepStrictEqual(
      emitValue("audit", prop, "1/2", () => true, [] as never),
      "50%",
      `${prop} fraction`,
    );
    deepStrictEqual(
      emitValue("audit", prop, 8, () => true, [] as never),
      "8px",
      `${prop} number`,
    );
  }
});

test("NUMERIC_PROPS take unitless numbers", () => {
  assert.ok((NUMERIC_PROPS as readonly string[]).includes("zIndex"), "zIndex is numeric");
  deepStrictEqual(
    emitValue("audit", "zIndex", 5, () => true, [] as never),
    "5",
    "unitless emits",
  );
});

test("length functions diagnose unhandled shapes instead of crashing", () => {
  const d1: { code: string }[] = [];
  deepStrictEqual(
    emitValue("x", "translate", translateX(text("x") as never), () => true, d1 as never),
    null,
  );
  deepStrictEqual(d1[0]!.code, "raw-value");
  const d2: { code: string }[] = [];
  deepStrictEqual(
    emitValue("x", "width", { calc: "nope" } as never, () => true, d2 as never),
    null,
  );
  deepStrictEqual(d2[0]!.code, "raw-value");
});

test("translate axes take percents", () => {
  deepStrictEqual(
    emitValue("x", "translate", translateX(pct(-50)), () => true, [] as never),
    "-50%",
  );
  deepStrictEqual(
    emitValue("x", "translate", translate(pct(-50), 0), () => true, [] as never),
    "-50% 0",
  );
});

test("single fns go bare under bare props, fn-form under transform", () => {
  deepStrictEqual(
    emitValue("x", "scale", scale(2), () => true, [] as never),
    "2",
  );
  deepStrictEqual(
    emitValue("x", "transform", translateX(4), () => true, [] as never),
    "translateX(4px)",
  );
  deepStrictEqual(
    emitValue("x", "transform", scale(2), () => true, [] as never),
    "scale(2)",
  );
});

test("media and scroll props emit", () => {
  const d = [] as never;
  deepStrictEqual(
    emitValue("x", "objectFit", "cover", () => true, d),
    "cover",
  );
  deepStrictEqual(
    emitValue("x", "scrollSnapType", "x mandatory", () => true, d),
    "x mandatory",
  );
  deepStrictEqual(
    emitValue("x", "scrollSnapAlign", "start", () => true, d),
    "start",
  );
  deepStrictEqual(
    emitValue("x", "scrollBehavior", "smooth", () => true, d),
    "smooth",
  );
  deepStrictEqual(
    emitValue("x", "overscrollBehavior", "contain", () => true, d),
    "contain",
  );
  deepStrictEqual(
    emitValue("x", "fill", "none", () => true, d),
    "none",
  );
  deepStrictEqual(
    emitValue("x", "stroke", { token: "color.primary" }, () => true, d),
    "var(--color-primary)",
  );
  deepStrictEqual(
    emitValue("x", "justifySelf", "end", () => true, d),
    "end",
  );
});

test("cursor, display, and origin spell the example set", () => {
  for (const keyword of ["text", "col-resize", "ns-resize", "nesw-resize"]) {
    deepStrictEqual(acceptsKeyword("cursor", keyword), true, keyword);
  }
  deepStrictEqual(acceptsKeyword("display", "inline"), true);
  deepStrictEqual(acceptsKeyword("display", "contents"), true);
  deepStrictEqual(acceptsKeyword("transformOrigin", "top left"), true);
  deepStrictEqual(acceptsKeyword("positionArea", "bottom span-right"), true);
});

test("ch lengths emit", () => {
  deepStrictEqual(
    emitValue("x", "minWidth", ch(2), () => true, [] as never),
    "2ch",
  );
});

test("grid tracks take tokens and lengths", () => {
  deepStrictEqual(
    emitValue("x", "gridTemplateColumns", [1, "auto"], () => true, [] as never),
    "minmax(0,1fr) auto",
  );
  deepStrictEqual(
    emitValue("x", "gridTemplateColumns", [rem(13), 1], () => true, [] as never),
    "13rem minmax(0,1fr)",
  );
});

test("auto-fill and auto-fit tracks emit intrinsic repetition", () => {
  deepStrictEqual(
    emitValue("x", "gridTemplateColumns", autoFill(rem(16)), () => true, [] as never),
    "repeat(auto-fill,minmax(16rem,1fr))",
  );
  deepStrictEqual(
    emitValue("x", "gridTemplateColumns", autoFit(rem(12)), () => true, [] as never),
    "repeat(auto-fit,minmax(12rem,1fr))",
  );
  deepStrictEqual(
    emitValue("x", "gridTemplateColumns", [autoFill(rem(10)), 1], () => true, [] as never),
    "repeat(auto-fill,minmax(10rem,1fr)) minmax(0,1fr)",
  );
});

test("grid placement strings emit", () => {
  deepStrictEqual(emitValue("x", "gridColumn", "2 / 5", () => true, [] as never), "2 / 5");
  deepStrictEqual(emitValue("x", "gridColumn", "1 / span 2", () => true, [] as never), "1 / span 2");
  deepStrictEqual(emitValue("x", "gridRow", "sidebar-start / sidebar-end", () => true, [] as never), "sidebar-start / sidebar-end");
  const bad: { code: string }[] = [];
  deepStrictEqual(emitValue("x", "gridColumn", "2 /", () => true, bad as never), null);
  deepStrictEqual(bad.length, 1);
});

test("compilePrimitive diagnoses unknown default variants instead of crashing", () => {
  const fake = {
    base: { display: "flex" },
    variants: { tone: { primary: { color: "red" } } },
    defaultVariants: { tone: "ghost" },
  };
  const out = compilePrimitive("fake", fake as never, [{}], () => true);
  assert.equal(out.diagnostics[0]!.code, "unknown-value");
  assert.ok(out.diagnostics[0]!.message.includes("default"), "names the default");
  deepStrictEqual(out.css, "");
});

test("filter accepts function lists and blur(), rejects unknown functions", () => {
  deepStrictEqual(emitValue("x", "filter", "grayscale(1)", () => true, [] as never), "grayscale(1)");
  deepStrictEqual(
    emitValue("x", "filter", "blur(8px) brightness(1.2)", () => true, [] as never),
    "blur(8px) brightness(1.2)",
  );
  deepStrictEqual(emitValue("x", "filter", "none", () => true, [] as never), "none");
  deepStrictEqual(emitValue("x", "filter", blur(8), () => true, [] as never), "blur(8px)");
  const bad: { code: string }[] = [];
  deepStrictEqual(emitValue("x", "filter", "sparkle(2)", () => true, bad as never), null);
  deepStrictEqual(bad[0]!.code, "bad-keyword");
});

test("position props accept keyword and length spellings", () => {
  deepStrictEqual(emitValue("x", "objectPosition", "top", () => true, [] as never), "top");
  deepStrictEqual(
    emitValue("x", "backgroundPosition", "50% 50%", () => true, [] as never),
    "50% 50%",
  );
  deepStrictEqual(
    emitValue("x", "backgroundPosition", "left 10px top", () => true, [] as never),
    "left 10px top",
  );
  const bad: { code: string }[] = [];
  deepStrictEqual(emitValue("x", "objectPosition", "middle", () => true, bad as never), null);
  deepStrictEqual(bad[0]!.code, "bad-keyword");
});

test("blend, contain, visibility, stretch, and trim keywords emit", () => {
  deepStrictEqual(emitValue("x", "mixBlendMode", "multiply", () => true, [] as never), "multiply");
  deepStrictEqual(emitValue("x", "contain", "size layout", () => true, [] as never), "size layout");
  deepStrictEqual(emitValue("x", "contentVisibility", "auto", () => true, [] as never), "auto");
  deepStrictEqual(emitValue("x", "fontStretch", "125%", () => true, [] as never), "125%");
  deepStrictEqual(emitValue("x", "fontStretch", "expanded", () => true, [] as never), "expanded");
  deepStrictEqual(emitValue("x", "textBoxTrim", "trim-both", () => true, [] as never), "trim-both");
  const bad: { code: string }[] = [];
  deepStrictEqual(emitValue("x", "contain", "bogus", () => true, bad as never), null);
  deepStrictEqual(bad[0]!.code, "bad-keyword");
});

test("mask props emit", () => {
  deepStrictEqual(
    emitValue("x", "maskImage", "linear-gradient(to bottom, black, transparent)", () => true, [] as never),
    "linear-gradient(to bottom, black, transparent)",
  );
  deepStrictEqual(emitValue("x", "maskImage", "url(/m.svg)", () => true, [] as never), "url(/m.svg)");
  deepStrictEqual(emitValue("x", "maskSize", "cover", () => true, [] as never), "cover");
  deepStrictEqual(emitValue("x", "maskRepeat", "no-repeat", () => true, [] as never), "no-repeat");
  deepStrictEqual(emitValue("x", "maskPosition", "center", () => true, [] as never), "center");
});

test("grid auto tracks and placeContent emit", () => {
  deepStrictEqual(
    emitValue("x", "gridAutoColumns", [rem(8), "auto"], () => true, [] as never),
    "8rem auto",
  );
  deepStrictEqual(
    emitValue("x", "gridAutoRows", 3, () => true, [] as never),
    "repeat(3,minmax(0,1fr))",
  );
  deepStrictEqual(emitValue("x", "placeContent", "center", () => true, [] as never), "center");
  deepStrictEqual(emitValue("x", "placeContent", "center start", () => true, [] as never), "center start");
});

test("imageRendering compiles from a keyword", () => {
  const v = { base: { imageRendering: "pixelated" } };
  const out = compilePrimitive("x", v, [{}], () => true);
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("image-rendering:pixelated"), "image-rendering emits");
});

test("contain inline-size is a valid keyword", () => {
  const v = { base: { contain: "inline-size" } };
  const out = compilePrimitive("x", v, [{}], () => true);
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("contain:inline-size"), "inline-size containment emits");
});

test("motionReduce state wraps declarations in the reduced-motion media query", () => {
  const v = {
    base: { transitionDuration: tokens.motion.duration.base },
    states: { motionReduce: { transitionDuration: tokens.motion.duration.fast } },
  };
  const out = compilePrimitive("x", v, [{}], (p) => p.startsWith("motion."));
  deepStrictEqual(out.diagnostics, []);
  assert.ok(
    out.css.includes("@media(prefers-reduced-motion:reduce){.x{transition-duration:var(--motion-duration-fast)}}"),
    "motion-reduce rule wraps",
  );
});
