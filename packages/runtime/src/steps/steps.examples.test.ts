import { test } from "bun:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const read = (stem: string): string =>
  readFileSync(new URL(`./examples/${stem}.spin`, import.meta.url), "utf8");

const STEMS = readdirSync(new URL("./examples/", import.meta.url))
  .filter((file) => file.endsWith(".spin"))
  .map((file) => file.slice(0, -".spin".length))
  .sort();

const styleConfig = (html: string, call: string): string => {
  const at = html.indexOf(call);
  assert.ok(at !== -1, `${call} must be present`);
  const open = html.indexOf("{", at);
  let depth = 0;
  for (let i = open; i < html.length; i += 1) {
    if (html[i] === "{") depth += 1;
    else if (html[i] === "}" && --depth === 0) return html.slice(open, i + 1);
  }
  throw new Error(`unterminated style config for ${call}`);
};

test("every example binds the stepper root and list", () => {
  for (const stem of STEMS) {
    const html = read(stem);
    assert.ok(html.includes("stepper.Root({ base:"), `${stem} example must bind stepper.Root for the stepper`);
    assert.ok(html.includes("stepper.List({ base:"), `${stem} example must bind stepper.List for the tablist`);
  }
});

test("every example binds the item quartet", () => {
  for (const stem of STEMS) {
    const html = read(stem);
    for (const part of ["stepper.Item(row,", "stepper.Trigger(row,", "stepper.Indicator(row,", "stepper.Separator(row,"]) {
      assert.ok(html.includes(part), `${stem} example must bind ${part} for each step`);
    }
  }
});

test("horizontals lay out in a row, verticals in a flow", () => {
  for (const stem of ["vertical", "verticallabels", "verticalnavigation"]) {
    assert.ok(
      styleConfig(read(stem), "stepper.List({ base:").includes('flexDirection: "column"'),
      `${stem} example must stack its steps vertically`,
    );
  }
  for (const stem of STEMS.filter(
    (s) => s !== "vertical" && s !== "verticallabels" && s !== "verticalnavigation",
  )) {
    assert.ok(
      styleConfig(read(stem), "stepper.List({ base:").includes("columnGap"),
      `${stem} example must lay its steps out in a row`,
    );
  }
});

test("every step renders its own content panel through its style bag", () => {
  for (const stem of ["content", "vertical"]) {
    const html = read(stem);
    assert.ok(
      html.includes("stepper.Content(row, {"),
      `${stem} example must bind stepper.Content for each step row`,
    );
    assert.ok(
      styleConfig(html, "stepper.Content(row, {").includes("base:"),
      `${stem} example must style its content panels through the bag`,
    );
    assert.ok(
      html.includes("{stepper.getItemTitle(row)}"),
      `${stem} example must show each step's title in its own panel`,
    );
  }
});

test("progress specimens bind the progress pair", () => {
  for (const stem of ["progress", "vertical"]) {
    const html = read(stem);
    assert.ok(
      html.includes("stepper.Progress({ base:"),
      `${stem} example must bind stepper.Progress for the bar`,
    );
    assert.ok(
      html.includes("stepper.ProgressFill({ base:"),
      `${stem} example must bind stepper.ProgressFill for the fill`,
    );
  }
});

test("driven specimens bind both step buttons", () => {
  for (const stem of [
    "basic",
    "content",
    "navigation",
    "progress",
    "segmented",
    "vertical",
    "verticalnavigation",
  ]) {
    const html = read(stem);
    assert.ok(html.includes("stepper.PrevTrigger({ base:"), `${stem} example must bind stepper.PrevTrigger`);
    assert.ok(html.includes("stepper.NextTrigger({ base:"), `${stem} example must bind stepper.NextTrigger`);
  }
});

test("indicators style each state in exactly one variant key", () => {
  for (const stem of STEMS) {
    const html = read(stem);
    const indicator = styleConfig(html, "stepper.Indicator(row, {");
    assert.ok(
      indicator.includes("borderRadius: tokens.radius.full"),
      `${stem} example must keep the indicator shape in its base bag`,
    );
    for (const state of ["upcoming", "complete", "current"]) {
      assert.strictEqual(
        (indicator.match(new RegExp(`\\b${state}:`, "g")) ?? []).length,
        1,
        `${stem} example must style the ${state} state in exactly one variant key`,
      );
    }
    const separator = styleConfig(html, "stepper.Separator(row, {");
    assert.strictEqual(
      (separator.match(/\bcomplete:/g) ?? []).length,
      1,
      `${stem} example must tint completed separators in exactly one variant key`,
    );
  }
});
