import { test } from "bun:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const read = (stem: string): string =>
  readFileSync(new URL(`./examples/${stem}.spin`, import.meta.url), "utf8");

const STEMS = readdirSync(new URL("./examples/", import.meta.url))
  .filter((file) => file.endsWith(".spin"))
  .map((file) => file.slice(0, -".spin".length))
  .sort();

test("every renderable group spans the full inset", () => {
  for (const stem of STEMS) {
    const html = read(stem);
    const at = html.indexOf("{...machine.Group(");
    if (at === -1) continue; // updatable includes the promise render
    const start = html.lastIndexOf("<div", at);
    const tag = html.slice(start, html.indexOf(">", at));
    assert.ok(tag.includes("fixed"), `${stem} must fix the group to the viewport inset`);
  }
});

test("every renderable row caps itself and parks on its alignment", () => {
  const marginFor = (stem: string): string =>
    stem.endsWith("left")
      ? 'marginRight: "auto"'
      : stem.endsWith("right")
        ? 'marginLeft: "auto"'
        : 'marginInline: "auto"';
  for (const stem of STEMS) {
    const html = read(stem);
    const at = html.indexOf("{...machine.Toast(row,");
    if (at === -1) continue; // updatable includes the promise render
    const start = html.lastIndexOf("<div", at);
    const tag = html.slice(start, html.indexOf(">", at));
    assert.ok(
      tag.includes("maxWidth: rem(38)"),
      `${stem} must cap the row below the viewport, or narrow screens overflow`,
    );
    assert.ok(tag.includes(marginFor(stem)), `${stem} must park the row with ${marginFor(stem)}`);
    assert.ok(
      /align(Start|Center|End):/.test(tag),
      `${stem} must park the row through an alignment variant`,
    );
  }
});

test("the action specimen renders its action trigger", () => {
  const html = read("action");
  assert.ok(
    html.includes("machine.ActionTrigger("),
    "action must spread the action trigger, or Restart fires nothing",
  );
});
