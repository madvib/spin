import { test } from "bun:test";
import { INPUT_EXAMPLES, TEXTAREA_EXAMPLES, FIELD_EXAMPLES } from "./field.examples.ts";
import { assertFixtureEmits } from "./fixture-check.ts";

test("field examples emit", () => {
  assertFixtureEmits([...INPUT_EXAMPLES, ...TEXTAREA_EXAMPLES, ...FIELD_EXAMPLES], "field.examples.ts");
});
