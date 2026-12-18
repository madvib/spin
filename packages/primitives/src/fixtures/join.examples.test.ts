import { test } from "bun:test";
import { JOIN_EXAMPLES } from "./join.examples.ts";
import { assertFixtureEmits } from "./fixture-check.ts";

test("join examples emit", () => {
  assertFixtureEmits(JOIN_EXAMPLES, "join.examples.ts");
});
