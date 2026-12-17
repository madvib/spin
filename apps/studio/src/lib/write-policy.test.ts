import { test } from "bun:test";
import { deepStrictEqual } from "node:assert/strict";
import { canEditTheme, themeOwnerOnlyMessage } from "./write-policy.ts";

test("a design-system project can edit its inherited theme before forking", () => {
  deepStrictEqual(canEditTheme(true, { origin: "brand" }), true);
});

test("a consumer can edit a project-local theme fork", () => {
  deepStrictEqual(canEditTheme(false, { origin: "local" }), true);
});

test("a consumer cannot edit an upstream theme", () => {
  deepStrictEqual(canEditTheme(false, { origin: "brand" }), false);
});

test("an owner-only refusal names the consuming design system", () => {
  deepStrictEqual(
    themeOwnerOnlyMessage("@acme/orbit"),
    "This app consumes the design system from @acme/orbit; edit or fork themes there instead.",
  );
});
