import { test } from "bun:test";
import { BADGE_EXAMPLES } from "./badge.examples.ts";
import { assertFixtureEmits } from "./fixture-check.ts";

test("badge examples emit", () => {
  assertFixtureEmits(BADGE_EXAMPLES, "badge.examples.ts");
});
