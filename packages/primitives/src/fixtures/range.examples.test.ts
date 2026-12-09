import { test } from "bun:test";
import { RANGE_EXAMPLES } from "./range.examples.ts";
import { assertFixtureEmits } from "./fixture-check.ts";

test("range examples emit", () => {
  assertFixtureEmits(RANGE_EXAMPLES, "range.examples.ts");
});
