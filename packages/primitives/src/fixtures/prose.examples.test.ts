import { test } from "bun:test";
import { TYPOGRAPHY_EXAMPLES, PROSE_DOC_EXAMPLES, PROSE_EXAMPLES } from "./prose.examples.ts";
import { assertFixtureEmits } from "./fixture-check.ts";

test("prose examples emit", () => {
  assertFixtureEmits([...TYPOGRAPHY_EXAMPLES, ...PROSE_DOC_EXAMPLES, ...PROSE_EXAMPLES], "prose.examples.ts");
});
