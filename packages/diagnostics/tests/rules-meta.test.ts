import { test } from "bun:test";
import { deepStrictEqual } from "node:assert/strict";
import plugin from "../src/index.ts";
import { RULE_ROLES } from "../src/rules.ts";

test("only closed vocabulary mirrors the production build gate", () => {
  deepStrictEqual(RULE_ROLES["closed-vocabulary"], "foundation-mirror");
  deepStrictEqual(RULE_ROLES["no-handwritten-tokens"], "advisory");
});

test("the rule that drops a class says it can", () => {
  // A linter that is told a rule fixes nothing will not apply the edits it
  // is given, so the flag travels with the rule.
  deepStrictEqual(plugin.rules["closed-vocabulary"].meta.fixable, "code");
  deepStrictEqual(plugin.rules["no-handwritten-tokens"].meta.fixable, undefined);
});
