import { test } from "bun:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const read = (stem: string): string =>
  readFileSync(new URL(`./examples/${stem}.spin`, import.meta.url), "utf8");

const STEMS = readdirSync(new URL("./examples/", import.meta.url))
  .filter((file) => file.endsWith(".spin"))
  .map((file) => file.slice(0, -".spin".length))
  .sort();

test("every specimen carries triggers, panels, and chevrons through the bags", () => {
  for (const stem of STEMS) {
    const html = read(stem);
    assert.ok(html.includes("{...ctl.Trigger("), `${stem} must trigger through the bag`);
    assert.ok(html.includes("{...ctl.Panel("), `${stem} must panel through the bag`);
    assert.ok(html.includes("{...ctl.Chevron("), `${stem} must rotate through the bag`);
  }
});

test("the multiple specimen declares its mode and disabled values on the root", () => {
  const html = read("multiple");
  assert.ok(html.includes("multiple"), "multiple specimen must opt into multiple mode");
  assert.ok(
    html.includes("data-disabled-values="),
    "multiple specimen must declare disabled values where attach reads them",
  );
});
