import { test } from "bun:test";
import { HIDE_EXAMPLES } from "./hide.examples.ts";
import { assertFixtureEmits } from "./fixture-check.ts";

test("hide examples emit", () => {
  assertFixtureEmits(HIDE_EXAMPLES, "hide.examples.ts");
});
