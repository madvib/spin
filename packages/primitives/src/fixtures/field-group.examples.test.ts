import { test } from "bun:test";
import { FIELD_GROUP_EXAMPLES } from "./field-group.examples.ts";
import { assertFixtureEmits } from "./fixture-check.ts";

test("field-group examples emit", () => {
  assertFixtureEmits(FIELD_GROUP_EXAMPLES, "field-group.examples.ts");
});
