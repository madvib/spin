import { test } from "bun:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const read = (stem: string): string =>
  readFileSync(new URL(`./examples/${stem}.spin`, import.meta.url), "utf8");

const STEMS = readdirSync(new URL("./examples/", import.meta.url))
  .filter((file) => file.endsWith(".spin"))
  .map((file) => file.slice(0, -".spin".length))
  .sort();

test("every example wires the typeahead behind its label", () => {
  for (const stem of STEMS) {
    const html = read(stem);
    assert.ok(
      html.includes("combo.Label({") && html.includes("combo.Input({"),
      `${stem} must style the label and the typeahead input`,
    );
    assert.ok(
      html.includes("combo.Trigger({") && html.includes("combo.ClearTrigger({"),
      `${stem} must style the open and clear triggers`,
    );
    assert.ok(
      html.includes('disabled: ui({ opacity: 0.5, cursor: "not-allowed" })') &&
        html.includes("focused: ui({ color: tokens.color.primary })"),
      `${stem} must carry the label's disabled and focused variants`,
    );
    assert.ok(
      html.includes("invalid: ui({ borderColor: tokens.color.border_strong })") &&
        html.includes("open: ui({ borderColor: tokens.color.primary })"),
      `${stem} must carry the input's invalid and open variants`,
    );
    assert.ok(
      html.includes("open: ui({ rotate: 180 })"),
      `${stem} must rotate the trigger indicator when open`,
    );
  }
});

test("every example renders its rows through the live highlight", () => {
  for (const stem of STEMS) {
    const html = read(stem);
    assert.ok(
      html.includes("combo.getBlocks()") &&
        html.includes("combo.getRows(block)") &&
        html.includes("combo.Item(row,"),
      `${stem} must render one styled row per option`,
    );
    assert.ok(
      html.includes("highlighted: ui({ backgroundColor: tokens.color.surface })"),
      `${stem} must light the highlight from the item bag's highlighted variant`,
    );
    assert.ok(
      html.includes("selected: ui({ color: tokens.color.primary })"),
      `${stem} must mark committed rows from the item bag's selected variant`,
    );
    assert.ok(
      html.includes('disabled: ui({ cursor: "not-allowed", opacity: 0.5 })') &&
        html.includes('empty: ui({ display: "none" })'),
      `${stem} must carry the item disabled and list empty variants`,
    );
    assert.ok(
      html.includes("selected: ui({ display: \"inline-block\", scale: 1 })"),
      `${stem} must reveal the item indicator for selected rows`,
    );
  }
});

test("the multiple example reads out its committed selections", () => {
  const html = read("multiple");
  assert.ok(html.includes("multiple: true"), "multiple must run the machine in multiple mode");
  assert.ok(
    html.includes("combo.valueAsString") && html.includes("combo.hasSelectedItems"),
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
