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

test("the calendar styles cells from live variants", () => {
  const html = read("appointment");
  for (const variant of [
    "selected: ui({ backgroundColor: tokens.color.selected, color: tokens.color.on_selected })",
    "inRange: ui({ backgroundColor: tokens.color.surface_sunken })",
    'disabled: ui({ pointerEvents: "none", opacity: 0.4 })',
    "outside: ui({ opacity: 0.6 })",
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
  assert.ok(
    html.includes("for={s.getCells()}") && html.includes("s.Cell(cell).text"),
    "the grid must render its cells from the live cell reader",
  );
});

test("the grid binds the bag that owns its column shape", () => {
  const html = read("appointment");
  assert.ok(
    html.includes("s.Grid()"),
    "the grid must bind the Grid bag so columns follow the active view",
  );
});
