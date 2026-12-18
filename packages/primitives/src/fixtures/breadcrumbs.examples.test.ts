import { test } from "bun:test";
import { BREADCRUMBS_EXAMPLES } from "./breadcrumbs.examples.ts";
import { assertFixtureEmits } from "./fixture-check.ts";

test("breadcrumbs examples emit", () => {
  assertFixtureEmits(BREADCRUMBS_EXAMPLES, "breadcrumbs.examples.ts");
});
