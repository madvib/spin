import { test } from "bun:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const read = (stem: string): string =>
  readFileSync(new URL(`./examples/${stem}.spin`, import.meta.url), "utf8");

const STEMS = readdirSync(new URL("./examples/", import.meta.url))
  .filter((file) => file.endsWith(".spin"))
  .map((file) => file.slice(0, -".spin".length))
  .sort();

test("every example binds the dial quartet", () => {
  for (const stem of STEMS) {
    const html = read(stem);
    for (const part of [
      "Root(",
      "Control(",
      "Thumb(",
      "HiddenInput(",
    ]) {
      assert.ok(
        html.includes(part),
        `${stem} example must bind ${part} for the dial`,
      );
    }
  }
});

test("every thumb carries an accessible name", () => {
  for (const stem of STEMS) {
    const html = read(stem);
    assert.ok(
      html.includes("ariaLabel:") || html.includes("Label("),
      `${stem} example must name its slider via the ariaLabel arg or the label part`,
    );
  }
  assert.ok(
    read("labeled").includes("Label("),
    "labeled example must bind the label part it is named for",
  );
});

test("marked dials key marker tick color on MarkerTick variants", () => {
  const states: Record<string, string[]> = {
    basic: ["atValue"],
    labeled: ["overValue", "underValue", "atValue"],
    marks: ["overValue", "underValue", "atValue"],
  };
  for (const stem of ["basic", "labeled", "marks"]) {
    const html = read(stem);
    assert.ok(
      html.includes("Marker({ value: row"),
      `${stem} example must bind Marker per marker`,
    );
    assert.ok(
      html.includes("MarkerTick(row"),
      `${stem} example must bind MarkerTick per marker`,
    );
    for (const state of states[stem] ?? []) {
      assert.ok(
        new RegExp(`${state}:\\s*"[^"]*bg-`).test(html),
        `${stem} example must color ${state} markers via MarkerTick ${state} variant`,
      );
    }
  }
});

test("markers render their fill in markup", () => {
  for (const stem of ["basic", "labeled", "marks"]) {
    const html = read(stem);
    assert.ok(
      html.includes("top-[6%]"),
      `${stem} example must render its marker fill in markup`,
    );
  }
});

test("examples never restate what the bags own", () => {
  for (const stem of STEMS) {
    const html = read(stem);
    assert.ok(
      !html.includes("ValueText(s") &&
        !html.includes("touch-none") &&
        !html.includes("select-none") &&
        !html.includes("ml-0"),
      `${stem} example must not restate the control's touch behavior, pass the ignored valueText arg, or carry no-op margins`,
    );
  }
});
