import { test } from "bun:test";
import { RADIO_EXAMPLES } from "./radio.examples.ts";
import { assertFixtureEmits } from "./fixture-check.ts";

test("radio examples emit", () => {
  assertFixtureEmits(RADIO_EXAMPLES, "radio.examples.ts");
});
