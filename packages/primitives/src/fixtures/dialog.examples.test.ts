import { test } from "bun:test";
import { DIALOG_EXAMPLES } from "./dialog.examples.ts";
import { assertFixtureEmits } from "./fixture-check.ts";

test("dialog examples emit", () => {
  assertFixtureEmits(DIALOG_EXAMPLES, "dialog.examples.ts");
});
