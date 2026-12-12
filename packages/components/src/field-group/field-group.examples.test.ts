import { test } from "bun:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const read = (stem: string): string =>
  readFileSync(new URL(`./examples/${stem}.spin`, import.meta.url), "utf8");

const STEMS = readdirSync(new URL("./examples/", import.meta.url))
  .filter((file) => file.endsWith(".spin"))
  .map((file) => file.slice(0, -".spin".length))
  .sort();

test("every specimen wires label, control, and root through the bags", () => {
  for (const stem of STEMS) {
    const html = read(stem);
    assert.ok(html.includes("{...ctl.Root("), `${stem} must spread the root bag`);
    assert.ok(html.includes("{...ctl.Label("), `${stem} must label through the bag`);
    assert.ok(html.includes("{...ctl.Control("), `${stem} must control through the bag`);
  }
});

test("the error specimen carries the error part the wiring reads", () => {
  const html = read("with-error");
  assert.ok(
    html.includes("{...ctl.Error("),
    "with-error must render the error part that marks the control invalid",
  );
});
