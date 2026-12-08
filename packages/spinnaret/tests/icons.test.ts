import { test } from "bun:test";
import assert, { deepStrictEqual } from "node:assert/strict";
import { icon } from "../src/values.ts";
import { compileIcon, type IconResolver } from "../src/icons.ts";

const RESOLVER: IconResolver = {
  names: new Set(["close", "menu"]),
  defaultStyle: "outline",
  closestName: (name) => (name === "clas" ? "close" : null),
  stylesFor: (name) => (name === "close" ? ["outline", "filled"] : ["outline"]),
  glyphFor: (name, style) =>
    name === "close" && style === "outline"
      ? { svg: "<path d='M0 0h24v24H0z'/>", viewBox: "0 0 24 24" }
      : { error: `no glyph for "${name}" in "${style}"` },
  sizeExists: (size) => ["sm", "md", "lg"].includes(size),
  sizes: ["sm", "md", "lg"],
};

test("icon() names one atomic class with brand-matched fallbacks", () => {
  deepStrictEqual(icon("close"), "ic-close-outline-md");
  deepStrictEqual(icon("close", { style: "filled", size: "sm" }), "ic-close-filled-sm");
});

test("compileIcon emits the mask rule for a known glyph", () => {
  const out = compileIcon("a.ts", "close", undefined, undefined, RESOLVER);
  deepStrictEqual(out.diagnostics, []);
  deepStrictEqual(out.cls, "ic-close-outline-md");
  assert.ok(out.css.includes(".ic-close-outline-md{"), "atomic selector");
  assert.ok(out.css.includes("mask-image:url(\"data:image/svg+xml,"), "mask data uri");
  assert.ok(out.css.includes("width:var(--icon-md)"), "theme size");
  assert.ok(out.css.includes("background-color:currentColor"), "inherited ink");
});

test("compileIcon diagnoses unknown names, styles, and sizes", () => {
  const unknown = compileIcon("a.ts", "clas", undefined, undefined, RESOLVER);
  deepStrictEqual(unknown.css, "");
  assert.ok(unknown.diagnostics[0]?.message.includes('unknown icon "clas"'));
  assert.ok(unknown.diagnostics[0]?.fix?.includes("close"));
  const style = compileIcon("a.ts", "menu", "filled", undefined, RESOLVER);
  deepStrictEqual(style.css, "");
  assert.ok(style.diagnostics[0]?.message.includes('ships no "filled" style'));
  const size = compileIcon("a.ts", "close", undefined, "xl", RESOLVER);
  deepStrictEqual(size.css, "");
  assert.ok(size.diagnostics[0]?.message.includes('unknown icon size "xl"'));
});
