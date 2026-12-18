import { test } from "bun:test";
import { HR_EXAMPLES } from "./hr.examples.ts";
import { assertFixtureEmits } from "./fixture-check.ts";

test("hr examples emit", () => {
  assertFixtureEmits(HR_EXAMPLES, "hr.examples.ts");
});
