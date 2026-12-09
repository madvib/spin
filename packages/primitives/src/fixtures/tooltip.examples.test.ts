import { test } from "bun:test";
import { TOOLTIP_EXAMPLES } from "./tooltip.examples.ts";
import { assertFixtureEmits } from "./fixture-check.ts";

test("tooltip examples emit", () => {
  assertFixtureEmits(TOOLTIP_EXAMPLES, "tooltip.examples.ts");
});
