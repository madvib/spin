import { test } from "bun:test";
import assert from "node:assert/strict";
import { designLanguages } from "@spinjs/theme";
import type { ThemeDocument } from "@spinjs/theme";
import { themeVariables } from "../src/theme-vars.ts";

test("theme variables read live from the active documents", () => {
  const variables = themeVariables([designLanguages.minimal as ThemeDocument]);
  assert.ok(variables.cssVars.has("--color-primary"), "project vars name theme paths");
  assert.ok(variables.optionalCssVars.has("--color-primary"), "shipped vars cover the base");
});

test("an unparseable document is skipped, not thrown on", () => {
  const bad = "{nope" as unknown as ThemeDocument;
  const variables = themeVariables([bad, designLanguages.minimal as ThemeDocument]);
  assert.ok(variables.cssVars.has("--color-primary"), "readable documents still answer");
});
