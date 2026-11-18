import { test } from "bun:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (stem: string): string =>
  readFileSync(new URL(`./examples/${stem}.spin`, import.meta.url), "utf8");

test("dropdown specimens bind the trigger-positioner-content chain", () => {
  for (const stem of ["basic", "compact"]) {
    const html = read(stem);
    assert.ok(
      html.includes("s.Trigger({"),
      `${stem} example must bind s.Trigger for the button`,
    );
    assert.ok(
      html.includes("s.Positioner({"),
      `${stem} example must bind s.Positioner for the popup`,
    );
    assert.ok(
      html.includes("s.Content({"),
      `${stem} example must bind s.Content for the listbox`,
    );
  }
});

test("every example binds items with state read from the machine", () => {
  for (const stem of ["basic", "cards", "compact", "swatches"]) {
    const html = read(stem);
    assert.ok(
      html.includes("s.Item(row,"),
      `${stem} example must bind s.Item for each theme`,
    );
    assert.ok(
      html.includes("s.getItemState(row).selected"),
      `${stem} example must read selection from getItemState`,
    );
  }
});

test("selected borders style each state in exactly one key", () => {
  for (const stem of ["cards", "swatches"]) {
    const html = read(stem);
    const at = html.indexOf("s.Item(row, {");
    const bag = html.slice(at, html.indexOf("})", at));
    const base = bag.slice(bag.indexOf("base:"), bag.indexOf("selected:"));
    assert.ok(
      !base.includes("border-primary"),
      `${stem} example must keep border color out of the static base — a static border beats the conditional in the cascade`,
    );
    assert.ok(
      /selected:\s*"border-primary ring-1 ring-primary"/.test(bag),
      `${stem} example must style the selected border via the selected variant on s.Item`,
    );
  }
});

test("examples never shadow the bag's own attributes", () => {
  for (const stem of ["basic", "cards", "compact", "swatches"]) {
    const html = read(stem);
    assert.ok(
      !html.includes("data-theme-option") &&
        !html.includes("data-swatch-theme=") &&
        !html.includes('role="option"'),
      `${stem} example must let the bag own role, data-value, and data-swatch-theme`,
    );
  }
});
