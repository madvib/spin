import { test } from "bun:test";
import { LABEL_EXAMPLES } from "./label.examples.ts";
import { assertFixtureEmits } from "./fixture-check.ts";

test("label examples emit", () => {
  assertFixtureEmits(LABEL_EXAMPLES, "label.examples.ts");
});
