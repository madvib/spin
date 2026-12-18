import { test } from "bun:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const read = (stem: string): string =>
  readFileSync(new URL(`./examples/${stem}.spin`, import.meta.url), "utf8");

const STEMS = readdirSync(new URL("./examples/", import.meta.url))
  .filter((file) => file.endsWith(".spin"))
  .map((file) => file.slice(0, -".spin".length))
  .sort();

test("every example wires the spinbutton behind its label", () => {
  for (const stem of STEMS) {
    const html = read(stem);
    assert.ok(
      html.includes("num.Label("),
      `${stem} must render the label that names the field`,
    );
    assert.ok(
      html.includes("num.Input("),
      `${stem} must bind the spinbutton contract`,
    );
    assert.ok(
      html.includes("num.DecrementTrigger(") &&
        html.includes("num.IncrementTrigger("),
      `${stem} must offer both spin triggers`,
    );
  }
});

test("the scrub specimen binds the rail and its cursor", () => {
  for (const stem of ["scrubber"]) {
    const html = read(stem);
    assert.ok(
      html.includes("num.Scrubber("),
      `${stem} must bind the scrub rail`,
    );
    assert.ok(
      html.includes("num.Cursor("),
      `${stem} must render the cursor the rail places`,
    );
  }
});
