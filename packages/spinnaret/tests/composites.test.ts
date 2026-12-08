import { test } from "bun:test";
import assert, { deepStrictEqual } from "node:assert/strict";
import { compilePrimitive } from "../src/compiler.ts";
import { tokens } from "@spinjs/theme/tokens";

const tokenExists = (p: string): boolean =>
  [
    "color.text",
    "font.style.label.family",
    "font.style.label.size",
    "font.style.label.weight",
  ].includes(p);

const composites = {
  "font.style": {
    label: {
      family: "{font.family.body}",
      size: "{font.size.lg}",
      weight: "{font.weight.medium}",
    },
  },
};

const type = {
  base: { textStyle: "label", color: tokens.color.text },
};

test("textStyle expands a composite to declarations", () => {
  const out = compilePrimitive("type", type as never, [{}], tokenExists, { composites });
  deepStrictEqual(out.diagnostics, []);
  assert.ok(
    out.css.includes("font-family:var(--font-style-label-family)"),
    "member references style var",
  );
  assert.ok(
    out.css.includes("font-size:var(--font-style-label-size)"),
    "size references style var",
  );
  assert.ok(
    out.css.includes("font-weight:var(--font-style-label-weight)"),
    "weight references style var",
  );
  assert.ok(!out.css.includes("textStyle"), "no textStyle property leaks");
});

test("unknown composite names suggest the valid set", () => {
  const bad = { base: { textStyle: "lable" } };
  const out = compilePrimitive("type", bad as never, [{}], tokenExists, { composites });
  deepStrictEqual(out.diagnostics.length, 1);
  deepStrictEqual(out.diagnostics[0]!.code, "unknown-value");
  assert.ok(out.diagnostics[0]!.fix.includes('"label"'), "fix suggests label");
});

test("unknown composite members fail closed", () => {
  const badComposites = { "font.style": { label: { vibe: "cool" } } };
  const out = compilePrimitive("type", type as never, [{}], tokenExists, {
    composites: badComposites,
  });
  deepStrictEqual(out.diagnostics[0]!.code, "unknown-value");
});

test("composites work inside variants", () => {
  const v = {
    base: { color: tokens.color.text },
    variants: { size: { lg: { textStyle: "label" } } },
  };
  const out = compilePrimitive("type", v as never, [{ size: "lg" }], tokenExists, { composites });
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes(".type--size-lg{"), "variant emits");
  assert.ok(
    out.css.includes("font-family:var(--font-style-label-family)"),
    "composite expands in variant",
  );
});
