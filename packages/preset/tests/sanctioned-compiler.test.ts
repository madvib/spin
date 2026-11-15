import { test } from "bun:test";
import assert, { deepStrictEqual } from "node:assert/strict";
import { createGenerator } from "@unocss/core";
import {
  cssVarName,
  designLanguages,
  indexTree,
  parseTokens,
  type ThemeDocument,
} from "@spinjs/theme";
import { spinPreset } from "../src/index.ts";
import {
  compileApplyPrimitives,
  lintSanctionedCss,
  type SanctionedDiagnostic,
} from "../src/rules/primitives/apply-compiler.ts";
import { PRIMITIVE_SHEETS } from "../src/rules/primitives/index.ts";
import { shippedOptionalVars } from "../src/utils/theme-ref.ts";

interface Emitted {
  readonly parent: string | undefined;
  readonly selector: string;
  readonly body: string;
}

function sectionOf(css: string, layer: string): Emitted[] {
  const start = css.indexOf(`/* layer: ${layer} */`);
  assert(start !== -1, `the sheet carries a ${layer} layer`);
  const end = css.indexOf("/* layer:", start + 1);
  const text = end === -1 ? css.slice(start) : css.slice(start, end);
  return rulesOf(text, undefined);
}

function rulesOf(css: string, parent: string | undefined): Emitted[] {
  const emitted: Emitted[] = [];
  let i = 0;
  while (i < css.length) {
    while (i < css.length && /[\s;]/.test(css[i]!)) i++;
    if (i >= css.length) break;
    if (css.startsWith("/*", i)) {
      const end = css.indexOf("*/", i + 2);
      i = end === -1 ? css.length : end + 2;
      continue;
    }
    const open = indexOfBrace(css, i);
    if (open === -1) break;
    const head = css.slice(i, open).trim();
    const close = matchBrace(css, open);
    const body = css.slice(open + 1, close);
    if (head.startsWith("@")) {
      emitted.push(...rulesOf(body, head));
    } else {
      emitted.push({ parent, selector: head, body });
    }
    i = close + 1;
  }
  return emitted;
}

function indexOfBrace(css: string, from: number): number {
  let quote: string | undefined;
  for (let i = from; i < css.length; i++) {
    const c = css[i]!;
    if (quote !== undefined) {
      if (c === "\\") i++;
      else if (c === quote) quote = undefined;
      continue;
    }
    if (c === '"' || c === "'") quote = c;
    else if (c === "{") return i;
  }
  return -1;
}

function matchBrace(css: string, open: number): number {
  let depth = 0;
  let quote: string | undefined;
  for (let i = open; i < css.length; i++) {
    const c = css[i]!;
    if (quote !== undefined) {
      if (c === "\\") i++;
      else if (c === quote) quote = undefined;
      continue;
    }
    if (c === '"' || c === "'") quote = c;
    else if (c === "{") depth++;
    else if (c === "}") {
      depth--;
      if (depth === 0) return i;
    }
  }
  throw new Error("unbalanced braces in test CSS");
}

function declarationsOf(body: string): Record<string, string> {
  const declarations: Record<string, string> = {};
  for (const statement of body.split(";")) {
    const text = statement.trim();
    if (text === "") continue;
    const colon = text.indexOf(":");
    if (colon === -1) continue;
    declarations[text.slice(0, colon).trim()] = text.slice(colon + 1).trim();
  }
  return declarations;
}

function ruleFor(emitted: readonly Emitted[], selector: string, parent?: string): Emitted {
  const found = emitted.filter((rule) => rule.selector === selector && rule.parent === parent);
  deepStrictEqual(found.length, 1, `the sheet carries one ${selector} rule`);
  return found[0]!;
}

function themeVars(theme: ThemeDocument): Set<string> {
  const parsed = parseTokens(theme);
  assert(parsed.ok, "the fixture theme parses");
  const leaves = indexTree(parsed.ok ? parsed.tree : []).leaves;
  return new Set(Object.values(leaves).map((leaf) => cssVarName(leaf.path)));
}

const KNOWN = new Set([
  "--color-primary",
  "--color-border",
  "--color-accent",
  "--spacing-4",
  "--font-style-label-size",
  "--shadow-control",
  "--shadow-control-hover",
  "--radius-md",
]);

const slim = (found: readonly SanctionedDiagnostic[]): Array<{
  line: number;
  column: number;
  code: string;
}> => found.map(({ line, column, code }) => ({ line, column, code }));

test("a variant suffix attaches to every comma branch", async () => {
  const uno = await createGenerator({
    presets: [
      spinPreset({
        theme: designLanguages.minimal,
        primitiveStyles: [{ root: "probe", css: "div.a, div.b { @apply hover:bg-primary; }" }],
      }),
    ],
  });
  const { css } = await uno.generate('<div class="a b">x</div>', { preflights: false });
  const rule = ruleFor(sectionOf(css, "primitives"), "div.a:hover, div.b:hover");
  deepStrictEqual(declarationsOf(rule.body), { "background-color": "var(--color-primary)" });
});

test("a variant-prefixed utility re-attaches its pseudo-class to the authored selector", async () => {
  const uno = await createGenerator({
    presets: [
      spinPreset({
        theme: designLanguages.minimal,
        primitiveStyles: [
          {
            root: "probe",
            css: "div.probe { @apply hover:bg-primary; }\ndiv.probe-media { @apply sm:px-4; }",
          },
        ],
      }),
    ],
  });
  const { css } = await uno.generate('<div class="probe probe-media">x</div>', {
    preflights: false,
  });
  const emitted = sectionOf(css, "primitives");
  const hover = ruleFor(emitted, "div.probe:hover");
  deepStrictEqual(declarationsOf(hover.body), { "background-color": "var(--color-primary)" });
  const media = ruleFor(emitted, "div.probe-media", "@media all and (min-width: 40rem)");
  deepStrictEqual(declarationsOf(media.body), {
    "padding-left": "var(--spacing-4)",
    "padding-right": "var(--spacing-4)",
  });
});

test("a utility that only styles descendants cannot be @applied", async () => {
  const uno = await createGenerator({
    presets: [
      spinPreset({
        theme: designLanguages.minimal,
        primitiveStyles: [{ root: "probe", css: "div.probe { @apply divide-x-2; }" }],
      }),
    ],
  });
  await assert.rejects(
    uno.generate('<div class="probe">x</div>'),
    /spin\/primitives\(probe\): utility "divide-x-2" in "div\.probe" only styles descendants and cannot be @applied to an element/,
  );
});

test("a media variant inside a media block is refused instead of mis-nested", async () => {
  const uno = await createGenerator({
    presets: [
      spinPreset({
        theme: designLanguages.minimal,
        primitiveStyles: [
          { root: "probe", css: "@media (min-width: 1px) { div.probe { @apply sm:px-4; } }" },
        ],
      }),
    ],
  });
  await assert.rejects(
    uno.generate('<div class="probe">x</div>'),
    /spin\/primitives\(probe\): cannot apply a variant that wraps "@media all and \(min-width: 40rem\)" inside "@media \(min-width: 1px\)" in "div\.probe" — move one condition to the selector/,
  );
});

test("an unknown Spin utility fails generation", async () => {
  const uno = await createGenerator({
    presets: [
      spinPreset({
        theme: designLanguages.minimal,
        primitiveStyles: [{ root: "probe", css: "div.probe { @apply bg-hotpink-999; }" }],
      }),
    ],
  });
  await assert.rejects(
    uno.generate('<div class="probe">x</div>'),
    /spin\/primitives\(probe\): unknown Spin utility "bg-hotpink-999" in "div\.probe"/,
  );
});

test("raw padding with a length or variable names the spacing lane", () => {
  deepStrictEqual(
    slim(lintSanctionedCss({ root: "button", css: "button {\n  padding: 12px;\n}\n" }, KNOWN)),
    [{ line: 2, column: 3, code: "utility-covered" }],
  );
  deepStrictEqual(
    slim(
      lintSanctionedCss(
        { root: "button", css: "button {\n  padding: var(--spacing-4);\n}\n" },
        KNOWN,
      ),
    ),
    [{ line: 2, column: 3, code: "utility-covered" }],
  );
});

test("a custom property still refuses a raw length", () => {
  deepStrictEqual(
    slim(lintSanctionedCss({ root: "button", css: "button {\n  --w: 2.75rem;\n}\n" }, KNOWN)),
    [{ line: 2, column: 3, code: "raw-literal" }],
  );
});

test("a hex ink on an allowlisted property is a raw literal", () => {
  deepStrictEqual(
    slim(
      lintSanctionedCss({ root: "button", css: "button {\n  outline: 0 solid #ff0000;\n}\n" }, KNOWN),
    ),
    [{ line: 2, column: 3, code: "raw-literal" }],
  );
});

test("a misspelled variable names the unknown variable", () => {
  deepStrictEqual(
    slim(
      lintSanctionedCss(
        { root: "button", css: "button {\n  outline: var(--focus-width) solid var(--color-primry);\n}\n" },
        KNOWN,
      ),
    ),
    [{ line: 2, column: 3, code: "unknown-css-var" }],
  );
});

test("raw border-color and box-shadow are utility-covered", () => {
  deepStrictEqual(
    slim(
      lintSanctionedCss(
        { root: "button", css: "button {\n  border-color: var(--color-primary);\n  box-shadow: var(--shadow-md);\n}\n" },
        KNOWN,
      ),
    ),
    [
      { line: 2, column: 3, code: "utility-covered" },
      { line: 3, column: 3, code: "utility-covered" },
    ],
  );
});

test("a type atom read names the type lane", () => {
  deepStrictEqual(
    slim(
      lintSanctionedCss(
        { root: "button", css: "button {\n  min-height: var(--font-style-label-size);\n}\n" },
        KNOWN,
      ),
    ),
    [{ line: 2, column: 3, code: "type-atom-read" }],
  );
});

test("the range share without a consumer names the unknown variable", () => {
  const css =
    'input[type="range"] {\n  background-image: linear-gradient(to right, var(--color-primary) 0, var(--color-primary) var(--range-progress, 0%), transparent var(--range-progress, 0%), transparent 100%);\n}\n';
  deepStrictEqual(slim(lintSanctionedCss({ root: "range", css }, KNOWN)), [
    { line: 2, column: 3, code: "unknown-css-var" },
  ]);
});

test("collected @keyframes reach the primitives layer via preflights", async () => {
  const uno = await createGenerator({
    presets: [
      spinPreset({
        theme: designLanguages.material,
        primitiveStyles: [
          {
            root: "probe",
            css: "@keyframes spin-probe { to { transform: rotate(1turn); } }\ndiv.probe { animation: spin-probe var(--motion-duration-fast) linear infinite; }",
          },
        ],
      }),
    ],
  });
  const { css } = await uno.generate('<div class="probe">x</div>');
  const primitivesSection = css.split("/* layer: primitives */")[1]?.split("/* layer:")[0] ?? "";
  assert(
    primitivesSection.includes("@keyframes spin-probe { to { transform: rotate(1turn); } }"),
    `primitives preflight emits collected @keyframes:\n${primitivesSection}`,
  );
});

test("empty and cyclic @apply are refused", () => {
  assert.throws(
    () => compileApplyPrimitives([{ root: "button", css: "button { @apply; }" }]),
    /empty @apply/,
  );
  assert.throws(
    () =>
      compileApplyPrimitives([
        { root: "button", css: "button { @apply primary; } .primary { @apply bg-primary; }" },
      ]),
    /cyclic/,
  );
});

test("@starting-style lints clean and collects parent", () => {
  const diagnostics = lintSanctionedCss(
    {
      root: "dialog",
      css: "@starting-style {\n  dialog[open] {\n    opacity: 0;\n  }\n}\n",
    },
    KNOWN,
  );
  deepStrictEqual(diagnostics, []);
});

for (const name of Object.keys(designLanguages) as Array<keyof typeof designLanguages>) {
  test(`all 27 primitive sheets lint clean under ${name}`, () => {
    const known = themeVars(designLanguages[name]);
    const optionalVars = shippedOptionalVars();
    for (const [root, source] of Object.entries(PRIMITIVE_SHEETS)) {
      deepStrictEqual(
        lintSanctionedCss(source, known, { optionalVars }),
        [],
        `${root}.css failed sanctioned lint under ${name}`,
      );
    }
  });
}

test("swatch primitive emits background-color reading consumer --swatch var", async () => {
  const uno = await createGenerator({
    presets: [spinPreset({ themes: { minimal: designLanguages.minimal } })],
  });
  const { css } = await uno.generate('<swatch class="s-md" style="--swatch: #c8102e"></swatch>');
  const swatchRule = sectionOf(css, "primitives").find((rule) => rule.selector === "swatch");
  assert(swatchRule !== undefined, "swatch base rule was emitted");
  assert(
    swatchRule.body.includes("background-color:var(--swatch, transparent)"),
    `swatch rule missing background-color: ${swatchRule.body}`,
  );
});
