// Same-size controls must measure the same height in every shipped
// language: button and field share the height.control* tokens per size,
// so a size tier can never drift between primitives (the unequal-button
// defect class). Asserted on compiled CSS — the emitted contract.
import { test } from "bun:test";
import assert from "node:assert/strict";
import { compilePrimitive, loadTheme } from "@spinjs/spinnaret";
import {
  editorialLanguage,
  materialLanguage,
  minimalLanguage,
  parseTokens,
  indexTree,
} from "@spinjs/theme";
import { button, field } from "./index.ts";

function heightsFor(
  language: unknown,
  name: string,
  definition: unknown,
): Map<string, string> {
  const parsed = parseTokens(language as never);
  assert.ok(parsed.ok, "language parses");
  const known = new Set(
    Object.values(indexTree(parsed.tree).leaves).map((leaf) => leaf.path.join(".")),
  );
  const theme = loadTheme(language as never);
  const out = compilePrimitive(
    name,
    definition as never,
    [{ size: "sm" }, { size: "md" }, { size: "lg" }],
    (path) => known.has(path),
    { composites: theme.composites() },
  );
  assert.deepStrictEqual(
    out.diagnostics.filter((d) => d.severity === "error"),
    [],
    `${name} compiles clean`,
  );
  const heights = new Map<string, string>();
  for (const match of out.css.matchAll(/([^{}]+)\{([^}]*)\}/g)) {
    const selector = match[1]!.trim();
    const sizeMatch = selector.match(new RegExp(`^\\.${name}--size-([a-z]+)$`));
    if (sizeMatch === null) continue;
    const minHeight = match[2]!.match(/min-height:([^;}]+)/)?.[1];
    if (minHeight !== undefined) heights.set(sizeMatch[1]!, minHeight.trim());
  }
  return heights;
}

for (const [languageName, language] of [
  ["minimal", minimalLanguage],
  ["editorial", editorialLanguage],
  ["material", materialLanguage],
] as const) {
  test(`button and field share control heights in ${languageName}`, () => {
    const buttonHeights = heightsFor(language, "button", button.definition);
    const fieldHeights = heightsFor(language, "field", field.definition);
    for (const size of ["sm", "md", "lg"]) {
      assert.equal(
        fieldHeights.get(size),
        buttonHeights.get(size),
        `${languageName} size ${size}: field=${fieldHeights.get(size)} button=${buttonHeights.get(size)}`,
      );
    }
  });
}
