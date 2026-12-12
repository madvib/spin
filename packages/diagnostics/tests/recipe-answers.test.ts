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

test("families answer empty: literal strings generate no CSS", () => {
  const recipe = recipeAnswers([designLanguages.minimal as ThemeDocument]);
  deepStrictEqual(recipe.families, []);
});

test("primitives and surfaces stay silent", () => {
  const recipe = recipeAnswers([designLanguages.minimal as ThemeDocument]);
  deepStrictEqual(recipe.primitives.scopes, []);
  deepStrictEqual([...recipe.primitives.variants], []);
  deepStrictEqual([...recipe.surfaces.utility("flex")], []);
});
