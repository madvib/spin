import { test } from "bun:test";
import { ICON_EXAMPLES } from "./icon.examples.ts";
import { assertFixtureEmits } from "./fixture-check.ts";

test("icon examples emit", () => {
  assertFixtureEmits(ICON_EXAMPLES, "icon.examples.ts");
});
