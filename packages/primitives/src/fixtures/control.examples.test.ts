import { test } from "bun:test";
import { CHECKBOX_EXAMPLES, SWITCH_EXAMPLES, CONTROL_EXAMPLES } from "./control.examples.ts";
import { assertFixtureEmits } from "./fixture-check.ts";

test("control examples emit", () => {
  assertFixtureEmits([...CHECKBOX_EXAMPLES, ...SWITCH_EXAMPLES, ...CONTROL_EXAMPLES], "control.examples.ts");
});
