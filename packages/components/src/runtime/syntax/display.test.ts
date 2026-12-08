import { test } from "bun:test";
import assert from "node:assert/strict";
import { formatExampleHtml, tokenizeHtml } from "./display.ts";

/** The viewer shows formatted source with each token wearing its kind.
 * These pin the displayed output for the shapes that broke it: spreads,
 * spaced show={...} expressions, and case kept as authored. Copy is
 * exact source and is not what is tested here. */

const kinds = (html: string): string[] =>
  tokenizeHtml(html).map((t) => `${t.type}:${t.value}`);

test("a spread is one expression token, not an attribute name", () => {
  const tokens = kinds(`<div {...slider.Root()}>`);
  assert(tokens.includes(`expr:{...slider.Root()}`), tokens.join(" "));
  assert(!tokens.some((t) => t.startsWith("attr:")), tokens.join(" "));
});

test("a spaced show expression survives formatting whole", () => {
  const shown = formatExampleHtml(
    `<div show={ratingGroup.value - ratingGroup.value % 1 === 4}>x</div>`,
  );
  assert(
    shown.includes(`show={ratingGroup.value - ratingGroup.value % 1 === 4}`),
    shown,
  );
});

test("attribute case survives display", () => {
  const shown = formatExampleHtml(`<div {...slider.Root()}></div>`);
  assert.equal(shown, `<div {...slider.Root()}></div>`);
});

test("an inline expression is code, not prose", () => {
  const tokens = kinds(`<div>{slider.valueText}</div>`);
  assert(tokens.includes(`expr:{slider.valueText}`), tokens.join(" "));
});

test("a bare brace value displays exactly as authored", () => {
  // No quotes added: the viewer formats whitespace, never spelling,
  // so `as={row}` displays `as={row}` and copy stays trivially exact.
  const shown = formatExampleHtml(
    `<template for={x.getItems()} as={row} key={row}></template>`,
  );
  assert(shown.includes(`as={row}`), shown);
});

test("a .spin SFC formats into separated, readable sections", () => {
  const source = `<script lang="ts">
  import { ctl } from "@spinjs/components";

  const c = ctl.button();
</script>
<div {...ctl.Root()}
 class="a">
  <span>Hi</span>
  <button type="button" class="button-primary" id="save">Save</button>
</div>
<style>
  .a {
    color: red;
  }
</style>`;
  const shown = formatExampleHtml(source);
  assert.equal(
    shown,
    `<script lang="ts">
import { ctl } from "@spinjs/components";

const c = ctl.button();
</script>

<div {...ctl.Root()} class="a">
  <span>Hi</span>
  <button type="button" class="button-primary" id="save">Save</button>
</div>

<style>
.a {
  color: red;
}
</style>`,
  );
  assert.equal(formatExampleHtml(shown), shown);
});

test("self-closing includes, wrapped long attributes and spaced spreads format exactly", () => {
  const source = `<include file="./basic.spin" />
<div class="row row-span-2 col-span-4 gap-6 rounded-xl border border-subtle bg-surface p-6" {...machine.Dropzone({ disabled: true })}>
  <span>Drop here</span>
</div>`;
  const expected = `<include file="./basic.spin" />
<div
  class="row row-span-2 col-span-4 gap-6 rounded-xl border border-subtle bg-surface p-6"
  {...machine.Dropzone({ disabled: true })}
>
  <span>Drop here</span>
</div>`;
  assert.equal(formatExampleHtml(source), expected);
  assert.equal(formatExampleHtml(expected), expected);
});
