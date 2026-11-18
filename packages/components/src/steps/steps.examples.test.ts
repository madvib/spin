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
    assert.ok(
      html.includes("s.Root({ base:"),
      `${stem} example must bind s.Root for the stepper`,
    );
    assert.ok(
      html.includes("s.List({ base:"),
      `${stem} example must bind s.List for the tablist`,
    );
  }
});

test("every example binds the item quartet", () => {
  for (const stem of STEMS) {
    const html = read(stem);
    for (const part of [
      "s.Item(row,",
      "s.Trigger(row,",
      "s.Indicator(row,",
      "s.Separator(row,",
    ]) {
      assert.ok(
        html.includes(part),
        `${stem} example must bind ${part} for each step`,
      );
    }
  }
});

test("horizontals lay out in a row, verticals in a flow", () => {
  for (const stem of ["vertical", "verticallabels", "verticalnavigation"]) {
    assert.ok(
      styleConfig(read(stem), "s.List({ base:").includes("flow-list"),
      `${stem} example must stack its steps vertically`,
    );
  }
  for (const stem of STEMS.filter(
    (s) => s !== "vertical" && s !== "verticallabels" && s !== "verticalnavigation",
  )) {
    assert.ok(
      styleConfig(read(stem), "s.List({ base:").includes("row-list"),
      `${stem} example must lay its steps out in a row`,
    );
  }
});

test("content panels let the bag own visibility", () => {
  for (const stem of ["content", "vertical"]) {
    const html = read(stem);
    const at = html.indexOf("s.Content(s.value, {");
    assert.ok(at !== -1, `${stem} example must bind s.Content`);
    const tag = html.slice(html.lastIndexOf("<div", at), at);
    assert.ok(
      !tag.includes("hidden") && !tag.includes("class="),
      `${stem} example must not statically hide or style its content panel — the bag hides only the non-current ones`,
    );
    assert.ok(
      !styleConfig(html, "s.Content(s.value, {").includes("hidden"),
      `${stem} example must keep visibility out of the style bag`,
    );
  }
});

test("progress specimens bind the progress pair", () => {
  for (const stem of ["progress", "vertical"]) {
    const html = read(stem);
    assert.ok(
      html.includes("s.Progress({ base:"),
      `${stem} example must bind s.Progress for the bar`,
    );
    assert.ok(
      html.includes("s.ProgressFill({ base:"),
      `${stem} example must bind s.ProgressFill for the fill`,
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
    assert.ok(
      html.includes("s.PrevTrigger({ base:"),
      `${stem} example must bind s.PrevTrigger`,
    );
    assert.ok(
      html.includes("s.NextTrigger({ base:"),
      `${stem} example must bind s.NextTrigger`,
    );
  }
});

test("indicators style each state in exactly one variant key", () => {
  for (const stem of STEMS) {
    const html = read(stem);
    const indicator = styleConfig(html, "s.Indicator(row, {");
    assert.ok(
      indicator.includes("rounded-full"),
      `${stem} example must keep the indicator shape in its base bag`,
    );
    for (const state of ["upcoming", "complete", "current"]) {
      assert.strictEqual(
        (indicator.match(new RegExp(`\\b${state}:`, "g")) ?? []).length,
        1,
        `${stem} example must style the ${state} state in exactly one variant key`,
      );
    }
    const separator = styleConfig(html, "s.Separator(row, {");
    assert.strictEqual(
      (separator.match(/\bcomplete:/g) ?? []).length,
      1,
      `${stem} example must tint completed separators in exactly one variant key`,
    );
  }
});

test("examples carry no legacy styling or part bindings", () => {
  for (const stem of STEMS) {
    const html = read(stem);
    assert.ok(!html.includes("<style"), `${stem} example must not carry a style block`);
    assert.ok(!html.includes("@apply"), `${stem} example must not use @apply`);
    assert.ok(
      !/get[A-Za-z]+Props\(/.test(html),
      `${stem} example must use noun-first part calls`,
    );
    assert.ok(
      !/class="[^"]*"\s*\{\.\.\.s\./.test(html),
      `${stem} example must style parts through their style bags, not static classes`,
    );
  }
});
