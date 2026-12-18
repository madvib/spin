import { test } from "bun:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const read = (stem: string): string =>
  readFileSync(new URL(`./examples/${stem}.spin`, import.meta.url), "utf8");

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

test("the grid binds the bag that owns its column shape", () => {
  const html = read("appointment");
  assert.ok(
    html.includes("datePick.Grid()"),
    "the grid must bind the Grid bag so columns follow the active view",
  );
});
