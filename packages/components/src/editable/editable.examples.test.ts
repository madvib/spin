import { test } from "bun:test";
import assert from "node:assert/strict";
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
      html.includes("show={!s.editing}") && html.includes("s.Preview("),
      `${stem} must show the preview only while previewing`,
    );
    assert.ok(
      html.includes("show={s.editing}") && html.includes("s.Input("),
      `${stem} must show the input only while editing`,
    );
    assert.ok(
      !html.includes("[data-part=") && !html.includes("@apply"),
      `${stem} must keep visual states in part variants`,
    );
  }
});

test("the auto-resize example stacks both parts in one grid cell", () => {
  const html = read("resize");
  assert.ok(
    html.includes("relative grid"),
    "the resize area must be a grid so both parts share a cell",
  );
  assert.ok(
    html.includes("col-start-1 row-start-1"),
    "both parts must name the same cell",
  );
  assert.ok(
    html.includes('edit: "invisible"') && html.includes("s.Preview("),
    "the sizing preview must turn invisible via its edit variant while typing",
  );
  assert.ok(
    !html.includes("show={!s.editing}"),
    "gating the preview would collapse the stack the input sizes against",
  );
});
