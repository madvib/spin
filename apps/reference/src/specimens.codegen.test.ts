import { test } from "bun:test";
import { deepStrictEqual } from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { generateSpecimens, styleNames } from "./specimens.codegen.ts";
import { themeDocuments } from "./themes.ts";

test("the style list is every font.style name the served themes declare", () => {
  const names = styleNames(themeDocuments as Record<string, unknown>);
  deepStrictEqual(names.length > 0, true);
  for (const name of ["body", "label", "code", "display", "overline"]) {
    deepStrictEqual(names.includes(name), true, `${name} derived`);
  }
});

test("the committed specimens match generation", async () => {
  const committed = await readFile(
    new URL("./specimens.gen.ts", import.meta.url),
    "utf8",
  );
  deepStrictEqual(committed, generateSpecimens());
});
