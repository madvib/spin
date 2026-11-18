import { test } from "bun:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read = (stem: string): string =>
  readFileSync(new URL(`./examples/${stem}.spin`, import.meta.url), "utf8");

const STEMS = ["basic", "with-combobox"];

test("no example keeps legacy styling", () => {
  for (const stem of STEMS) {
    const html = read(stem);
    assert.ok(!html.includes("<style"), `${stem} must not use <style>`);
    assert.ok(!html.includes("@apply"), `${stem} must not use @apply`);
    assert.ok(
      !html.includes("[data-part=") && !html.includes("[data-scope="),
      `${stem} must not style data selectors`,
    );
    assert.ok(!/\.get[A-Z]\w*Props\(/.test(html), `${stem} must use noun-first parts`);
  }
});

test("the basic example wires the entry field behind its label", () => {
  const html = read("basic");
  assert.ok(
    html.includes("t.Label({") && html.includes("t.Control({") &&
      html.includes("t.Input({"),
    "basic must style the label, control and entry field",
  );
  assert.ok(
    html.includes('disabled: "opacity-50"') &&
      html.includes('focused: "ring-2 ring-border-strong"'),
    "basic must carry the label disabled and control focused variants",
  );
  assert.ok(
    html.includes("t.getTags()") && html.includes("t.Item(row,"),
    "basic must render one styled row per tag",
  );
  assert.ok(
    html.includes('highlighted: "border-primary text-primary"') &&
      html.includes('highlighted: "text-primary"'),
    "basic must light the highlight on the item and its delete trigger",
  );
  assert.ok(
    html.includes("t.ItemDeleteTrigger(row,") &&
      html.includes("t.ClearTrigger({"),
    "basic must offer per-tag and clear-all deletes",
  );
  assert.ok(
    html.includes("t.ItemInput(row,"),
    "basic must render the inline editor the double-click opens",
  );
});

test("the combobox example seeds the options its glue picks from", () => {
  const html = read("with-combobox");
  assert.ok(
    html.includes("combobox({items:"),
    "with-combobox must seed the collection, or the dropdown is permanently empty and the pick glue never fires",
  );
  assert.ok(
    html.includes("const t = tags({})") && html.includes("const c = combobox({"),
    "with-combobox must bind tags as t and combobox as c",
  );
  assert.ok(
    html.includes("t.Item(row,") && html.includes("c.Item(brow,"),
    "with-combobox must style each scope's rows through its own slot bag, not data-scope CSS",
  );
  assert.ok(
    html.includes('highlighted: "border-primary text-primary"') &&
      html.includes('highlighted: "bg-surface"'),
    "with-combobox must carry both the tag and option highlight variants",
  );
  assert.ok(
    html.includes("c.ClearTrigger({") && html.includes("t.ClearTrigger({"),
    "with-combobox must render the clear triggers each scope needs",
  );
});

test("no example pairs bare with a fill width on a block child", () => {
  const attr = ["cl", "ass", "="].join("") + '"';
  for (const stem of STEMS) {
    const html = read(stem);
    for (const chunk of html.split(attr).slice(1)) {
      const classes = chunk.slice(0, chunk.indexOf('"')).split(/\s+/);
      if (classes.includes("bare") && classes.includes("w-full")) {
        assert.fail(
          `${stem} pairs bare with w-full: the bare rule's width:auto beats the utility and the field collapses`,
        );
      }
    }
  }
});
