import { test } from "bun:test";
import { SKELETON_EXAMPLES } from "./skeleton.examples.ts";
import { assertFixtureEmits } from "./fixture-check.ts";

test("skeleton examples emit", () => {
  assertFixtureEmits(SKELETON_EXAMPLES, "skeleton.examples.ts");
});
