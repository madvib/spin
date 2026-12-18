import { test } from "bun:test";
import assert, { deepStrictEqual } from "node:assert/strict";
import {
  compileProject,
  createProjectCache,
  parseDefinitions,
  toStyleValue,
} from "../src/project.ts";
import { installNativeOxcParser } from "../src/node-parser.ts";

installNativeOxcParser();
import { ui as runUi } from "../src/utilities.ts";
import { minimalLanguage, materialLanguage } from "@spinjs/theme";

const badgeDef = `
import { tokens } from "@spinjs/theme/tokens";
import { definePrimitive } from "./sys/schema.ts";
export const badge = definePrimitive("badge", {
  base: { display: "inline-flex", color: tokens.color.text },
  variants: { tone: { primary: { backgroundColor: tokens.color.primary } } },
  defaultVariants: { tone: "primary" },
});
`;

const usage = `
import { badge } from "./badge.primitive.ts";
import { Stack } from "./layout.ts";
export const a = badge({ tone: "primary" });
export const b = Stack({ direction: { base: "column", sm: "row" }, gap: 8 });
`;

test("a declared specifierPrefix proves DS primitive imports (local and shipped)", () => {
  const dsUsage = `
import { badge } from "@acme/ds/primitives";
import { button } from "@acme/ds/primitives";
export const a = badge({ tone: "primary" });
export const b = button({ tone: "primary" });
`;
  const out = compileProject(
    { "spin/primitives/badge.primitive.ts": badgeDef, "src/app.ts": dsUsage },
    { minimal: minimalLanguage as never },
    "migration",
    { specifierPrefix: "@acme/ds" },
  );
  deepStrictEqual(out.diagnostics, []);
  assert.equal(out.fail, false);
  assert.ok(out.css.includes(".badge--tone-primary{"), "local DS primitive emits");
  assert.ok(out.css.includes(".button--tone-primary{"), "shipped primitive via DS specifier emits");
});

test("an unknown name imported from the DS primitives specifier is an error, not silence", () => {
  const source = `
import { nope } from "@acme/ds/primitives";
export const a = nope();
`;
  const out = compileProject(
    { "src/app.ts": source },
    { minimal: minimalLanguage as never },
    "migration",
    { specifierPrefix: "@acme/ds" },
  );
  assert.equal(out.fail, true);
  assert.ok(
    out.diagnostics.some((d) => d.code === "unknown-primitive" && d.message.includes("nope")),
    "diagnostics name the unknown primitive",
  );
});

test("project compile discovers defs, proves use, emits layers", () => {
  const out = compileProject(
    { "badge.primitive.ts": badgeDef, "src/app.ts": usage },
    { minimal: minimalLanguage as never },
    "migration",
  );
  deepStrictEqual(out.diagnostics, []);
  deepStrictEqual(out.violations, []);
  assert.equal(out.fail, false);
  assert.ok(out.css.includes("@layer reset,theme,primitives,patterns,utilities;"), "order stated");
  assert.ok(out.css.includes(".badge--tone-primary{"), "used variant emits");
  assert.ok(out.css.includes("@media(min-width:40rem)"), "pattern media emits");
});

test("a runtime value reads through a custom property with a token default", () => {
  const source = `
import { tokens } from "@spinjs/theme/tokens";
import { ui, v } from "@spinjs/spinnaret";
export const tint = ui({ color: v("--live-tint", tokens.color.text) });
`;
  const out = compileProject(
    { "src/app.ts": source },
    { minimal: minimalLanguage as never },
    "migration",
  );
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("color:var(--live-tint, var(--color-text))"), "nested default emits");
  assert.ok(
    out.css.includes("u-color_v\\(--live-tint\\,color\\.text\\)"),
    "the class spells the call",
  );
});

test("pan and zoom compile from custom properties; dot grid from a radial stop", () => {
  const source = `
import { tokens } from "@spinjs/theme/tokens";
import { pct, radialGradient, scale, translate, ui, v } from "@spinjs/spinnaret";
export const stage = ui({
  transform: [translate(v("--pan-x", 0), v("--pan-y", 0)), scale(v("--zoom", 1))],
});
export const canvas = ui({
  backgroundImage: radialGradient([tokens.color.border, pct(12)], ["transparent", pct(13)]),
});
`;
  const out = compileProject(
    { "src/app.ts": source },
    { minimal: minimalLanguage as never },
    "migration",
  );
  deepStrictEqual(out.diagnostics, []);
  assert.ok(
    out.css.includes("transform:translate(var(--pan-x, 0),var(--pan-y, 0)) scale(var(--zoom, 1))"),
    out.css,
  );
  assert.ok(out.css.includes("radial-gradient("), "dot grid emits");
});

test("dynamic definitions are reported, never executed or guessed", () => {
  const dynamic = `export const badge = definePrimitive("badge", loadDef());`;
  const out = compileProject(
    { "badge.primitive.ts": dynamic },
    { minimal: minimalLanguage as never },
    "migration",
  );
  assert.ok(
    out.diagnostics.some((d) => d.code === "not-analyzable"),
    "dynamic def reported",
  );
  assert.ok(!out.css.includes(".badge{"), "nothing emits for unproven defs");
});

test("pure mode fails on escapes, migration records them", () => {
  const sneaky = `export const a = badge({ tone: "primary" });\nel.style.color = "#ff0000";\n`;
  const pure = compileProject(
    { "badge.primitive.ts": badgeDef, "src/app.ts": sneaky },
    { minimal: minimalLanguage as never },
    "pure",
  );
  deepStrictEqual(pure.fail, true);
  deepStrictEqual(pure.violations.length, 1);
  const migrated = compileProject(
    { "badge.primitive.ts": badgeDef, "src/app.ts": sneaky },
    { minimal: minimalLanguage as never },
    "migration",
  );
  deepStrictEqual(migrated.fail, false);
  deepStrictEqual(migrated.violations.length, 1);
});

test("project defs carry states and compounds", () => {
  const def = `
import { tokens } from "@spinjs/theme/tokens";
import { definePrimitive } from "./sys.ts";
export const badge = definePrimitive("badge", {
  base: { display: "inline-flex" },
  variants: { tone: { primary: { backgroundColor: tokens.color.primary } } },
  states: { hover: { borderColor: tokens.color.primary } },
});`;
  const out = compileProject(
    { "badge.primitive.ts": def, "src/app.ts": `badge({ tone: "primary" });` },
    { minimal: minimalLanguage as never },
    "migration",
  );
  assert.ok(out.css.includes(".badge:hover{"), "state emits");
});

test("project defs carry compounds", () => {
  const def = `
import { tokens } from "@spinjs/theme/tokens";
import { definePrimitive } from "./sys.ts";
export const badge = definePrimitive("badge", {
  base: { display: "inline-flex" },
  variants: { tone: { primary: { backgroundColor: tokens.color.primary } } },
  compoundVariants: [{ when: { tone: "primary" }, state: "hover", apply: { color: tokens.color.text } }],
});`;
  const out = compileProject(
    { "badge.primitive.ts": def, "src/app.ts": `badge({ tone: "primary" });` },
    { minimal: minimalLanguage as never },
    "migration",
  );
  assert.ok(out.css.includes(".badge--tone-primary:hover"), "compound emits");
});

test("project values cover the full language", () => {
  const def = `
import { tokens } from "@spinjs/theme/tokens";
import { side, animate, linearGradient, flex, outset } from "./tokens.ts";
import { definePrimitive } from "./sys.ts";
export const box = definePrimitive("box", {
  base: {
    border: side(tokens.border.width, "solid"),
    animation: animate("spin", tokens.motion.duration.fast, tokens.motion.easing.standard),
    backgroundImage: linearGradient("to right", [tokens.color.primary, 0]),
    flex: flex(1, 1, "auto"),
    boxShadow: outset(0, 1, 2, 0, tokens.color.border),
  },
});`;
  const out = compileProject(
    { "box.primitive.ts": def, "src/app.ts": `box({});` },
    { minimal: minimalLanguage as never },
    "migration",
  );
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("animation:spin"), "keyframes emit");
  assert.ok(out.css.includes("linear-gradient(to right"), "gradients emit");
});

test("project defs carry nest and vars", () => {
  const def = `
import { tokens } from "@spinjs/theme/tokens";
import { definePrimitive } from "./sys.ts";
export const list = definePrimitive("list", {
  base: { color: tokens.color.text, vars: { "--n": tokens.spacing[4] }, nest: { "> *": { display: "block" } } },
});`;
  const out = compileProject(
    { "list.primitive.ts": def, "src/app.ts": `list({});` },
    { minimal: minimalLanguage as never },
    "migration",
  );
  assert.ok(out.css.includes(".list > *{"), "nest emits");
  assert.ok(out.css.includes("--n:"), "vars emit");
});

test("slot defs keep their defaults", () => {
  const def = `
import { tokens } from "@spinjs/theme/tokens";
import { defineSlotPrimitive } from "./sys.ts";
export const card = defineSlotPrimitive("card", {
  slots: { root: { base: { display: "block" }, variants: { width: { full: { maxWidth: "none" } } } } },
  defaultVariants: { width: "full" },
});`;
  const out = compileProject(
    { "card.primitive.ts": def, "src/app.ts": `card({});` },
    { minimal: minimalLanguage as never },
    "migration",
  );
  assert.ok(
    out.css.includes(".card--width-full{max-width:none}"),
    "default fills without selection",
  );
});

test("mismatched bindings prove their primitive", () => {
  const out = compileProject(
    {
      "row.primitive.ts": `export const orderRow = definePrimitive("orders-row", { variants: { status: { cancelled: { color: tokens.color.text } } } });`,
      "src/app.ts": `import { orderRow } from "../row.primitive.ts";\norderRow({ status: "cancelled" });`,
    },
    { minimal: minimalLanguage as never },
    "migration",
  );
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes(".orders-row--status-cancelled{"), "binding call emits");
});

test("shadowed locals never prove or error", () => {
  const out = compileProject(
    {
      "field.primitive.ts": `export const field = definePrimitive("field", { base: { display: "block" } });`,
      "src/app.ts": `import { badge } from "../badge.primitive.ts";\nfunction field(o) { return o; }\nfield({ tone: dynamic });`,
    },
    { minimal: minimalLanguage as never },
    "migration",
  );
  deepStrictEqual(out.diagnostics, []);
  deepStrictEqual(out.fail, false);
});

test("a shadowed ui is someone else's call", () => {
  const out = compileProject(
    {
      "src/app.ts": `function ui(o) { return o; }\nexport const x = ui({ display: "block" });`,
    },
    { minimal: minimalLanguage as never },
    "migration",
  );
  deepStrictEqual(out.diagnostics, []);
  assert.ok(!out.css.includes("display:block"), "nothing emits for a local ui");
});

test("a nested ui binding shadows too", () => {
  const out = compileProject(
    {
      "src/app.ts": `import { ui } from "@spinjs/spinnaret";\nexport function view() {\n  const ui = (o) => o;\n  return ui({ display: "block" });\n}`,
    },
    { minimal: minimalLanguage as never },
    "migration",
  );
  deepStrictEqual(out.diagnostics, []);
  assert.ok(!out.css.includes("display:block"), "the nested ui wins over the import");
});

test("an aliased ui import still matches", () => {
  const out = compileProject(
    {
      "src/app.ts": `import { ui as u } from "@spinjs/spinnaret";\nexport const x = u({ display: "block" });`,
    },
    { minimal: minimalLanguage as never },
    "migration",
  );
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("display:block"), "aliased ui emits");
});

test("a bare helper errors as unknown, not dynamic", () => {
  const out = compileProject(
    {
      "src/app.ts": `import { ui } from "@spinjs/spinnaret";\nexport const x = ui({ width: add(100, 8) });`,
    },
    { minimal: minimalLanguage as never },
    "migration",
  );
  deepStrictEqual(
    out.diagnostics.map((d) => d.code),
    ["unknown-helper"],
  );
  assert.ok(
    out.diagnostics[0]?.message.includes('"add" is not imported'),
    "the error names the missing import",
  );
  assert.ok(
    out.diagnostics[0]?.fix.includes('import { add } from "@spinjs/spin"'),
    "the fix is the import",
  );
});

test("a helper imported from elsewhere stays dynamic", () => {
  const out = compileProject(
    {
      "src/app.ts": `import { ui } from "@spinjs/spinnaret";\nimport { add } from "date-fns";\nexport const x = ui({ width: add(100, 8) });`,
    },
    { minimal: minimalLanguage as never },
    "migration",
  );
  deepStrictEqual(
    out.diagnostics.map((d) => d.code),
    ["dynamic-selection"],
  );
});

test("a nested helper binding stays dynamic", () => {
  const out = compileProject(
    {
      "src/app.ts": `import { ui } from "@spinjs/spinnaret";\nexport function view() {\n  const add = (a, b) => a + b;\n  return ui({ width: add(100, 8) });\n}`,
    },
    { minimal: minimalLanguage as never },
    "migration",
  );
  deepStrictEqual(
    out.diagnostics.map((d) => d.code),
    ["dynamic-selection"],
  );
});

test("a relatively imported helper expands", () => {
  const out = compileProject(
    {
      "src/app.ts": `import { ui } from "@spinjs/spinnaret";\nimport { add } from "./math.ts";\nexport const x = ui({ width: add(100, 8) });`,
    },
    { minimal: minimalLanguage as never },
    "migration",
  );
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("calc(100px + 8px)"), "relative helper expands");
});

test("helper calls in defs never read as primitive selections", () => {
  const out = compileProject(
    {
      "spin/side.primitive.ts": `import { tokens } from "@spinjs/theme/tokens";\nimport { definePrimitive } from "@spinjs/spinnaret/runtime";\nexport const side = definePrimitive("sidebar", { variants: { tone: { a: { color: tokens.color.text } } } });`,
      "lib/rule.primitive.ts": `import { tokens } from "@spinjs/theme/tokens";\nimport { definePrimitive, side } from "@spinjs/spinnaret/runtime";\nexport const rule = definePrimitive("rule", { base: { border: side(tokens.border.width, "solid", tokens.color.border) } });`,
      "src/app.ts": `import { rule } from "../lib/rule.primitive.ts";\nrule({});`,
    },
    { minimal: minimalLanguage as never },
    "migration",
  );
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes(".rule{"), "helper def still compiles");
});

test("same export name resolves through the importer's module", () => {
  const out = compileProject(
    {
      "lib/panel.primitive.ts": `import { tokens } from "@spinjs/theme/tokens";\nimport { definePrimitive } from "@spinjs/spinnaret/runtime";\nexport const panel = definePrimitive("panel", { variants: { tone: { primary: { backgroundColor: tokens.color.primary } } } });`,
      "spin/panel.primitive.ts": `import { tokens } from "@spinjs/theme/tokens";\nimport { definePrimitive } from "@spinjs/spinnaret/runtime";\nexport const panel = definePrimitive("board", { variants: { tone: { primary: { backgroundColor: tokens.color.secondary } } } });`,
      "src/app.ts": `import { panel } from "../lib/panel.primitive.ts";\npanel({ tone: "primary" });`,
    },
    { minimal: minimalLanguage as never },
    "migration",
  );
  deepStrictEqual(out.diagnostics, []);
  assert.ok(
    out.css.includes(".panel--tone-primary{background-color:var(--color-primary)}"),
    "importer's module wins, not the global name",
  );
});

test("theme emission ships reachable managed fonts and document defaults", () => {
  const out = compileProject(
    {
      "src/app.ts": `import { ui } from "@spinjs/spinnaret";\nexport const a = ui({ textStyle: "display" });`,
    },
    { material: materialLanguage as never },
    "migration",
    { emitTheme: true },
  );
  assert.ok(out.css.includes('font-family: "Outfit"'), "reachable face emits");
  assert.ok(
    out.css.includes("spin-font:fontsource/outfit@5.3.1/latin-wght-normal.woff2"),
    "managed face carries its source placeholder",
  );
  assert.deepEqual(
    out.managedFonts.map((font) => font.family),
    ["Outfit"],
  );
  assert.ok(
    out.css.includes("body {") && out.css.includes("[data-theme] {"),
    "document defaults emit",
  );
});

test("malformed font declarations diagnose", () => {
  const doc = JSON.parse(JSON.stringify(minimalLanguage)) as Record<string, unknown>;
  (doc["$extensions"] as Record<string, unknown>)["spin"] = { fonts: [{ family: "", src: "" }] };
  const out = compileProject(
    { "src/app.ts": `console.log("hi");` },
    { minimal: doc },
    "migration",
    {
      emitTheme: true,
    },
  );
  const hit = out.diagnostics.find((d) => d.code === "bad-font");
  assert.ok(hit !== undefined, "bad font reported");
  deepStrictEqual(out.fail, true);
});

test("project theme supplies the token references made by styles and document defaults", () => {
  const out = compileProject(
    { "badge.primitive.ts": badgeDef, "src/app.ts": `badge({ tone: "primary" });` },
    { minimal: minimalLanguage as never },
    "migration",
    { emitTheme: true },
  );
  assert.match(out.css, /--color-text: var\(--color-neutral-900\);/);
  assert.match(out.css, /--font-style-body-size: var\(--font-size-md\);/);
  assert.match(out.css, /--font-size-md: 1rem;/);
  assert.match(out.css, /--focus-width: 2px;/);
});

test("project keyframes check against the manifest", () => {
  const def = `export const box = definePrimitive("box", { base: { animation: animate("nope", tokens.motion.duration.fast, tokens.motion.easing.standard) } });`;
  const out = compileProject(
    { "box.primitive.ts": def, "src/app.ts": `box({});` },
    { minimal: minimalLanguage as never },
    "migration",
    { animationExists: () => false },
  );
  assert.ok(
    out.diagnostics.some((d) => d.message.includes('unknown keyframes "nope"')),
    "manifest rejects",
  );
});

test("dynamic selections fail loud with the primitive and line", () => {
  const out = compileProject(
    { "badge.primitive.ts": badgeDef, "src/app.ts": `badge(opts);` },
    { minimal: minimalLanguage as never },
    "migration",
  );
  const hit = out.diagnostics.find((d) => d.code === "dynamic-selection");
  assert.ok(hit !== undefined, "dynamic call reported");
  assert.ok(hit.message.includes("src/app.ts:1"), "file and line named");
  assert.ok(hit.message.includes("badge()"), "primitive named");
  deepStrictEqual(out.fail, true);
});

test("project reports emitted keyframes, proven use only", () => {
  const def = `export const box = definePrimitive("box", { base: { animation: animate("spin", tokens.motion.duration.fast, tokens.motion.easing.standard) }, variants: { kind: { a: { animation: animate("pulse", tokens.motion.duration.fast, tokens.motion.easing.standard) } } } });`;
  const out = compileProject(
    { "box.primitive.ts": def, "src/app.ts": `box({});` },
    { minimal: minimalLanguage as never },
    "migration",
  );
  deepStrictEqual(out.keyframes, ["spin"]);
});

test("project compiles Grid patterns", () => {
  const out = compileProject(
    { "src/app.ts": `import { Grid } from "@spinjs/spinnaret";\nGrid({ columns: 2 });` },
    { minimal: minimalLanguage as never },
    "migration",
  );
  assert.ok(out.css.includes("display:grid"), "grid emits");
});

const motionFloorCount = (css: string): number =>
  [...css.matchAll(/@media \(prefers-reduced-motion: reduce\)\{/g)].length;

test("project emits one reduced-motion floor for transitions and animations", () => {
  const primitiveLonghand = `export const box = definePrimitive("box", { base: { transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.standard } });`;
  const primitiveShorthand = `export const box = definePrimitive("box", { base: { transition: { property: "opacity", duration: tokens.motion.duration.fast, easing: tokens.motion.easing.standard } } });`;
  const animation = `export const box = definePrimitive("box", { base: { animation: animate("spin", tokens.motion.duration.fast, tokens.motion.easing.standard) } });`;
  const both = `export const box = definePrimitive("box", { base: { transitionProperty: "opacity", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.standard, animation: animate("spin", tokens.motion.duration.fast, tokens.motion.easing.standard) } });`;
  const themes = { minimal: minimalLanguage as never };
  const primitive = (def: string, expected: string, keyframes: string[] = []): void => {
    const out = compileProject(
      { "box.primitive.ts": def, "src/app.ts": `box({});` },
      themes,
      "migration",
    );
    deepStrictEqual(out.diagnostics, []);
    assert.equal(motionFloorCount(out.css), 1, "floor once");
    assert.ok(out.css.includes(expected), "motion rule survives");
    deepStrictEqual(out.keyframes, keyframes);
  };
  primitive(
    primitiveLonghand,
    "transition-property:color,background-color,border-color,text-decoration-color,fill,stroke",
  );
  primitive(
    primitiveShorthand,
    "transition:opacity var(--motion-duration-fast) var(--motion-easing-standard)",
  );
  primitive(
    animation,
    "animation:spin var(--motion-duration-fast) var(--motion-easing-standard) infinite",
    ["spin"],
  );
  primitive(
    both,
    "animation:spin var(--motion-duration-fast) var(--motion-easing-standard) infinite",
    ["spin"],
  );

  const utilityLonghand = compileProject(
    {
      "src/app.ts": `import { ui } from "@spinjs/spinnaret/runtime";\nimport { tokens } from "@spinjs/theme/tokens";\nexport const a = ui({ transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.standard });`,
    },
    themes,
    "migration",
  );
  deepStrictEqual(utilityLonghand.diagnostics, []);
  assert.equal(motionFloorCount(utilityLonghand.css), 1, "utility floor once");
  assert.ok(
    utilityLonghand.css.includes(
      "transition-property:color,background-color,border-color,text-decoration-color,fill,stroke",
    ),
  );
  const utilityShorthand = compileProject(
    {
      "src/app.ts": `import { ui } from "@spinjs/spinnaret/runtime";\nimport { tokens } from "@spinjs/theme/tokens";\nexport const a = ui({ transition: [{ property: "opacity", duration: tokens.motion.duration.fast, easing: tokens.motion.easing.standard }] });`,
    },
    themes,
    "migration",
  );
  deepStrictEqual(utilityShorthand.diagnostics, []);
  assert.equal(motionFloorCount(utilityShorthand.css), 1, "utility shorthand floor once");
  assert.ok(
    utilityShorthand.css.includes(
      "transition:opacity var(--motion-duration-fast) var(--motion-easing-standard)",
    ),
  );

  const bare = compileProject(
    { "badge.primitive.ts": badgeDef, "src/app.ts": `badge({ tone: "primary" });` },
    themes,
    "migration",
  );
  deepStrictEqual(bare.keyframes, []);
  assert.equal(motionFloorCount(bare.css), 0, "motionless project adds no floor");
  assert.ok(bare.css.includes(".badge--tone-primary{"), "bare build healthy");
});

test("hidden ships in the floor", () => {
  const out = compileProject(
    { "badge.primitive.ts": badgeDef, "src/app.ts": `badge({ tone: "primary" });` },
    { minimal: minimalLanguage as never },
    "migration",
  );
  assert.ok(out.css.includes("[hidden]{display:none!important}"), "floor carries hidden");
  assert.ok(out.css.endsWith("[hidden]{display:none!important}"), "hidden raw at the tail");
});

test("reset ships in the floor", () => {
  const out = compileProject(
    { "src/app.ts": `console.log("hi");` },
    { minimal: minimalLanguage as never },
    "migration",
  );
  assert.ok(
    out.css.includes(
      "@layer reset{*,::before,::after{box-sizing:border-box;border-width:0}body{margin:0}[aria-controls]{cursor:pointer}:is([disabled],[aria-disabled=true],fieldset[disabled] *){cursor:not-allowed} a{color:inherit;text-decoration:inherit}button,input,select,optgroup,textarea,::file-selector-button{font:inherit;font-feature-settings:inherit;font-variation-settings:inherit;letter-spacing:inherit;color:inherit;border-radius:0;background-color:transparent;opacity:1}}",
    ),
    "floor carries the box model, body margin, and interaction cursors",
  );
});

test("token shortcuts resolve to true paths", () => {
  const out = compileProject(
    {
      "x.primitive.ts": `import { definePrimitive } from "@spinjs/spinnaret/runtime";\nexport const x = definePrimitive("x", { base: { color: tokens.color.text_muted, padding: tokens.spacing[4] } });`,
      "src/app.ts": `import { x } from "../x.primitive.ts";\nx({});`,
    },
    { minimal: minimalLanguage as never },
    "migration",
  );
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("color:var(--color-text-muted)"), "underscore resolves");
  assert.ok(out.css.includes("padding:var(--spacing-4)"), "numeric resolves");
});

test("ui() calls sharing declarations emit one class each", () => {
  const out = compileProject(
    {
      "src/app.ts": `import { ui } from "@spinjs/spinnaret/runtime";\nconst a = ui({ display: "flex", gap: tokens.spacing[4] });\nconst b = ui({ display: "block", gap: tokens.spacing[4] });`,
    },
    { minimal: minimalLanguage as never },
    "migration",
  );
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("@layer utilities{"), "utilities layer emits");
  const gaps = out.css.split("gap:var(--spacing-4)").length - 1;
  deepStrictEqual(gaps, 1, "shared declaration emits once");
  assert.ok(out.css.includes("display:flex"), "first display emits");
  assert.ok(out.css.includes("display:block"), "second display emits");
});

test("runtime ui() names match compiled classes", () => {
  const out = compileProject(
    {
      "src/app.ts": `import { ui } from "@spinjs/spinnaret/runtime";\nconst a = ui({ display: "flex" });`,
    },
    { minimal: minimalLanguage as never },
    "migration",
  );
  deepStrictEqual(out.diagnostics, []);
  for (const cls of runUi({ display: "flex" }).split(" ")) {
    assert.ok(out.css.includes(`.${cls}{`), `runtime class ${cls} emitted`);
  }
});

test("dynamic ui() arguments fail loud", () => {
  const out = compileProject(
    { "src/app.ts": `import { ui } from "@spinjs/spinnaret/runtime";\nconst a = ui(opts);` },
    { minimal: minimalLanguage as never },
    "migration",
  );
  const hit = out.diagnostics.find((d) => d.code === "dynamic-selection");
  assert.ok(hit !== undefined, "dynamic ui reported");
});

const tonesDef = `
import { tokens } from "@spinjs/theme/tokens";
import { definePrimitive } from "./sys.ts";
export const badge = definePrimitive("badge", {
  base: { display: "inline-flex" },
  variants: {
    tone: {
      success: { backgroundColor: tokens.color.semantic.success },
      warning: { backgroundColor: tokens.color.semantic.warning },
      error: { backgroundColor: tokens.color.semantic.error },
    },
  },
  defaultVariants: { tone: "success" },
});
`;

test("dynamic variant values emit every definition value", () => {
  const out = compileProject(
    {
      "badge.primitive.ts": tonesDef,
      "src/app.ts": `import { badge } from "./badge.primitive.ts";\nexport const a = badge({ tone: status });\n`,
    },
    { minimal: minimalLanguage as never },
    "migration",
  );
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes(".badge--tone-success{"), "success emits");
  assert.ok(out.css.includes(".badge--tone-warning{"), "warning emits");
  assert.ok(out.css.includes(".badge--tone-error{"), "error emits");
});

test("static ternary selections emit every branch", () => {
  const out = compileProject(
    {
      "badge.primitive.ts": tonesDef,
      "src/app.ts": `import { badge } from "./badge.primitive.ts";\nexport const a = badge({ tone: ok ? "success" : "error" });\n`,
    },
    { minimal: minimalLanguage as never },
    "migration",
  );
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes(".badge--tone-success{"), "success emits");
  assert.ok(out.css.includes(".badge--tone-error{"), "error emits");
});

test("dynamic ui values diagnose with the wording and keep siblings", () => {
  const out = compileProject(
    {
      "src/app.ts": `import { ui } from "@spinjs/spinnaret/runtime";\nexport const a = ui({ display: status, gap: 8 });\n`,
    },
    { minimal: minimalLanguage as never },
    "migration",
  );
  const found = out.diagnostics.filter((d) => d.code === "dynamic-selection");
  deepStrictEqual(found.length, 1);
  assert.ok(found[0]!.message.includes('dynamic value for "display"'), "names the prop");
  assert.ok(found[0]!.fix.includes("literal"), "names the finite fix");
  assert.ok(out.css.includes("gap:8px"), "sibling compiles");
});

test("static ternary ui values emit every branch", () => {
  const out = compileProject(
    {
      "src/app.ts": `import { ui } from "@spinjs/spinnaret/runtime";\nexport const a = ui({ display: ok ? "flex" : "block" });\n`,
    },
    { minimal: minimalLanguage as never },
    "migration",
  );
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("display:flex"), "flex emits");
  assert.ok(out.css.includes("display:block"), "block emits");
});

test("dynamic non-variant keys diagnose as unknown axes", () => {
  const out = compileProject(
    {
      "badge.primitive.ts": tonesDef,
      "src/app.ts": `import { badge } from "./badge.primitive.ts";\nexport const a = badge({ tone: "success", bogus: status });\n`,
    },
    { minimal: minimalLanguage as never },
    "migration",
  );
  const found = out.diagnostics.filter((d) => d.code === "unknown-variant");
  deepStrictEqual(found.length, 1);
  assert.ok(found[0]!.message.includes('"bogus"'), "names the axis");
  assert.ok(out.css.includes(".badge--tone-success{"), "proven axis emits");
});

test("multiple themes union tokens with first-wins breakpoints", () => {
  const slim = JSON.parse(JSON.stringify(minimalLanguage)) as Record<string, unknown>;
  delete (slim["color"] as Record<string, unknown>)["primary"];
  (slim["breakpoint"] as Record<string, Record<string, unknown>>)["sm"]!["$value"] = "10rem";
  const out = compileProject(
    {
      "badge.primitive.ts": badgeDef,
      "src/app.ts": `import { badge } from "./badge.primitive.ts";\nimport { ui } from "@spinjs/spinnaret/runtime";\nexport const a = badge({ tone: "primary" });\nexport const b = ui({ display: { base: "block", sm: "flex" } });\n`,
    },
    { slim: slim as never, minimal: minimalLanguage as never },
    "migration",
  );
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes(".badge--tone-primary{"), "union token resolves");
  assert.ok(out.css.includes("@media(min-width:10rem)"), "first breakpoints win");
});

test("theme emission writes one block per theme", () => {
  const out = compileProject(
    { "badge.primitive.ts": badgeDef, "src/app.ts": `badge({ tone: "primary" });` },
    { minimal: minimalLanguage as never, slim: minimalLanguage as never },
    "migration",
    { emitTheme: true },
  );
  assert.ok(out.css.includes('[data-theme="minimal"]'), "minimal block emits");
  assert.ok(out.css.includes('[data-theme="slim"]'), "slim block emits");
});

test("emitReset false drops the floor but keeps utilities", () => {
  const files = {
    "src/app.ts": `import { ui } from "@spinjs/spinnaret/runtime";\nexport const a = ui({ display: "flex" });\n`,
  };
  const themes = { minimal: minimalLanguage as never };
  const full = compileProject(files, themes, "migration", {});
  const slim = compileProject(files, themes, "migration", { emitReset: false });
  assert.ok(full.css.includes("box-sizing:border-box"), "floor present by default");
  assert.ok(full.css.length > slim.css.length, "flag drops bytes");
  assert.ok(slim.css.includes("display:flex"), "utilities survive");
});

test("emitReset false keeps motion protection for motion users", () => {
  const files = {
    "box.primitive.ts": `export const box = definePrimitive("box", { base: { transitionProperty: "opacity", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.standard } });`,
    "src/app.ts": `box({});`,
  };
  const themes = { minimal: minimalLanguage as never };
  const full = compileProject(files, themes, "migration", {});
  const slim = compileProject(files, themes, "migration", { emitReset: false });
  assert.ok(full.css.length > slim.css.length, "reset and hidden drop");
  assert.equal(motionFloorCount(slim.css), 1, "motion floor remains");
  assert.ok(slim.css.includes("transition-property:opacity"), "transition rule remains");
});

test("shipped definitions compile without definition files", () => {
  const out = compileProject(
    {
      "src/app.ts": `import { badge } from "@spinjs/primitives/badge";\nexport const a = badge({ tone: "primary" });\n`,
    },
    { minimal: minimalLanguage as never },
    "migration",
  );
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes(".badge--tone-primary{"), "shipped badge emits");
});

test("project definitions win over shipped names", () => {
  const fileDef = `
import { tokens } from "@spinjs/theme/tokens";
import { definePrimitive } from "./sys.ts";
export const badge = definePrimitive("badge", {
  base: { display: "inline-flex" },
  variants: { tone: { zebra: { color: tokens.color.text } } },
});
`;
  const out = compileProject(
    {
      "badge.primitive.ts": fileDef,
      "src/app.ts": `export const a = badge({ tone: "zebra" });\n`,
    },
    { minimal: minimalLanguage as never },
    "migration",
  );
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes(".badge--tone-zebra{"), "file definition wins");
});

test("a cached recompile is identical to a fresh one", () => {
  const files = {
    "src/app.ts": `import { ui } from "@spinjs/spinnaret";\nexport const a = ui({ display: "flex" });\n`,
  };
  const themes = { minimal: minimalLanguage as never };
  const fresh = compileProject(files, themes, "migration");
  const cache = createProjectCache();
  compileProject(files, themes, "migration", {}, cache);
  deepStrictEqual(cache.scans.size, 1, "one entry per file");
  const cached = compileProject(files, themes, "migration", {}, cache);
  deepStrictEqual(cached.css, fresh.css);
  deepStrictEqual(cached.diagnostics, fresh.diagnostics);
});

test("an edited file recompiles while the rest reuses", () => {
  const first = `import { ui } from "@spinjs/spinnaret";\nexport const a = ui({ display: "flex" });\n`;
  const files = { "src/app.ts": first, "src/other.ts": first };
  const themes = { minimal: minimalLanguage as never };
  const cache = createProjectCache();
  compileProject(files, themes, "migration", {}, cache);
  deepStrictEqual(cache.scans.size, 2);
  const edited = {
    ...files,
    "src/app.ts": `import { ui } from "@spinjs/spinnaret";\nexport const a = ui({ display: "grid" });\n`,
  };
  const out = compileProject(edited, themes, "migration", {}, cache);
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("display:grid"), "edited file emits");
  assert.ok(out.css.includes("display:flex"), "unedited file reuses");
  deepStrictEqual(cache.scans.size, 2, "no growth");
});

test("removed files leave the cache", () => {
  const file = `import { ui } from "@spinjs/spinnaret";\nexport const a = ui({ display: "flex" });\n`;
  const themes = { minimal: minimalLanguage as never };
  const cache = createProjectCache();
  compileProject({ "src/app.ts": file, "src/gone.ts": file }, themes, "migration", {}, cache);
  deepStrictEqual(cache.scans.size, 2);
  const out = compileProject({ "src/app.ts": file }, themes, "migration", {}, cache);
  deepStrictEqual(cache.scans.size, 1, "pruned");
  deepStrictEqual(out.diagnostics, []);
});

test("a theme edit re-resolves against the live theme, not the cache", () => {
  const files = {
    "src/app.ts": `import { ui } from "@spinjs/spinnaret";\nimport { tokens } from "@spinjs/theme/tokens";\nexport const a = ui({ color: tokens.color.primary });\n`,
  };
  const cache = createProjectCache();
  const full = compileProject(files, { minimal: minimalLanguage as never }, "migration", {}, cache);
  deepStrictEqual(full.diagnostics, []);
  const tiny = { spacing: { "4": { $value: "1rem", $type: "dimension" } } };
  const bare = compileProject(files, { tiny: tiny as never }, "migration", {}, cache);
  assert.ok(
    bare.diagnostics.some((d) => d.code === "unknown-token"),
    "missing token reports under the new theme",
  );
});

test("icon() calls from the brand-ui/icons virtual emit mask rules", () => {
  const files = {
    "src/app.ts": `import { icon } from "minimal-ui/icons";\nexport const a = icon("close");\n`,
  };
  const out = compileProject(files, { minimal: minimalLanguage as never }, "migration", {
    specifierPrefix: ["minimal-ui"],
    icons: {
      names: new Set(["close"]),
      defaultStyle: "outline",
      closestName: () => "close",
      stylesFor: () => ["outline"],
      glyphFor: () => ({ svg: "<path/>", viewBox: "0 0 24 24" }),
      sizeExists: (size) => size === "md",
      sizes: ["md"],
    },
  });
  assert.ok(out.css.includes(".ic-close-outline-md{"), "virtual import emits");
});

test("icon() calls emit mask rules through the brand resolver", () => {
  const files = {
    "src/app.ts": `import { icon } from "@spinjs/spinnaret";\nexport const a = icon("close");\nexport const b = icon("nope");\n`,
  };
  const out = compileProject(files, { minimal: minimalLanguage as never }, "migration", {
    icons: {
      names: new Set(["close"]),
      defaultStyle: "outline",
      closestName: () => "close",
      stylesFor: () => ["outline"],
      glyphFor: () => ({ svg: "<path/>", viewBox: "0 0 24 24" }),
      sizeExists: (size) => size === "md",
      sizes: ["md"],
    },
  });
  assert.ok(out.css.includes(".ic-close-outline-md{"), "known glyph emits");
  assert.ok(
    out.diagnostics.some((d) => d.message.includes('unknown icon "nope"')),
    "unknown glyph diagnoses",
  );
});

test("icon() sizes keep their theme variables through pruning", () => {
  const files = {
    "src/app.ts": `import { icon } from "@spinjs/spinnaret";\nexport const a = icon("close", { size: "sm" });\n`,
  };
  const out = compileProject(files, { minimal: minimalLanguage as never }, "migration", {
    emitTheme: true,
    icons: {
      names: new Set(["close"]),
      defaultStyle: "outline",
      closestName: () => "close",
      stylesFor: () => ["outline"],
      glyphFor: () => ({ svg: "<path/>", viewBox: "0 0 24 24" }),
      sizeExists: (size) => size === "sm",
      sizes: ["sm"],
    },
  });
  assert.ok(out.css.includes(".ic-close-outline-sm{"), "glyph emits");
  assert.ok(out.css.includes("--icon-sm:"), "size variable survives pruning");
});

test("the switch export resolves to the switch definition", () => {
  const files = {
    "src/app.ts": `import { switchInput } from "@spinjs/primitives";\nexport const a = switchInput({});\n`,
  };
  const out = compileProject(files, { minimal: minimalLanguage as never }, "migration");
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes(".switch{"), "switch base emits");
});

test("reversed pattern responsive keys emit the wider winner last", () => {
  const out = compileProject(
    {
      "src/app.ts": `import { Stack } from "@spinjs/spinnaret";\nexport const a = Stack({ gap: { lg: 32, base: 4, sm: 8 } });\n`,
    },
    { minimal: minimalLanguage as never },
    "migration",
  );
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.indexOf("gap:8px") > out.css.indexOf("gap:4px"), "sm follows base");
  assert.ok(out.css.indexOf("gap:32px") > out.css.indexOf("gap:8px"), "lg follows sm");
});

test("reversed ui responsive keys emit the wider winner last", () => {
  const out = compileProject(
    {
      "src/app.ts": `import { ui } from "@spinjs/spinnaret";\nexport const a = ui({ display: { lg: "grid", base: "block", sm: "flex" } });\n`,
    },
    { minimal: minimalLanguage as never },
    "migration",
  );
  deepStrictEqual(out.diagnostics, []);
  const smAt = out.css.indexOf("@media(min-width:40rem)");
  const lgAt = out.css.indexOf("@media(min-width:64rem)");
  assert.ok(smAt >= 0 && lgAt > smAt, "sm media precedes lg media");
  assert.ok(out.css.indexOf("display:grid") > lgAt, "wider declaration lands last");
});

test("an unknown pattern breakpoint reports at the authored call and keeps siblings", () => {
  const out = compileProject(
    {
      "src/app.ts": `import { Stack } from "@spinjs/spinnaret";\nexport const a = Stack({ gap: { base: 4, xxl: 99, sm: 8 } });\n`,
    },
    { minimal: minimalLanguage as never },
    "migration",
  );
  const found = out.diagnostics.filter((d) => d.code === "unknown-value");
  deepStrictEqual(found.length, 1);
  assert.ok(found[0]!.message.includes("src/app.ts"), "names the authored file");
  assert.ok(found[0]!.message.includes('"xxl"'), "names the breakpoint");
  assert.ok(found[0]!.fix.includes("sm"), "lists the valid breakpoints");
  assert.ok(out.css.includes("gap:4px"), "base sibling emits");
  assert.ok(out.css.includes("gap:8px"), "valid breakpoint emits");
});

test("a whole dynamic pattern argument reports with its line and keeps siblings", () => {
  const out = compileProject(
    {
      "src/app.ts": `import { Stack } from "@spinjs/spinnaret";\nexport function view(opts: Record<string, unknown>) {\n  return Stack(opts);\n}\nexport const b = Stack({ gap: 8 });\n`,
    },
    { minimal: minimalLanguage as never },
    "migration",
  );
  const found = out.diagnostics.filter((d) => d.code === "dynamic-selection");
  deepStrictEqual(found.length, 1);
  assert.ok(found[0]!.message.includes("src/app.ts:3:"), "reports at the authored call");
  assert.ok(found[0]!.message.includes("Stack()"), "names the pattern");
  assert.ok(found[0]!.fix.includes("literal"), "names the finite fix");
  assert.ok(out.css.includes("gap:8px"), "static sibling compiles");
});

test("a nested dynamic pattern value reports its path and keeps siblings", () => {
  const out = compileProject(
    {
      "src/app.ts": `import { Stack } from "@spinjs/spinnaret";\nexport function view(status: string) {\n  return Stack({ gap: status, width: 320 });\n}\n`,
    },
    { minimal: minimalLanguage as never },
    "migration",
  );
  const found = out.diagnostics.filter((d) => d.code === "dynamic-selection");
  deepStrictEqual(found.length, 1);
  assert.ok(found[0]!.message.includes('dynamic value for "gap"'), "names the prop");
  assert.ok(found[0]!.fix.includes("literal"), "names the finite fix");
  assert.ok(out.css.includes("width:320px"), "static sibling compiles");
});

test("module-local and finite ternary pattern values still compile", () => {
  const out = compileProject(
    {
      "src/app.ts": `import { Stack } from "@spinjs/spinnaret";\nconst gap = 8;\nexport const a = Stack({ gap, direction: ok ? "row" : "column" });\n`,
    },
    { minimal: minimalLanguage as never },
    "migration",
  );
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("gap:8px"), "module-local gap emits");
  assert.ok(out.css.includes("flex-direction:row"), "row branch emits");
  assert.ok(out.css.includes("flex-direction:column"), "column branch emits");
});

test("a renamed primitive binding re-resolves under a warm scan", () => {
  const caller = `import { shared } from "./shared.primitive.ts";\nexport const a = shared({ tone: "primary" });\n`;
  const badgeDef2 = `
import { tokens } from "@spinjs/theme/tokens";
import { definePrimitive } from "./sys.ts";
export const shared = definePrimitive("badge", {
  base: { display: "inline-flex" },
  variants: { tone: { primary: { backgroundColor: tokens.color.primary } } },
});
`;
  const chipDef = `
import { tokens } from "@spinjs/theme/tokens";
import { definePrimitive } from "./sys.ts";
export const shared = definePrimitive("chip", {
  base: { display: "inline-flex" },
  variants: { tone: { primary: { backgroundColor: tokens.color.text } } },
});
`;
  const themes = { minimal: minimalLanguage as never };
  const cache = createProjectCache();
  const first = compileProject(
    { "src/shared.primitive.ts": badgeDef2, "src/app.ts": caller },
    themes,
    "migration",
    {},
    cache,
  );
  deepStrictEqual(first.diagnostics, []);
  assert.ok(first.css.includes(".badge--tone-primary{"), "badge emits first");
  const renamed = { "src/shared.primitive.ts": chipDef, "src/app.ts": caller };
  const warm = compileProject(renamed, themes, "migration", {}, cache);
  const cold = compileProject(renamed, themes, "migration");
  deepStrictEqual(warm.diagnostics, cold.diagnostics);
  deepStrictEqual(warm.css, cold.css);
  assert.ok(
    warm.css.includes(".chip--tone-primary{"),
    "renamed definition emits under the warm cache",
  );
});

test("a theme accessor remapping re-resolves under a warm scan", () => {
  const files = {
    "src/app.ts": `import { tokens } from "@spinjs/theme/tokens";\nimport { ui } from "@spinjs/spinnaret";\nexport const a = ui({ color: tokens.color.text_muted });\n`,
  };
  const dashed = { color: { "text-muted": { $value: "#111111", $type: "color" } } };
  const underscored = { color: { text_muted: { $value: "#111111", $type: "color" } } };
  const cache = createProjectCache();
  const first = compileProject(files, { dashed: dashed as never }, "migration", {}, cache);
  deepStrictEqual(first.diagnostics, []);
  assert.ok(first.css.includes("color:var(--color-text-muted)"), "dashed path emits first");
  const warm = compileProject(files, { underscored: underscored as never }, "migration", {}, cache);
  const cold = compileProject(files, { underscored: underscored as never }, "migration");
  deepStrictEqual(warm.diagnostics, cold.diagnostics);
  deepStrictEqual(warm.css, cold.css);
  assert.ok(
    warm.css.includes("color:var(--color-text_muted)"),
    "remapped path emits under the warm cache",
  );
});

test("toStyleValue abstains on non-array bundle values instead of throwing", () => {
  for (const value of [
    { mix: 5 },
    { mix: { a: 1 } },
    { translate: 5 },
    { translate: {} },
    { axisFn: 5 },
    { scaleFn: 5 },
    { scaleFn: "ab" },
    { side: 5 },
    { calc: 5 },
    { calc: "++" },
    { calc: [5, "1px"] },
  ]) {
    deepStrictEqual(toStyleValue(value as never), null, JSON.stringify(value));
  }
  deepStrictEqual(toStyleValue({ translate: ["1px", "2px"] } as never), {
    translate: ["1px", "2px"],
  });
  deepStrictEqual(toStyleValue({ scaleFn: [2] } as never), { scaleFn: [2] });
  deepStrictEqual(
    toStyleValue({
      mix: [{ token: "color.primary" }, { token: "color.text" }, 50],
    } as never),
    { mix: [{ token: "color.primary" }, { token: "color.text" }, 50] },
  );
});

test("a malformed primitive definition reports dynamic instead of throwing", () => {
  const bad = parseDefinitions(`definePrimitive("x", { base: { color: { mix: 5 } } })`);
  deepStrictEqual(bad, { defs: [], dynamic: true });
  const arrayDef = parseDefinitions(`definePrimitive("x", [])`);
  deepStrictEqual(arrayDef, { defs: [], dynamic: true });
  const out = compileProject(
    {
      "x.primitive.ts": `definePrimitive("x", { base: { color: { mix: 5 } } })`,
      "src/app.ts": `import { ui } from "@spinjs/spinnaret";\nexport const a = ui({ color: { mix: 5 } });`,
    },
    {},
    "migration",
  );
  assert.equal(out.fail, true);
  assert.ok(
    out.diagnostics.some((d) => d.code === "not-analyzable"),
    "malformed definition is reported, not thrown",
  );
  assert.ok(
    out.diagnostics.some((d) => d.code === "unknown-value"),
    "malformed ui value is rejected, not thrown",
  );
});

test("compileProject treats null project records as an empty project", () => {
  const out = compileProject(null as never, null as never, "migration");
  deepStrictEqual(out.diagnostics, []);
  assert.equal(out.fail, false);
  assert.ok(
    out.css.startsWith("@layer reset,theme,primitives,patterns,utilities;"),
    "empty project still states the layer order",
  );
});
