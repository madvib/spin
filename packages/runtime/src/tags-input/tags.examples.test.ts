import { test } from "bun:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read = (stem: string): string =>
  readFileSync(new URL(`./examples/${stem}.spin`, import.meta.url), "utf8");

test("the basic example wires the entry field behind its label", () => {
  const html = read("basic");
  assert.ok(
    html.includes("t.Label({") && html.includes("t.Control({") && html.includes("t.Input({"),
    "basic must style the label, control and entry field",
  );
  assert.ok(
    html.includes("disabled: ui({ opacity: 0.5 })") &&
      html.includes("focused: ui({ boxShadow: outset(0, 0, 0, 2, tokens.color.border_strong) })"),
    "basic must carry the label disabled and control focused variants",
  );
  assert.ok(
    html.includes("t.getTags()") && html.includes("t.Item(row,"),
    "basic must render one styled row per tag",
  );
  assert.ok(
    html.includes(
      "highlighted: ui({ borderColor: tokens.color.primary, color: tokens.color.primary })",
    ) && html.includes("highlighted: ui({ color: tokens.color.primary })"),
    "basic must light the highlight on the item and its delete trigger",
  );
  assert.ok(
    html.includes("t.ItemDeleteTrigger(row,") && html.includes("t.ClearTrigger({"),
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
    /combobox\(\{\s*items:/.test(html),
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
    html.includes(
      "highlighted: ui({ borderColor: tokens.color.primary, color: tokens.color.primary })",
    ) && html.includes("highlighted: ui({ backgroundColor: tokens.color.surface })"),
    "with-combobox must carry both the tag and option highlight variants",
  );
  assert.ok(
    html.includes("c.ClearTrigger({") && html.includes("t.ClearTrigger({"),
    "with-combobox must render the clear triggers each scope needs",
  );
});
