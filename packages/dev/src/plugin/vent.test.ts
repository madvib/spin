import { test } from "bun:test";
import assert from "node:assert/strict";
import { designLanguages } from "@spinjs/theme";
import { spinVent } from "./vent.ts";

const themes = { minimal: designLanguages.minimal };

test("vent sheet emits typed calls and theme variables", async () => {
  const vent = spinVent({
    files: {
      "index.html": "<!doctype html><main>x</main>",
      "src/app.ts": 'import { ui } from "@spinjs/spinnaret";\nimport { tokens } from "@spinjs/theme/tokens";\nexport const a = ui({ display: "block", color: tokens.color.primary });\n',
    },
    themes,
    strictClasses: true,
  });
  const css = (await vent.load("/__uno.css")) as string;
  assert.match(css, /\.u-display_block\{display:block\}/, "the call emits");
  assert.match(css, /--color-primary:/, "the theme's variables ride along");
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
