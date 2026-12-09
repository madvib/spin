import { test } from "bun:test";
import { CARD_EXAMPLES } from "./card.examples.ts";
import { assertFixtureEmits } from "./fixture-check.ts";

test("card examples emit", () => {
  assertFixtureEmits(CARD_EXAMPLES, "card.examples.ts");
});
