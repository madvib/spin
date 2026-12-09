import { test } from "bun:test";
import { METER_EXAMPLES } from "./meter.examples.ts";
import { assertFixtureEmits } from "./fixture-check.ts";

test("meter examples emit", () => {
  assertFixtureEmits(METER_EXAMPLES, "meter.examples.ts");
});
