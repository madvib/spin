import { test } from "bun:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (stem: string): string =>
  readFileSync(new URL(`./examples/${stem}.spin`, import.meta.url), "utf8");

test("the example mounts the input with a minimal seed", () => {
  const html = read("basic");
  assert.ok(
    html.includes("dateInput({})"),
    "the example must seed nothing the component does not need",
  );
  for (const part of ["Root(", "Label(", "Control(", "Segment(", "HiddenInput("]) {
    assert.ok(html.includes(`dateIn.${part}`), `the example must bind the ${part} part`);
  }
});

test("segments highlight one at a time and placeholders read muted", () => {
  const html = read("basic");
  for (const variant of [
    "active: ui({ backgroundColor: tokens.color.primary, color: tokens.color.on_primary })",
    "placeholder: ui({ color: tokens.color.text_muted })",
    'separator: ui({ paddingInline: 0, userSelect: "none", color: tokens.color.text_muted })',
  ]) {
    assert.ok(
      html.includes(variant),
      `the segment bag must declare ${variant} from the live state`,
    );
  }
  assert.ok(
    html.includes("for={dateIn.getSegments()}") && html.includes("dateIn.Segment(row.fieldIndex,"),
    "each segment must bind its own field so the active variant follows per-segment state",
  );
});
