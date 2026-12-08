import { test } from "bun:test";
import assert from "node:assert/strict";
import { compilePattern } from "../src/patterns.ts";
import { tokens } from "@spinjs/theme/tokens";

test("grid columns expand to an equal track repeat", () => {
  const out = compilePattern({ columns: 3, gap: tokens.spacing[4] }, ["sm"]);
  assert.ok(out.css.includes("grid-template-columns:repeat(3,minmax(0,1fr))"), "columns expand");
  assert.ok(out.css.includes("display:grid") || out.css.includes("display: grid"), "grid displays");
});

test("explicit tracks mix fr numbers and auto", () => {
  const out = compilePattern({ columns: [1, "auto"] }, ["sm"]);
  assert.ok(out.css.includes("grid-template-columns:minmax(0,1fr) auto"), "tracks expand");
});
