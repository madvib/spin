import { test } from "bun:test";
import assert, { deepStrictEqual } from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (stem: string): string =>
  readFileSync(new URL(`./examples/${stem}.spin`, import.meta.url), "utf8");

const GATED = [
  "basic",
  "doubleclick",
  "inline-edit",
  "profile-field",
  "task-item",
  "title-editor",
  "with-controls",
];

test("every example gates exactly one part per mode", () => {
  for (const stem of GATED) {
    const html = read(stem);
    assert.ok(
      html.includes("show={!edit.editing}") && html.includes("edit.Preview("),
      `${stem} must show the preview only while previewing`,
    );
    assert.ok(
      html.includes("show={edit.editing}") && html.includes("edit.Input("),
      `${stem} must show the input only while editing`,
    );
    deepStrictEqual(
      html.split('hidden: ui({ visibility: "invisible" })').length - 1,
      2,
      `${stem} must bind the hidden variant on both parts so exactly one surface shows per mode`,
    );
  }
});

test("the auto-resize example stacks both parts in one grid cell", () => {
  const html = read("resize");
  assert.ok(
    html.includes('position: "relative", display: "grid"'),
    "the resize area must be a grid so both parts share a cell",
  );
  assert.ok(html.includes("gridColumn: 1, gridRow: 1"), "both parts must name the same cell");
  assert.ok(
    html.includes('edit: ui({ visibility: "invisible" })') && html.includes("edit.Preview("),
    "the sizing preview must turn invisible via its edit variant while typing",
  );
});
