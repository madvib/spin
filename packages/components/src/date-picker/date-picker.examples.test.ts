import { test } from "bun:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const read = (stem: string): string =>
  readFileSync(new URL(`./examples/${stem}.spin`, import.meta.url), "utf8");

const presentation = readFileSync(
  new URL("./date-picker.presentation.ts", import.meta.url),
  "utf8",
);

const STEMS = readdirSync(new URL("./examples/", import.meta.url))
  .filter((file) => file.endsWith(".spin"))
  .map((file) => file.slice(0, -".spin".length))
  .sort();

test("every example mounts the shared calendar", () => {
  // `appointment` is the shared calendar itself, not a consumer of it.
  for (const stem of STEMS.filter((stem) => stem !== "appointment")) {
    assert.ok(
      read(stem).includes('<include file="./appointment.spin" />'),
      `${stem} must include the shared calendar so one fix heals all grids`,
    );
  }
});

test("the calendar styles cells from live variants, never the row snapshot", () => {
  const html = read("appointment");
  for (const variant of [
    'selected: "bg-selected text-on-selected"',
    'inRange: "bg-surface-sunken"',
    'disabled: "pointer-events-none opacity-40"',
    'outside: "opacity-60"',
  ]) {
    assert.ok(
      html.includes(variant),
      `the cell bag must declare ${variant} from the live cell state`,
    );
  }
  for (const key of ["selected", "inRange", "outside", "disabled"]) {
    assert.ok(
      new RegExp(`${key}: cell\\.${key}`).test(presentation),
      `the cell slot must derive its ${key} variant from the live cell`,
    );
  }
  assert.ok(
    html.includes("s.Cell(cell,") && html.includes("s.TriggerIndicator("),
    "the grid must bind cell and trigger-indicator variant bags",
  );
  for (const stale of [
    "[data-part=",
    "@apply",
    "getCellState",
    "cell.selected",
    "cell.inRange",
    "cell.disabled",
    "cell.outside",
  ]) {
    assert.ok(
      !html.includes(stale),
      `the row object is a snapshot: ${stale} would freeze the grid`,
    );
  }
});

test("the grid carries no static columns: the bag owns the shape", () => {
  const html = read("appointment");
  assert.ok(
    !html.includes("grid-cols-"),
    "static columns would freeze the month and year views at seven",
  );
});
