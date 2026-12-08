import { test } from "bun:test";
import assert, { deepStrictEqual } from "node:assert/strict";
import { loadTheme, pruneTokens } from "../src/theme.ts";
import { minimalLanguage } from "@spinjs/theme";

test("theme exists() answers token paths", () => {
  const theme = loadTheme(minimalLanguage as unknown);
  assert.equal(theme.exists("color.text"), true);
  assert.equal(theme.exists("color.nope"), false);
  assert.equal(theme.exists("spacing.4"), true);
});

test("theme composites() exposes font styles by member", () => {
  const theme = loadTheme(minimalLanguage as unknown);
  const label = theme.composites()["font.style"]?.["label"];
  assert.ok(label !== undefined, "label style registered");
  assert.ok(typeof label["family"] === "string", "family member present");
});

test("theme breakpoints() maps names to widths", () => {
  const theme = loadTheme(minimalLanguage as unknown);
  deepStrictEqual(theme.breakpoints(), { sm: "40rem", md: "48rem", lg: "64rem", xl: "80rem" });
});

const leafPaths = (theme: ReturnType<typeof loadTheme>, used: ReadonlySet<string>): string[] => {
  const out: string[] = [];
  const walk = (nodes: ReturnType<typeof pruneTokens>): void => {
    for (const node of nodes) {
      if (node.kind === "token") out.push(node.path.join("."));
      else walk(node.children);
    }
  };
  walk(pruneTokens(theme.tree, used));
  return out.sort();
};

test("pruneTokens keeps used leaves and drops the rest", () => {
  const theme = loadTheme(minimalLanguage as unknown);
  deepStrictEqual(leafPaths(theme, new Set(["color.primary"])), ["color.primary"]);
});

test("pruneTokens follows aliases to their targets", () => {
  const theme = loadTheme(minimalLanguage as unknown);
  deepStrictEqual(leafPaths(theme, new Set(["color.text"])), ["color.neutral.900", "color.text"]);
});
