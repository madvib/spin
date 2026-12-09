import { test } from "bun:test";
import assert, { deepStrictEqual } from "node:assert/strict";
import { designLanguages } from "@spinjs/theme";
import type { ThemeDocument } from "@spinjs/theme";
import { recipeAnswers } from "../src/recipe-answers.ts";

test("var sets read live from the project documents", () => {
  const recipe = recipeAnswers([designLanguages.minimal as ThemeDocument]);
  assert.ok(recipe.cssVars.has("--color-primary"), "project vars name theme paths");
  assert.ok(recipe.optionalCssVars.has("--color-primary"), "shipped vars cover the base");
});

test("an unparseable document is skipped, not thrown on", () => {
  const bad = "{nope" as unknown as ThemeDocument;
  const recipe = recipeAnswers([bad, designLanguages.minimal as ThemeDocument]);
  assert.ok(recipe.cssVars.has("--color-primary"), "readable documents still answer");
});

test("families carry the frozen string vocabulary", () => {
  const recipe = recipeAnswers([designLanguages.minimal as ThemeDocument]);
  const utilities = new Set(recipe.families.flatMap((family) => family.utilities));
  for (const known of ["bg-primary", "flex", "p-4", "type-caption"]) {
    assert.ok(utilities.has(known), `frozen families know ${known}`);
  }
  assert.ok(!utilities.has("p-13"), "undeclared steps stay unknown");
});

test("primitives are silent but variants stay known", () => {
  const recipe = recipeAnswers([designLanguages.minimal as ThemeDocument]);
  deepStrictEqual(recipe.primitives.scopes, []);
  assert.ok(recipe.primitives.variants.size > 0, "variant classes stay known");
  deepStrictEqual([...recipe.surfaces.utility("flex")], []);
});
