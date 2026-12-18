import { test } from "bun:test";
import { ALERT_EXAMPLES } from "./alert.examples.ts";
import { assertFixtureEmits } from "./fixture-check.ts";

test("alert examples emit", () => {
  assertFixtureEmits(ALERT_EXAMPLES, "alert.examples.ts");
});
