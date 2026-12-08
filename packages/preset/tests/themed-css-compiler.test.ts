import { test } from "bun:test";
import assert, { deepStrictEqual } from "node:assert/strict";
import postcss from "postcss";
import { createGenerator } from "@unocss/core";
import {
  cssVarName,
  designLanguages,
  indexTree,
  parseTokens,
  type ThemeDocument,
} from "@spinjs/theme";
import { SPIN_CSS_LAYERS, spinPreset } from "../src/index.ts";
import { compileApplyPrimitives } from "../src/rules/primitives/compile-sheet.ts";
import type { ThemedCssDiagnostic } from "../src/rules/primitives/parse-sheet.ts";
import { validateThemedCss } from "../src/rules/primitives/validate-sheet.ts";
import { PRIMITIVE_SHEETS } from "../src/rules/primitives/index.ts";
import { shippedOptionalVars } from "../src/utils/theme-ref.ts";

interface Emitted {
  readonly layer: string | undefined;
  readonly parent: string | undefined;
  readonly selector: string;
  readonly body: string;
}

function sectionOf(css: string, layer: string): Emitted[] {
  const start = css.indexOf(`/* layer: ${layer} */`);
  assert(start !== -1, `the sheet carries a ${layer} layer`);
  const end = css.indexOf("/* layer:", start + 1);
  const text = end === -1 ? css.slice(start) : css.slice(start, end);
  const emitted: Emitted[] = [];
  const root = postcss.parse(text);
  const walk = (node: postcss.Container, activeLayer: string | undefined, parentAt: string | undefined): void => {
    for (const child of node.nodes ?? []) {
      if (child.type === "atrule") {
        const head = child.params ? `@${child.name} ${child.params}` : `@${child.name}`;
        if (child.name === "layer") {
          walk(child, child.params.trim(), parentAt);
        } else {
          walk(child, activeLayer, head);
        }
      } else if (child.type === "rule") {
        const body = (child.nodes ?? [])
          .filter((n): n is postcss.Declaration => n.type === "decl")
          .map((d) => `${d.prop}:${d.value};`)
          .join("");
        emitted.push({ layer: activeLayer, parent: parentAt, selector: child.selector, body });
      }
    }
  };
  walk(root, undefined, undefined);
  return emitted;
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

const slim = (found: readonly ThemedCssDiagnostic[]): Array<{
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

test("raw padding with a length is a raw literal; theme variable passes", () => {
  deepStrictEqual(
    slim(validateThemedCss({ root: "button", css: "button {\n  padding: 12px;\n}\n" }, KNOWN)),
    [{ line: 2, column: 3, code: "raw-literal" }],
  );
  deepStrictEqual(
    validateThemedCss(
      { root: "button", css: "button {\n  padding: var(--spacing-4);\n}\n" },
      KNOWN,
    ),
    [],
  );
});

test("a custom property still refuses a raw length", () => {
  deepStrictEqual(
    slim(validateThemedCss({ root: "button", css: "button {\n  --w: 2.75rem;\n}\n" }, KNOWN)),
    [{ line: 2, column: 3, code: "raw-literal" }],
  );
});

test("a hex ink on an allowlisted property is a raw literal", () => {
  deepStrictEqual(
    slim(
      validateThemedCss({ root: "button", css: "button {\n  outline: 0 solid #ff0000;\n}\n" }, KNOWN),
    ),
    [{ line: 2, column: 3, code: "raw-literal" }],
  );
});

test("a misspelled variable names the unknown variable", () => {
  deepStrictEqual(
    slim(
      validateThemedCss(
        { root: "button", css: "button {\n  outline: var(--focus-width) solid var(--color-primry);\n}\n" },
        KNOWN,
      ),
    ),
    [{ line: 2, column: 3, code: "unknown-css-var" }],
  );
});

test("border-color and box-shadow spending theme variables validate clean", () => {
  deepStrictEqual(
    validateThemedCss(
      { root: "button", css: "button {\n  border-color: var(--color-primary);\n  box-shadow: var(--shadow-control);\n}\n" },
      KNOWN,
    ),
    [],
  );
});

test("a type atom read names the type lane", () => {
  deepStrictEqual(
    slim(
      validateThemedCss(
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
  deepStrictEqual(slim(validateThemedCss({ root: "range", css }, KNOWN)), [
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
  const diagnostics = validateThemedCss(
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
        validateThemedCss(source, known, { optionalVars }),
        [],
        `${root}.css failed themed CSS lint under ${name}`,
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

test("@import inside a primitive sheet reports unsupported-import at its line and column", () => {
  deepStrictEqual(
    slim(validateThemedCss({ root: "button", css: 'button {\n  @apply bg-primary;\n}\n@import "./other.css";\n' }, KNOWN)),
    [{ line: 4, column: 1, code: "unsupported-import" }],
  );
});

test("standard CSS nesting flattens with & and descendant selectors", async () => {
  const uno = await createGenerator({
    presets: [
      spinPreset({
        theme: designLanguages.minimal,
        primitiveStyles: [
          {
            root: "probe",
            css: "div.probe {\n  @apply bg-surface;\n  &.primary {\n    @apply bg-primary;\n  }\n  > span {\n    color: var(--color-text-muted);\n  }\n}\n",
          },
        ],
      }),
    ],
  });
  const { css } = await uno.generate('<div class="probe primary"><span>x</span></div>', { preflights: false });
  const emitted = sectionOf(css, "primitives");
  deepStrictEqual(declarationsOf(ruleFor(emitted, "div.probe").body), { "background-color": "var(--color-surface)" });
  deepStrictEqual(declarationsOf(ruleFor(emitted, "div.probe.primary").body), { "background-color": "var(--color-primary)" });
  deepStrictEqual(declarationsOf(ruleFor(emitted, "div.probe > span").body), { color: "var(--color-text-muted)" });
});

test("compiled primitives register translate channels when utility scanning is off", async () => {
  const uno = await createGenerator({
    presets: [
      spinPreset({
        theme: designLanguages.minimal,
        emitUtilities: false,
        primitiveStyles: [
          {
            root: "probe",
            css: "div.probe { @apply translate-x-4; }",
          },
        ],
      }),
    ],
  });
  const { css } = await uno.generate('<div class="probe">x</div>', {
    preflights: true,
  });
  assert.match(
    css,
    /@property --spin-translate-x\s*\{[^}]*inherits:\s*false;[^}]*initial-value:\s*0px/,
    "the compiled translate utility spends a non-inheriting axis channel",
  );
  assert.match(
    css,
    /--spin-translate-x:\s*var\(--spacing-4\)/,
    "the compiled primitive still emits its translate utility",
  );
  deepStrictEqual(
    [...css.matchAll(/\/\* layer: ([^*]+) \*\//g)].map((match) =>
      (match[1] as string).trim()
    ),
    ["reset", "theme", "primitives"],
    "compiled translate channels do not create a utilities-only layer",
  );
});

test("selector-based collision fails loudly regardless of filename", async () => {
  await assert.rejects(
    async () =>
      await createGenerator({
        presets: [
          spinPreset({
            theme: designLanguages.minimal,
            primitiveStyles: [{ root: "foo", css: "button {\n  @apply bg-primary;\n}\n" }],
          }),
        ],
      }),
    /spin\/primitives\(foo\): selector claims "tag:button" which is already claimed by "button"/,
  );
  await assert.rejects(
    async () =>
      await createGenerator({
        presets: [
          spinPreset({
            theme: designLanguages.minimal,
            primitiveStyles: [{ root: "custom-panel", css: ".panel {\n  @apply bg-surface;\n}\n" }],
          }),
        ],
      }),
    /spin\/primitives\(custom-panel\): selector claims "class:\.panel" which is already claimed by "panel"/,
  );
});

test("class mode transforms native tag selectors to class opt-in without touching bare tags", async () => {
  const uno = await createGenerator({
    outputToCssLayers: SPIN_CSS_LAYERS,
    presets: [
      spinPreset({
        theme: designLanguages.minimal,
        primitiveMode: "class",
      }),
    ],
  });
  const { css } = await uno.generate(
    '<button class="button button-primary">Save</button><div class="prose"><h1>Title</h1></div><button>Bare</button>',
    { preflights: true },
  );
  assert(css.includes("@layer reset, theme, primitives, utilities;"));
  const primitives = sectionOf(css, "primitives");
  assert(primitives.length > 0 && primitives.every((rule) => rule.layer === "primitives"));
  const selectors = primitives.flatMap((rule) => rule.selector.split(",").map((s) => s.trim()));
  assert(selectors.includes(".button"));
  assert(selectors.includes(".button.button-primary"));
  assert(selectors.includes(".prose h1"));
  const bareSelectors = selectors.filter((s) => s === "button" || s === "h1" || s.startsWith(":is(button:where"));
  deepStrictEqual(bareSelectors, []);
});

for (const name of Object.keys(designLanguages) as Array<keyof typeof designLanguages>) {
  test(`all ${Object.keys(PRIMITIVE_SHEETS).length} sheets compile with zero missing utilities under ${name}`, async () => {
    const uno = await createGenerator({
      outputToCssLayers: SPIN_CSS_LAYERS,
      presets: [
        spinPreset({
          theme: designLanguages[name],
        }),
      ],
    });
    const tokens = [
      "<alert><badge><breadcrumbs><button class='primary'><card></card><details><dialog><fieldset><hr><kbd><label><meter><progress><prose><h1></h1></prose><swatch><table class='striped'></table><tooltip>",
      '<input type="text"><input type="checkbox"><input type="radio"><input type="range"><input type="checkbox" role="switch">',
      '<div class="breadcrumbs join panel skeleton stat-row stat visually-hidden"></div>',
    ].join(" ");
    const { css } = await uno.generate(tokens, { preflights: true });
    assert(css.includes("@layer primitives{"));
    assert(css.includes("@layer theme{"));
  });
}
