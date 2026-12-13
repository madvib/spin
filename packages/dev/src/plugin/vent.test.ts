import { test } from "bun:test";
import assert from "node:assert/strict";
import { designLanguages } from "@spinjs/theme";
import { spinVent } from "./vent.ts";
import { installNativeOxcParser } from "@spinjs/spinnaret/node-parser";

installNativeOxcParser();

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
  const css = (await vent.load("/__spin.css")) as string;
  assert.match(css, /\.u-display_block\{display:block\}/, "the call emits");
  assert.match(css, /--color-primary:/, "the theme's variables ride along");
});

test("vent serves spin/tokens and spin/primitives virtuals", async () => {
  const vent = spinVent({ files: {}, themes });
  const tokensId = await vent.resolveId("spin/tokens");
  assert.ok(tokensId !== null && tokensId !== undefined, "spin/tokens resolves");
  const tokensJs = String(await vent.load(tokensId as string));
  assert.match(tokensJs, /export const tokens/, "tokens module emits");
  assert.match(tokensJs, /color/, "token groups ride along");
  assert.match(tokensJs, /primary/, "token paths ride along");
  const primId = await vent.resolveId("spin/primitives");
  assert.ok(primId !== null && primId !== undefined, "spin/primitives resolves");
  const primJs = String(await vent.load(primId as string));
  assert.match(primJs, /from "@spinjs\/runtime\/primitives"/, "primitives re-export the shipped set");
  assert.match(primJs, /\bbutton\b/, "button is shipped");
});

test("vent resolves the design-system specifier prefix", async () => {
  const vent = spinVent({ files: {}, themes, specifierPrefix: "@acme/ds" });
  const tokensId = await vent.resolveId("@acme/ds/tokens");
  assert.ok(tokensId !== null && tokensId !== undefined, "@acme/ds/tokens resolves");
  const tokensJs = String(await vent.load(tokensId as string));
  assert.match(tokensJs, /export const tokens/, "prefixed tokens module emits");
  const primId = await vent.resolveId("@acme/ds/primitives");
  assert.ok(primId !== null && primId !== undefined, "@acme/ds/primitives resolves");
  const cssId = await vent.resolveId("@acme/ds/styles.css");
  assert.ok(cssId !== null && cssId !== undefined, "@acme/ds/styles.css resolves");
  const legacyId = await vent.resolveId("spin/tokens");
  assert.ok(legacyId === tokensId, "the spin/ spelling stays an alias");
});

test("vent recipes diagnostics throw", async () => {
  const vent = spinVent({
    files: {
      "src/app.ts": 'import { ui } from "@spinjs/spinnaret";\nexport const a = ui({ display: "bogus" });\n',
    },
    themes,
  });
  await assert.rejects(async () => await vent.load("/__spin.css"), /recipes: 1 problem/);
});
