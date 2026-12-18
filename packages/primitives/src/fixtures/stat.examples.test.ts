import { test } from "bun:test";
import { STAT_EXAMPLES } from "./stat.examples.ts";
import { assertFixtureEmits } from "./fixture-check.ts";

test("stat examples emit", () => {
  assertFixtureEmits(STAT_EXAMPLES, "stat.examples.ts");
});
