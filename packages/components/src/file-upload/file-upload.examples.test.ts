import { test } from "bun:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const read = (stem: string): string =>
  readFileSync(new URL(`./examples/${stem}.spin`, import.meta.url), "utf8");

const STEMS = readdirSync(new URL("./examples/", import.meta.url))
  .filter((file) => file.endsWith(".spin"))
  .map((file) => file.slice(0, -".spin".length))
  .sort();

test("every example wires the dropzone as a labelled button", () => {
  for (const stem of STEMS) {
    const html = read(stem);
    for (const part of ["Dropzone(", "Label(", "HiddenInput("]) {
      assert.ok(
        html.includes(`s.${part}`),
        `${stem} must bind the ${part} part`,
      );
    }
    assert.ok(
      !html.includes("[data-part=") && !html.includes("@apply"),
      `${stem} must style drag and focus through part variants`,
    );
  }
});

test("every example renders the file rows it accepts", () => {
  for (const stem of STEMS) {
    const html = read(stem);
    assert.ok(
      html.includes("s.getAcceptedRows()") && html.includes("s.Item(row,"),
      `${stem} must list one row per accepted file`,
    );
    assert.ok(
      html.includes("s.ItemDeleteTrigger(row,"),
      `${stem} must offer a delete trigger per row`,
    );
  }
});

test("the paste example names the paste path its dropzone now honors", () => {
  const html = read("paste");
  assert.ok(
    html.toLowerCase().includes("paste"),
    "the paste specimen must promise pasting",
  );
});
