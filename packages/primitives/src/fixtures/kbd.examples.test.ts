import { test } from "bun:test";
import { KBD_EXAMPLES } from "./kbd.examples.ts";
import { assertFixtureEmits } from "./fixture-check.ts";

test("kbd examples emit", () => {
  assertFixtureEmits(KBD_EXAMPLES, "kbd.examples.ts");
});
