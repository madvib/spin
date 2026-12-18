import { test } from "bun:test";
import assert, { deepStrictEqual } from "node:assert/strict";
import { designLanguages } from "@spinjs/theme";
import { carriesStyleCalls, checkRecipes } from "./class-check.ts";
import { installNativeOxcParser } from "@spinjs/spinnaret/node-parser";

installNativeOxcParser();

const MINIMAL = designLanguages.minimal as unknown as Record<string, unknown>;
const TINY = {
  spacing: { "4": { $value: "1rem", $type: "dimension" } },
} as unknown as Record<string, unknown>;

const HEADER = `import { ui } from "@spinjs/spinnaret/runtime";\nimport { tokens } from "@spinjs/theme/tokens";\n`;

test("clean calls compile with no problems", () => {
  const problems = checkRecipes(
    { "a.ts": `${HEADER}export const a = ui({ padding: tokens.spacing[4] });` },
    { tiny: TINY },
  );
  deepStrictEqual(problems, []);
});

test("a token typo suggests the nearest path", () => {
  const problems = checkRecipes(
    { "a.ts": `${HEADER}export const a = ui({ color: tokens.color.primar });` },
    { minimal: MINIMAL },
  );
  deepStrictEqual(problems.length, 1);
  deepStrictEqual(problems[0]?.suggestion, "color.primary");
  deepStrictEqual(problems[0]?.languages, ["minimal"]);
});

test("a token one language lacks fails only that language", () => {
  const problems = checkRecipes(
    { "a.ts": `${HEADER}export const a = ui({ color: tokens.color.primary });` },
    { minimal: MINIMAL, tiny: TINY },
  );
  deepStrictEqual(problems.length, 1);
  deepStrictEqual(problems[0]?.languages, ["tiny"]);
  assert.ok(problems[0]?.message.includes("color.primary"));
});

test("the same failure everywhere is one problem wearing many names", () => {
  const problems = checkRecipes(
    { "a.ts": `${HEADER}export const a = ui({ color: tokens.color.primar });` },
    { minimal: MINIMAL, tiny: TINY },
  );
  deepStrictEqual(problems.length, 1);
  deepStrictEqual(problems[0]?.languages, ["minimal", "tiny"]);
});

test("a prop typo suggests the nearest prop", () => {
  const problems = checkRecipes(
    { "a.ts": `import { ui } from "@spinjs/spinnaret/runtime";\nexport const a = ui({ backgroudColor: "red" });` },
    { minimal: MINIMAL },
  );
  deepStrictEqual(problems.length, 1);
  assert.ok((problems[0]?.fix ?? "").includes("backgroundColor"));
});

test("files without the import carry no style calls", () => {
  deepStrictEqual(carriesStyleCalls(`const field = (n: string) => item[n];`), false);
  deepStrictEqual(carriesStyleCalls(HEADER), true);
});
