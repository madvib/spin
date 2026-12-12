import { test } from "bun:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const read = (stem: string): string =>
  readFileSync(new URL(`./examples/${stem}.spin`, import.meta.url), "utf8");

const STEMS = readdirSync(new URL("./examples/", import.meta.url))
  .filter((file) => file.endsWith(".spin"))
  .map((file) => file.slice(0, -".spin".length))
  .sort();

test("every specimen pins its panel to the measured origin under the trigger", () => {
  for (const stem of STEMS) {
    const html = read(stem);
    const at = html.indexOf("{...ctl.Content(");
    assert.ok(at !== -1, `${stem} must spread the content bag`);
    const tag = html.slice(at, html.indexOf(">", at));
    assert.ok(
      tag.includes('position: "fixed"'),
      `${stem} must pin the panel to the anchor's measured origin`,
    );
    assert.ok(
      tag.includes("margin: 0"),
      `${stem} must zero the UA auto margin or the panel centers`,
    );
  }
});

test("every specimen draws the panel surface from utilities", () => {
  for (const stem of STEMS) {
    const html = read(stem);
    const at = html.indexOf("{...ctl.Content(");
    const tag = html.slice(at, html.indexOf(">", at));
    for (const cls of [
      "borderRadius: tokens.radius.lg",
      "borderWidth: tokens.border.width",
      "backgroundColor: tokens.color.surface_raised",
      "boxShadow: tokens.shadow.lg",
    ]) {
      assert.ok(tag.includes(cls), `${stem} must carry the ${cls} surface utility`);
    }
  }
});

test("every trigger names itself accessibly", () => {
  for (const stem of STEMS) {
    const html = read(stem);
    const at = html.indexOf("{...ctl.Trigger(");
    assert.ok(at !== -1, `${stem} must spread the trigger bag`);
    const open = html.slice(Math.max(0, at - 200), at);
    const after = html.slice(at, at + 800);
    const close = after.indexOf(">");
    const tag = open + after.slice(0, close);
    const body = after.slice(close + 1, close + 240);
    const named =
      tag.includes("aria-label") ||
      tag.includes("aria-labelledby") ||
      />([^<>]*[A-Za-z][^<>]*)</.test(after.slice(0, close + 240)) ||
      /sr-only">[^<]+</.test(body);
    assert.ok(named, `${stem} must name its trigger`);
  }
});
