import { test } from "bun:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const read = (stem: string): string =>
  readFileSync(new URL(`./examples/${stem}.spin`, import.meta.url), "utf8");

const STEMS = readdirSync(new URL("./examples/", import.meta.url))
  .filter((file) => file.endsWith(".spin"))
  .map((file) => file.slice(0, -".spin".length))
  .sort();


test("every authored example is free of legacy styling", () => {
  for (const stem of STEMS) {
    const html = read(stem);
    assert.ok(!html.includes("<style"), `${stem} must not use <style>`);
    assert.ok(!html.includes("@apply"), `${stem} must not use @apply`);
    assert.ok(
      !html.includes("[data-part=") && !html.includes("[data-state="),
      `${stem} must not style data selectors`,
    );
    assert.ok(!/\.get[A-Z]\w*Props\(/.test(html), `${stem} must use noun-first parts`);
    assert.ok(
      !/class="[^"]*"\s+\{\.\.\.s\./.test(html) &&
        !/class=\{[^}]*\}\s+\{\.\.\.s\./.test(html),
      `${stem} must move part classes into style bags`,
    );
  }
});

test("every example wires the typeahead behind its label", () => {
  for (const stem of STEMS) {
    const html = read(stem);
    assert.ok(
      html.includes("s.Label({") && html.includes("s.Input({"),
      `${stem} must style the label and the typeahead input`,
    );
    assert.ok(
      html.includes("s.Trigger({") && html.includes("s.ClearTrigger({"),
      `${stem} must style the open and clear triggers`,
    );
    assert.ok(
      html.includes('disabled: "opacity-50 cursor-not-allowed"') &&
        html.includes('focused: "text-primary"'),
      `${stem} must carry the label's disabled and focused variants`,
    );
    assert.ok(
      html.includes('invalid: "border-strong"') &&
        html.includes('open: "border-primary"'),
      `${stem} must carry the input's invalid and open variants`,
    );
    assert.ok(
      html.includes('open: "rotate-180"'),
      `${stem} must rotate the trigger indicator when open`,
    );
  }
});

test("every example renders its rows through the live highlight", () => {
  for (const stem of STEMS) {
    const html = read(stem);
    assert.ok(
      html.includes("s.getBlocks()") && html.includes("s.getRows(block)") &&
        html.includes("s.Item(row,"),
      `${stem} must render one styled row per option`,
    );
    assert.ok(
      html.includes('highlighted: "bg-surface"'),
      `${stem} must light the highlight from the item bag's highlighted variant`,
    );
    assert.ok(
      html.includes('selected: "text-primary"'),
      `${stem} must mark committed rows from the item bag's selected variant`,
    );
    assert.ok(
      html.includes('disabled: "cursor-not-allowed opacity-50"') &&
        html.includes('empty: "hidden"'),
      `${stem} must carry the item disabled and list empty variants`,
    );
    assert.ok(
      html.includes('selected: "scale-100 opacity-100"'),
      `${stem} must reveal the item indicator for selected rows`,
    );
  }
});

test("the multiple example reads out its committed selections", () => {
  const html = read("multiple");
  assert.ok(
    html.includes("multiple: true"),
    "multiple must run the machine in multiple mode",
  );
  assert.ok(
    html.includes("s.valueAsString") && html.includes("s.hasSelectedItems"),
    "multiple must render the committed selections: the field holds only the typed text",
  );
});

test("the directory example names the search it performs", () => {
  const html = read("directory");
  assert.ok(
    html.includes('placeholder="Search directory..."'),
    "directory must hint the directory search in its field",
  );
});
