import { test } from "bun:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const dir = new URL("./examples/", import.meta.url);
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
      html.includes("getLabelProps()"),
      `${stem} must render the label that names the field`,
    );
    assert.ok(
      html.includes("getInputProps()"),
      `${stem} must bind the typeahead input`,
    );
    assert.ok(
      html.includes("getTriggerProps()") &&
        html.includes("getClearTriggerProps()"),
      `${stem} must offer open and clear triggers`,
    );
  }
});

test("every example renders its rows through the live highlight", () => {
  for (const stem of STEMS) {
    const html = read(stem);
    assert.ok(
      html.includes("getBlocks()") && html.includes("getRows(block)") &&
        html.includes("getItemProps(row)"),
      `${stem} must render one row per option`,
    );
    assert.ok(
      html.includes('[data-part="item"][data-highlighted]'),
      `${stem} must light the highlight from the item bag's data-highlighted in <style>`,
    );
    assert.ok(
      html.includes('[data-part="item"][data-selected]'),
      `${stem} must mark committed rows from the item bag's data-selected in <style>`,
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
    html.includes("machine.valueAsString"),
    "multiple must render the committed selections: the field holds only the typed text",
  );
});

test("the directory example names the search it performs", () => {
  const html = read("directory");
  assert.ok(
    html.includes("placeholder="),
    "directory must hint the directory search in its field",
  );
});
