import { test } from "bun:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const read = (stem: string): string =>
  readFileSync(new URL(`./examples/${stem}.spin`, import.meta.url), "utf8");

const STEMS = readdirSync(new URL("./examples/", import.meta.url))
  .filter((file) => file.endsWith(".spin"))
  .map((file) => file.slice(0, -".spin".length))
  .sort();

test("every specimen opens through the trigger bag", () => {
  for (const stem of STEMS) {
    const html = read(stem);
    assert.ok(
      html.includes("{...ctl.Trigger("),
      `${stem} must open through the trigger bag that owns showModal`,
    );
  }
});

test("every specimen spreads the content bag and titles through the title bag", () => {
  for (const stem of STEMS) {
    const html = read(stem);
    assert.ok(
      html.includes("{...ctl.Content("),
      `${stem} must spread the content bag that owns the modal wiring`,
    );
    assert.ok(
      html.includes("{...ctl.Title("),
      `${stem} must title through the bag the content references`,
    );
  }
});

test("every specimen offers a close path through the close bag", () => {
  for (const stem of STEMS) {
    const html = read(stem);
    assert.ok(
      html.includes("{...ctl.Close("),
      `${stem} must close through the close bag`,
    );
  }
});
