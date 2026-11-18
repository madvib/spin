import { test } from "bun:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const read = (stem: string): string =>
  readFileSync(new URL(`./examples/${stem}.spin`, import.meta.url), "utf8");

const STEMS = readdirSync(new URL("./examples/", import.meta.url))
  .filter((file) => file.endsWith(".spin"))
  .map((file) => file.slice(0, -".spin".length))
  .sort();


test("every specimen carries the full eight-handle resize frame", () => {
  for (const stem of STEMS) {
    const html = read(stem);
    for (const edge of ["n", "s", "e", "w", "ne", "nw", "se", "sw"]) {
      assert.ok(
        html.includes(`s.ResizeTrigger("${edge}"`),
        `${stem} must wire the ${edge} resize handle`,
      );
    }
  }
});

test("every resize handle zeros the button padding and the bottom corners seat at the edge", () => {
  for (const stem of STEMS) {
    const lines = read(stem)
      .split("\n")
      .filter((line) => line.includes("ResizeTrigger("));
    assert.strictEqual(lines.length, 8, `${stem} must render eight handles`);
    for (const line of lines) {
      assert.ok(
        line.includes("bare"),
        `${stem} must zero the button padding or the handle inflates to 32px: ${line.trim().slice(0, 80)}`,
      );
      assert.ok(
        !line.includes("bottom-1") && !line.includes("bottom-2"),
        `${stem} must seat the south handles at the edge, not float above it: ${line.trim().slice(0, 80)}`,
      );
    }
  }
});

test("every specimen dims, shrinks, and clips the closed and minimized stages", () => {
  for (const stem of STEMS) {
    const html = read(stem);
    assert.ok(
      html.includes('closed: "pointer-events-none invisible scale-95 opacity-0"'),
      `${stem} must dim and shrink the closed panel through the content variant`,
    );
    assert.ok(
      html.includes('minimized: "h-12 overflow-hidden"'),
      `${stem} must clip the minimized panel to its header`,
    );
    assert.ok(
      html.includes('maximized: "h-full w-full"'),
      `${stem} must fill the stage when maximized`,
    );
    assert.ok(
      html.includes('dragging: "cursor-grabbing"'),
      `${stem} must show the grab cursor while dragging`,
    );
    assert.ok(
      !html.includes("@apply") && !html.includes("[data-part="),
      `${stem} must keep stage styling in part variants`,
    );
  }
});
