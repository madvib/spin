import { test } from "bun:test";
import { deepStrictEqual } from "node:assert/strict";
import { engineAnswers } from "@spinjs/preset";
import { designLanguages, editorialLanguage } from "@spinjs/theme";
import type { ThemeDocument } from "@spinjs/theme";
import { recipeAnswers } from "../src/recipe-answers.ts";

const LANGUAGES = Object.values(designLanguages) as ThemeDocument[];
const WITH_EDITORIAL = [...LANGUAGES, editorialLanguage as ThemeDocument];

test("var sets match the preset engine on every language", () => {
  for (const doc of WITH_EDITORIAL) {
    const preset = engineAnswers([doc]);
    const recipe = recipeAnswers([doc]);
    deepStrictEqual([...recipe.cssVars].sort(), [...preset.cssVars].sort());
  }
  const preset = engineAnswers(WITH_EDITORIAL);
  const recipe = recipeAnswers(WITH_EDITORIAL);
  deepStrictEqual([...recipe.cssVars].sort(), [...preset.cssVars].sort());
  deepStrictEqual([...recipe.optionalCssVars].sort(), [...preset.optionalCssVars].sort());
});

test("families and primitives pass through untouched", () => {
  const preset = engineAnswers(LANGUAGES);
  const recipe = recipeAnswers(LANGUAGES);
  deepStrictEqual(recipe.families, preset.families);
  deepStrictEqual(recipe.primitives, preset.primitives);
});

test("surfaces answer identically", () => {
  const preset = engineAnswers(LANGUAGES);
  const recipe = recipeAnswers(LANGUAGES);
  for (const cls of ["bg-primary", "flex", "button-secondary"]) {
    deepStrictEqual(
      [...recipe.surfaces.utility(cls)],
      [...preset.surfaces.utility(cls)],
      cls,
    );
  }
  deepStrictEqual(
    [...recipe.surfaces.element("button", [])],
    [...preset.surfaces.element("button", [])],
  );
});

test("an unparseable document is skipped, not thrown on", () => {
  const bad = "{nope" as unknown as ThemeDocument;
  const preset = engineAnswers([bad, ...LANGUAGES]);
  const recipe = recipeAnswers([bad, ...LANGUAGES]);
  deepStrictEqual([...recipe.cssVars].sort(), [...preset.cssVars].sort());
});
