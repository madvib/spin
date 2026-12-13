import { test } from "bun:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const read = (stem: string): string =>
  readFileSync(new URL(`./examples/${stem}.spin`, import.meta.url), "utf8");

const STEMS = readdirSync(new URL("./examples/", import.meta.url))
  .filter((file) => file.endsWith(".spin"))
  .map((file) => file.slice(0, -".spin".length))
  .sort();

test("every specimen spreads the part bag that owns the card position", () => {
  for (const stem of STEMS) {
    const html = read(stem);
    assert.ok(
      html.includes("{...ctl.Content("),
      `${stem} must spread the content bag that owns the position`,
    );
  }
});

test("every specimen anchors the card free of the layout", () => {
  for (const stem of STEMS) {
    const html = read(stem);
    const at = html.indexOf("{...ctl.Content(");
    assert.ok(at !== -1, `${stem} must spread the content bag`);
    const tag = html.slice(at, html.indexOf(">", at));
    assert.ok(
      tag.includes('position: "fixed", margin: 0'),
      `${stem} must pin the card to the viewport origin, not the layout`,
    );
  }
});
test("the arrow specimen shows only its two outer edges", () => {
  const html = read("with-arrow");
  assert.ok(
    html.includes(
      'borderBottomWidth: 0, borderStyle: "solid", borderColor: tokens.color.border, borderRightWidth: 0',
    ),
    "with-arrow must open the inner corner so the seam never paints",
  );
});
