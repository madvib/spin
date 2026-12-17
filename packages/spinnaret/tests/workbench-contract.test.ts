import { test } from "bun:test";
import assert, { strictEqual } from "node:assert/strict";
import { editorFor, valueError } from "../src/workbench/contract.ts";

test("a color token edits as a color and accepts hex values", () => {
  strictEqual(editorFor("color", "color.text"), "color");
  strictEqual(valueError("color", "#1a2b3c"), undefined);
  strictEqual(valueError("color", "#1a2b3c80"), undefined);
});

test("a dimension token edits as a dimension and rejects a non-length", () => {
  strictEqual(editorFor("dimension", "spacing.4"), "dimension");
  strictEqual(valueError("dimension", "1.5rem"), undefined);
  assert.match(valueError("dimension", "wide")!, /px, rem, em or %/);
});
