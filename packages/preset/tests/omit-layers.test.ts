import { test } from "bun:test";
import assert, { deepStrictEqual } from "node:assert/strict";
import { createGenerator } from "@unocss/core";
import { designLanguages } from "@spinjs/theme";
import { spinPreset } from "../src/index.ts";

const MARKUP = '<button class="mt-4">Go</button><div class="mt-4">Body</div>';

function layersOf(css: string): string[] {
  return [...css.matchAll(/\/\* layer: ([^*]+) \*\//g)].map((match) =>
    (match[1] as string).trim(),
  );
}

async function sheet(omitLayers: readonly ("reset" | "theme")[]): Promise<string> {
  const uno = await createGenerator({
    presets: [spinPreset({ themes: { brand: designLanguages.minimal }, omitLayers })],
  });
  return (await uno.generate(MARKUP)).css;
}

test("omitting reset keeps theme variables, primitives and utilities", async () => {
  const css = await sheet(["reset"]);
  deepStrictEqual(layersOf(css), ["theme", "primitives", "default"]);
  assert(css.includes("--color-primary:"), "theme variables still ship");
});

test("omitting theme keeps reset, primitives and utilities", async () => {
  const css = await sheet(["theme"]);
  deepStrictEqual(layersOf(css), ["reset", "primitives", "default"]);
  assert(css.includes("box-sizing:border-box"), "reset still ships");
});
