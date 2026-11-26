import { test } from "bun:test";
import assert, { deepStrictEqual } from "node:assert/strict";
import { createGenerator } from "@unocss/core";
import { designLanguages } from "@spinjs/theme";
import { spinPreset } from "../src/index.ts";

const MARKUP =
  '<button class="mt-4 translate-x-4">Go</button><div class="mt-4">Body</div>';

function layersOf(css: string): string[] {
  return [...css.matchAll(/\/\* layer: ([^*]+) \*\//g)].map((match) =>
    (match[1] as string).trim(),
  );
}

async function sheet(
  omitLayers: readonly ("reset" | "theme")[],
): Promise<string> {
  const uno = await createGenerator({
    presets: [
      spinPreset({ themes: { brand: designLanguages.minimal }, omitLayers }),
    ],
  });
  return (await uno.generate(MARKUP)).css;
}

test("omitting reset keeps theme variables, primitives and utilities", async () => {
  const css = await sheet(["reset"]);
  deepStrictEqual(layersOf(css), ["theme", "primitives", "default"]);
  assert(css.includes("--color-primary:"), "theme variables still ship");
});

test("omitting theme keeps reset, primitives, utilities and translate properties", async () => {
  const css = await sheet(["theme"]);
  deepStrictEqual(layersOf(css), ["reset", "primitives", "default"]);
  assert(css.includes("box-sizing:border-box"), "reset still ships");
  for (const axis of ["x", "y"]) {
    assert.match(
      css,
      new RegExp(
        `@property --spin-translate-${axis}\\s*\\{[^}]*inherits:\\s*false;[^}]*initial-value:\\s*0px`,
      ),
      `${axis} axis remains non-inheriting`,
    );
  }
  assert.match(
    css,
    /--spin-translate-x:\s*var\(--spacing-4\)/,
    "translate utility still ships",
  );
});
