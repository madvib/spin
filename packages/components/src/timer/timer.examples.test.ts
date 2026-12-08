import { test } from "bun:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (stem: string): string =>
  readFileSync(new URL(`./examples/${stem}.spin`, import.meta.url), "utf8");

test("workout example renders separators between units", () => {
  const html = read("workout");
  assert.ok(
    html.includes("machine.Separator("),
    "workout example must use machine.Separator for unit separators",
  );
  assert.ok(
    html.includes("machine.Separator({ after: unit.type, last: unit.last }, {") &&
      html.includes('last: ui({ display: "none" })'),
    "workout example must pass after/last to machine.Separator and hide the trailing mark via its last variant",
  );
});

test("every controlled example wires resume", () => {
  for (const stem of [
    "basic",
    "card",
    "compact",
    "countdown",
    "labels",
    "large",
    "pomodoro",
    "workout",
  ]) {
    assert.ok(
      read(stem).includes('machine.ActionTrigger({ action: "resume" }, {') &&
        read(stem).includes("resume:"),
      `${stem} example must wire a resume trigger so pause is reversible`,
    );
  }
});

test("card example renders the progress fill", () => {
  const html = read("card");
  assert.ok(
    html.includes("machine.Progress(") && html.includes("running:") && html.includes("paused:"),
    "card example must render machine.Progress with its run-state variants",
  );
});

test("every unit display separates its units", () => {
  for (const stem of ["basic", "card", "countdown", "labels", "large", "pomodoro", "workout"]) {
    const html = read(stem);
    assert.ok(
      html.includes("machine.Separator({ after: unit.type, last: unit.last }, {") &&
        html.includes('last: ui({ display: "none" })'),
      `${stem} example must separate units with after/last separators and key the trailing mark on the last variant`,
    );
  }
});
