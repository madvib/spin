import { test } from "bun:test";
import assert from "node:assert/strict";
import { designLanguages, minimalLanguage, type ThemeDocument } from "@spinjs/theme";
import { compileProject } from "../src/project.ts";
import { installNativeOxcParser } from "../src/node-parser.ts";
import { familiesInStack } from "../src/fonts.ts";

installNativeOxcParser();

const uiDisplay = `import { ui } from "@spinjs/spinnaret";\nexport const a = ui({ textStyle: "display" });`;
const uiBrand = `import { ui } from "@spinjs/spinnaret";\nexport const a = ui({ textStyle: "brand" });`;
const plain = `export const a = 1;`;

function managedWeight(
  family: string,
  weight: string,
  file: string,
  integrity: string,
  overrides: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    family,
    weight,
    style: "normal",
    display: "swap",
    source: {
      provider: "fontsource",
      id: family.toLowerCase().replace(/\s+/g, "-"),
      release: "1.2.3",
      subset: "latin",
      file,
      integrity,
      license: { spdx: "OFL-1.1", source: "https://api.fontsource.org/v1/fonts/test" },
    },
    ...overrides,
  };
}

test("font families in a CSS stack are read through quotes and commas", () => {
  assert.deepEqual(
    familiesInStack('"Bricolage Grotesque", Space Grotesk, ui-sans-serif, system-ui, sans-serif'),
    ["Bricolage Grotesque", "Space Grotesk", "ui-sans-serif", "system-ui", "sans-serif"],
  );
});

test("a brand's declared faces are fetched only when a style reaches them", () => {
  const unused = compileProject(
    { "src/app.ts": plain },
    { minimal: designLanguages.minimal },
    "migration",
    { emitTheme: true },
  );
  assert.deepEqual(unused.managedFonts, []);

  const used = compileProject(
    { "src/app.ts": uiBrand },
    { minimal: designLanguages.minimal },
    "migration",
    { emitTheme: true },
  );
  assert.deepEqual(
    used.managedFonts.map((font) => font.family).sort(),
    ["Bricolage Grotesque", "Space Grotesk"],
  );
  assert.ok(used.css.includes('font-family: "Bricolage Grotesque"'), "brand face emits");
  assert.ok(used.css.includes('font-family: "Space Grotesk"'), "fallback face emits");
});

test("static faces prune to the weights and styles the compiled sheet spends", () => {
  const doc = structuredClone(minimalLanguage) as Record<string, unknown>;
  const font = doc["font"] as Record<string, Record<string, Record<string, unknown>>>;
  font["family"]!["sans"]!["$value"] = "Test Face";
  font["style"]!["body"]!["$value"] = { ...(font["style"]!["body"]!["$value"] as object), weight: "400" };
  font["style"]!["display"]!["$value"] = {
    ...(font["style"]!["display"]!["$value"] as object),
    family: "{font.family.sans}",
    weight: "700",
  };
  doc["$extensions"] = {
    spin: {
      fonts: [
        managedWeight("Test Face", "400", "latin-400-normal.woff2", "sha256-REGULAR="),
        managedWeight("Test Face", "700", "latin-700-normal.woff2", "sha256-BOLD="),
        managedWeight(
          "Test Face",
          "400",
          "latin-400-italic.woff2",
          "sha256-ITALIC=",
          { style: "italic" },
        ),
      ],
    },
  };
  const normalOnly = compileProject(
    { "src/app.ts": plain },
    { test: doc as unknown as ThemeDocument },
    "migration",
    { emitTheme: true },
  );
  assert.deepEqual(
    normalOnly.managedFonts.map((entry) => entry.source.file),
    ["latin-400-normal.woff2"],
  );

  const withDisplay = compileProject(
    { "src/app.ts": uiDisplay },
    { test: doc as unknown as ThemeDocument },
    "migration",
    { emitTheme: true },
  );
  assert.deepEqual(
    withDisplay.managedFonts.map((entry) => entry.source.file),
    ["latin-400-normal.woff2", "latin-700-normal.woff2"],
  );

  const italicSource = `import { ui } from "@spinjs/spinnaret";\nexport const a = ui({ fontStyle: "italic" });`;
  const withItalic = compileProject(
    { "src/app.ts": italicSource },
    { test: doc as unknown as ThemeDocument },
    "migration",
    { emitTheme: true },
  );
  assert.ok(
    withItalic.managedFonts.some((entry) => entry.source.file === "latin-400-italic.woff2"),
    "italic face rides compiled italic usage",
  );
});

test("conflicting sources claiming one CSS face across brands diagnose", () => {
  const brandA = structuredClone(minimalLanguage) as Record<string, unknown>;
  const brandB = structuredClone(minimalLanguage) as Record<string, unknown>;
  const face = { family: "Clash Face", weight: "400", style: "normal" };
  (brandA["$extensions"] as Record<string, unknown>)["spin"] = {
    fonts: [{ ...face, src: "url(/a/clash.woff2)" }],
  };
  (brandB["$extensions"] as Record<string, unknown>)["spin"] = {
    fonts: [{ ...face, src: "url(/b/clash.woff2)" }],
  };
  for (const doc of [brandA, brandB]) {
    const font = doc["font"] as Record<string, Record<string, Record<string, unknown>>>;
    font["family"]!["sans"]!["$value"] = "Clash Face";
  }
  const conflict = compileProject(
    { "src/app.ts": plain },
    { a: brandA as unknown as ThemeDocument, b: brandB as unknown as ThemeDocument },
    "migration",
    { emitTheme: true },
  );
  const diagnostic = conflict.diagnostics.find((entry) => entry.code === "font-collision");
  assert.ok(diagnostic !== undefined, "collision reported");
  assert.match(diagnostic.message, /"a" \(url\(\/a\/clash\.woff2\)\)/);
  assert.match(diagnostic.message, /"b" \(url\(\/b\/clash\.woff2\)\)/);
  assert.equal(conflict.fail, true);

  (brandB["$extensions"] as Record<string, unknown>)["spin"] = {
    fonts: [{ ...face, src: "url(/a/clash.woff2)" }],
  };
  const shared = compileProject(
    { "src/app.ts": plain },
    { a: brandA as unknown as ThemeDocument, b: brandB as unknown as ThemeDocument },
    "migration",
    { emitTheme: true },
  );
  assert.deepEqual(shared.diagnostics, []);
  assert.equal(shared.css.split('font-family: "Clash Face"').length - 1, 1);
});
