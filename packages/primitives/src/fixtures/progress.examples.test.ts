import { test } from "bun:test";
import { PROGRESS_EXAMPLES } from "./progress.examples.ts";
import { assertFixtureEmits } from "./fixture-check.ts";

test("progress examples emit", () => {
  assertFixtureEmits(PROGRESS_EXAMPLES, "progress.examples.ts");
});
