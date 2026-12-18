import { test } from "bun:test";
import { TABLE_EXAMPLES } from "./table.examples.ts";
import { assertFixtureEmits } from "./fixture-check.ts";

test("table examples emit", () => {
  assertFixtureEmits(TABLE_EXAMPLES, "table.examples.ts");
});
