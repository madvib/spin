import { test } from "bun:test";
import assert, { deepStrictEqual } from "node:assert/strict";
import { checkContrast } from "../src/contrast.ts";

const palette = {
  light: { "color.text": "#1a1a1a", "color.surface": "#ffffff", "color.faint": "#e8e8e8" },
};

test("passing pairs stay silent", () => {
  deepStrictEqual(checkContrast([{ fg: "color.text", bg: "color.surface" }], palette), []);
});

test("failing pairs name the pair and the mode", () => {
  const out = checkContrast([{ fg: "color.faint", bg: "color.surface" }], palette);
  deepStrictEqual(out.length, 1);
  deepStrictEqual(out[0]!.code, "low-contrast");
  assert.ok(out[0]!.message.includes("color.faint"), "names fg");
  assert.ok(out[0]!.message.includes("light"), "names mode");
  assert.ok(out[0]!.fix.length > 0, "teaches a fix");
});

test("missing palette entries fail closed, not silent", () => {
  const out = checkContrast([{ fg: "color.text", bg: "color.missing" }], palette);
  deepStrictEqual(out.length, 1);
  deepStrictEqual(out[0]!.code, "unknown-token");
});
