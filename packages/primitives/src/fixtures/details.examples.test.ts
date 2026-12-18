import { test } from "bun:test";
import { DETAILS_EXAMPLES } from "./details.examples.ts";
import { assertFixtureEmits } from "./fixture-check.ts";

test("details examples emit", () => {
  assertFixtureEmits(DETAILS_EXAMPLES, "details.examples.ts");
});
