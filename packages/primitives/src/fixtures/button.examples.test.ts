import { test } from "bun:test";
import { BUTTON_EXAMPLES } from "./button.examples.ts";
import { assertFixtureEmits } from "./fixture-check.ts";

test("button examples emit", () => {
  assertFixtureEmits(BUTTON_EXAMPLES, "button.examples.ts");
});
