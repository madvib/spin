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
    assert.ok(
      html.includes(`s.${part}`),
      `the example must bind the ${part} part`,
    );
  }
  assert.ok(
    !/get\w*Props\(/.test(html),
    "the example must bind noun-first part bags, not legacy prop getters",
  );
});

test("segments highlight one at a time and placeholders read muted", () => {
  const html = read("basic");
  for (const variant of [
    'active: "bg-primary text-on-primary"',
    'placeholder: "text-muted"',
    'separator: "px-0 select-none text-muted"',
  ]) {
    assert.ok(
      html.includes(variant),
      `the segment bag must declare ${variant} from the live state`,
    );
  }
  assert.ok(
    !html.includes("[data-part=") && !html.includes("@apply"),
    "visual conditions belong in part variants, not descendant selectors",
  );
  assert.ok(
    !html.includes("machine.activeSegment"),
    "whole-input focus must not drive the segment highlight",
  );
});
