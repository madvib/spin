import { test } from "bun:test";
import { FIELDSET_EXAMPLES } from "./fieldset.examples.ts";
import { assertFixtureEmits } from "./fixture-check.ts";

test("fieldset examples emit", () => {
  assertFixtureEmits(FIELDSET_EXAMPLES, "fieldset.examples.ts");
});
