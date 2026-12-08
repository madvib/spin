import { test } from "bun:test";
import assert from "node:assert/strict";
import { designLanguages } from "@spinjs/theme";
import { spinVent } from "./vent.ts";

const themes = { minimal: designLanguages.minimal };

test("vent sheet carries preset classes and typed calls", async () => {
  const vent = spinVent({
    files: {
      "index.html": '<!doctype html><main class="flex">x</main>',
      "src/app.ts": 'import { ui } from "@spinjs/spinnaret";\nexport const a = ui({ display: "block" });\n',
    },
    themes,
    strictClasses: true,
  });
  const css = (await vent.load("/__uno.css")) as string;
  assert.match(css, /\.flex\{display:flex;?\}/, "preset track emits");
  assert.match(css, /\.u-display_block\{display:block\}/, "recipes track emits");
});

test("vent track selects one sheet half", async () => {
  const files = {
    "index.html": '<!doctype html><main class="flex">x</main>',
    "src/app.ts": 'import { ui } from "@spinjs/spinnaret";\nexport const a = ui({ display: "block" });\n',
  };
  const recipesCss = (await spinVent({ files, themes, track: "recipes" }).load("/__uno.css")) as string;
  assert.match(recipesCss, /\.u-display_block\{display:block\}/, "recipes emits");
  assert.doesNotMatch(recipesCss, /\.flex\{display:flex;?\}/, "preset dropped");
  const presetCss = (await spinVent({ files, themes, track: "preset" }).load("/__uno.css")) as string;
  assert.match(presetCss, /\.flex\{display:flex;?\}/, "preset emits");
  assert.doesNotMatch(presetCss, /\.u-display_block\{display:block\}/, "recipes dropped");
});

test("vent recipes diagnostics throw", async () => {
  const vent = spinVent({
    files: {
      "src/app.ts": 'import { ui } from "@spinjs/spinnaret";\nexport const a = ui({ display: "bogus" });\n',
    },
    themes,
  });
  await assert.rejects(async () => await vent.load("/__uno.css"), /recipes: 1 problem/);
});
