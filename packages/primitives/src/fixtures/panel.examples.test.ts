import { test } from "bun:test";
import { PANEL_EXAMPLES } from "./panel.examples.ts";
import { assertFixtureEmits } from "./fixture-check.ts";

test("panel examples emit", () => {
  assertFixtureEmits(PANEL_EXAMPLES, "panel.examples.ts");
});
