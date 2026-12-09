import { test } from "bun:test";
import { SWATCH_EXAMPLES } from "./swatch.examples.ts";
import { assertFixtureEmits } from "./fixture-check.ts";

test("swatch examples emit", () => {
  assertFixtureEmits(SWATCH_EXAMPLES, "swatch.examples.ts");
});
