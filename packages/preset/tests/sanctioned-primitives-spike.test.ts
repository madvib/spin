import { test } from "bun:test";
import assert, { deepStrictEqual } from "node:assert/strict";
import { createGenerator } from "@unocss/core";
import { readFileSync } from "node:fs";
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
import { shippedOptionalVars } from "../src/utils/theme-ref.ts";
/**
 * Round 2 spike: sanctioned CSS with variable linting and component state.
 *
 * `spike/sanctioned/` carries the same primitives as `@apply`-only sheets
 * plus the lane-2 declarations the strict compiler refuses — widget plumbing
 * and state selectors that read theme variables directly. Every test below
 * states what the sheet carries; exact maps double as the parity record
 * against the generated rules.
 */

const SANCTIONED = new URL("../src/rules/primitives/spike/sanctioned/", import.meta.url);
const sanctionedCss = (name: string): string =>
  readFileSync(new URL(`${name}.css`, SANCTIONED), "utf8");

const BUTTON =
  ':is(button:where(:not([role])), :where([type="submit"], [type="reset"], [type="button"]:not([role]), [role="button"]))';
const ALIVE = ':not(:disabled):not([aria-disabled="true"])';
const IDLE = `${ALIVE}:not([aria-busy="true"])`;
const FALLBACK = "@supports not selector(:focus-visible)";
const CONTRAST =
  ':is(button:where(:not([role])), :where([type="submit"], [type="button"]:not([role]), [role="button"]))';

/** One emitted rule: its at-rule wrapper, its selector, its declarations. */
interface Emitted {
  readonly parent: string | undefined;
  readonly selector: string;
  readonly body: string;
}

/** Every rule the sheet carries in one layer, comments aside. */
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

/** One rule's declarations, as a property -> value table. */
function declarationsOf(body: string): Record<string, string> {
  const declarations: Record<string, string> = {};
  for (const statement of body.split(";")) {
    const text = statement.trim();
    if (text === "") continue;
    const colon = text.indexOf(":");
    declarations[text.slice(0, colon).trim()] = text.slice(colon + 1).trim();
  }
  return declarations;
}

/** The one rule for a selector, which the sheet carries exactly once. */
function ruleFor(emitted: readonly Emitted[], selector: string, parent?: string): Emitted {
  const found = emitted.filter((rule) => rule.selector === selector && rule.parent === parent);
  deepStrictEqual(found.length, 1, `the sheet carries one ${selector} rule`);
  return found[0]!;
}

/** Entries for the sanctioned sheets by root, with their consumer variables. */
function sanctionedEntries(roots: readonly string[]): Array<{
  root: string;
  css: string;
  mode: "sanctioned";
  consumerVars: string[];
}> {
  return roots.map((root) => ({
    root,
    css: sanctionedCss(root),
    mode: "sanctioned" as const,
    consumerVars: root === "range" ? ["--range-progress"] : [],
  }));
}

async function sanctionedSheet(
  markup: string,
  theme: ThemeDocument,
  roots: readonly string[],
): Promise<string> {
  const uno = await createGenerator({
    presets: [
      spinPreset({
        theme,
        primitives: roots.includes("button") ? ["button", "icon"] : [...roots],
        primitiveStyles: sanctionedEntries(roots),
      }),
    ],
  });
  return (await uno.generate(markup, { preflights: false })).css;
}

/** A theme's `--` custom properties, the lint's name table. */
function themeVars(theme: ThemeDocument): Set<string> {
  const parsed = parseTokens(theme);
  assert(parsed.ok, "the fixture theme parses");
  const leaves = indexTree(parsed.ok ? parsed.tree : []).leaves;
  return new Set(Object.values(leaves).map((leaf) => cssVarName(leaf.path)));
}

const THEMES = ["minimal", "neobrutalist", "glassmorphic", "material"] as const;
const themeDoc = (name: (typeof THEMES)[number]): ThemeDocument =>
  (designLanguages as Record<string, ThemeDocument>)[name]!;

const KNOWN = new Set([
  "--color-primary",
  "--color-border",
  "--color-accent",
  "--spacing-4",
  "--font-style-label-size",
  "--button-shadow",
  "--button-shadow-hover",
  "--radius-md",
]);

/** Line, column, and code only — the positioned contract diagnostics keep. */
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

test("raw padding with a length names the spacing lane", () => {
  deepStrictEqual(
    slim(lintSanctionedCss({ root: "button", css: "button {\n  padding: 12px;\n}\n" }, KNOWN)),
    [{ line: 2, column: 3, code: "utility-covered" }],
  );
});

test("raw padding with a variable still names the spacing lane", () => {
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

test("component fallbacks and consumer shares lint clean", () => {
  const css =
    "button {\n  border: var(--border-width) solid var(--button-edge, var(--color-border));\n  transform: translate(var(--button-hover-lift-x, 0), var(--button-hover-lift-y, 0));\n  background-image: linear-gradient(to right, var(--color-primary) 0, var(--color-primary) var(--range-progress, 0%), transparent var(--range-progress, 0%), transparent 100%);\n}\n";
  deepStrictEqual(
    lintSanctionedCss(
      { root: "button", css, consumerVars: ["--range-progress"] },
      new Set([...KNOWN, "--border-width"]),
      { optionalVars: shippedOptionalVars() },
    ),
    [],
  );
});

test("a spinner keyframe block lints clean and collects statically", () => {
  deepStrictEqual(
    lintSanctionedCss({ root: "button", css: "@keyframes spin {\n  to {\n    transform: rotate(360deg);\n  }\n}\n" }, KNOWN),
    [],
  );
  const compiled = compileApplyPrimitives(
    [{ root: "button", css: "@keyframes spin {\n  to {\n    transform: rotate(1turn);\n  }\n}\n", mode: "sanctioned" }],
    { knownVars: KNOWN },
  );
  deepStrictEqual(compiled.keyframes, ["@keyframes spin { to { transform: rotate(1turn); } }"]);
});
test("collected @keyframes reach the primitives layer via preflights", async () => {
  const uno = await createGenerator({
    presets: [
      spinPreset({
        theme: designLanguages.material,
        primitives: ["button"],
        primitiveStyles: sanctionedEntries(["button"]),
      }),
    ],
  });
  const { css } = await uno.generate('<button aria-busy="true">Save</button>');
  const primitivesSection = css.split("/* layer: primitives */")[1]?.split("/* layer:")[0] ?? "";
  assert(
    primitivesSection.includes("@keyframes spin { to { transform: rotate(1turn); } }"),
    `primitives preflight emits collected @keyframes:\n${primitivesSection}`,
  );
});

for (const name of THEMES) {
  test(`sanctioned sheets lint clean under ${name}`, () => {
    const known = themeVars(themeDoc(name));
    const optionalVars = shippedOptionalVars();
    for (const root of ["button", "range", "switch", "card", "carousel"] as const) {
      deepStrictEqual(
        lintSanctionedCss(
          {
            root,
            css: sanctionedCss(root),
            consumerVars: root === "range" ? ["--range-progress"] : [],
          },
          known,
          { optionalVars },
        ),
        [],
      );
    }
  });
}

const BUTTON_MARKUP =
  '<button class="primary danger ghost subtle outline secondary contrast s-lg bare">x</button>' +
  '<span role="group"><button>g</button><button aria-pressed="true">t</button></span>' +
  '<button class="button-icon">i</button>';

for (const name of THEMES) {
  test(`the sanctioned button hovers, presses, and focuses under ${name}`, async () => {
    const css = await sanctionedSheet(BUTTON_MARKUP, themeDoc(name), ["button"]);
    const emitted = sectionOf(css, "primitives");
    deepStrictEqual(
      declarationsOf(ruleFor(emitted, `${BUTTON}:hover${IDLE}`).body),
      {
        "box-shadow": "var(--shadow-control-hover)",
        transform: "translate(var(--button-hover-lift-x, 0), var(--button-hover-lift-y, 0))",
      },
    );
    deepStrictEqual(
      declarationsOf(ruleFor(emitted, `${BUTTON}:active${IDLE}`).body),
      {
        "box-shadow": "var(--shadow-control-active)",
        transform: "translate(var(--button-active-x, 0), var(--button-active-y, 0))",
      },
    );
    deepStrictEqual(
      declarationsOf(ruleFor(emitted, `${BUTTON}:focus-visible${ALIVE}`).body),
      {
        outline: "var(--focus-width) solid var(--color-focus-ring)",
        "outline-offset": "var(--focus-offset)",
        "border-color": "var(--color-focus-ring)",
      },
    );
    deepStrictEqual(
      declarationsOf(ruleFor(emitted, `${BUTTON}:focus:not(:focus-visible)`).body),
      { outline: "none" },
    );
    deepStrictEqual(
      declarationsOf(ruleFor(emitted, `button:focus${ALIVE}`, FALLBACK).body),
      {
        outline: "var(--focus-width) solid var(--color-focus-ring)",
        "outline-offset": "var(--focus-offset)",
        "border-color": "var(--color-focus-ring)",
      },
    );
  });

  test(`the sanctioned button base and joins hold under ${name}`, async () => {
    const css = await sanctionedSheet(BUTTON_MARKUP, themeDoc(name), ["button"]);
    const emitted = sectionOf(css, "primitives");
    const base = declarationsOf(ruleFor(emitted, BUTTON).body);
    deepStrictEqual(base["display"], "inline-flex");
    deepStrictEqual(base["box-sizing"], "border-box");
    deepStrictEqual(base["vertical-align"], "middle");
    deepStrictEqual(base["border-width"], "var(--border-width)");
    deepStrictEqual(base["border-style"], "solid");
    deepStrictEqual(base["border-color"], "var(--color-border-control)");
    deepStrictEqual(base["box-shadow"], "var(--shadow-control)");
    deepStrictEqual(base["border-radius"], "var(--radius-control)");
    deepStrictEqual(base["background-color"], "var(--color-surface-raised)");
    deepStrictEqual(
      base["min-height"],
      "calc(max(var(--font-style-body-size) * var(--font-style-body-leading), var(--font-style-label-size) * var(--font-style-label-leading)) + (2 * var(--spacing-2)) + (2 * var(--border-width)))",
    );
    deepStrictEqual(
      declarationsOf(ruleFor(emitted, 'span[role="group"] > button').body),
      {
        "border-radius": "var(--radius-none)",
        "margin-inline-start": "calc(-1 * var(--border-width))",
      },
    );
    const pressed = declarationsOf(
      ruleFor(emitted, 'span[role="group"] > button[aria-pressed="true"]').body,
    );
    deepStrictEqual(pressed["background-color"], "var(--color-primary)");
    deepStrictEqual(pressed["border-color"], "var(--color-primary)");
    deepStrictEqual(pressed["z-index"], "1");
  });

  test(`the sanctioned button paints its variants under ${name}`, async () => {
    const css = await sanctionedSheet(BUTTON_MARKUP, themeDoc(name), ["button"]);
    const emitted = sectionOf(css, "primitives");
    deepStrictEqual(
      declarationsOf(ruleFor(emitted, `${BUTTON}.primary, ${BUTTON}[variant~="primary"]`).body),
      {
        "background-color": "var(--color-primary)",
        color: "var(--color-on-primary)",
        "font-family": "var(--font-style-label-family)",
        "font-size": "var(--font-style-label-size)",
        "font-weight": "var(--font-style-label-weight)",
        "letter-spacing": "var(--font-style-label-tracking)",
        "line-height": "var(--font-style-label-leading)",
        "border-color": "var(--color-primary)",
      },
    );
    const danger = declarationsOf(
      ruleFor(emitted, `${BUTTON}.danger, ${BUTTON}[variant~="danger"]`).body,
    );
    deepStrictEqual(danger["background-color"], "var(--color-semantic-error)");
    deepStrictEqual(danger["color"], "var(--color-on-semantic-error)");
    deepStrictEqual(danger["border-color"], "var(--color-semantic-error)");
    const contrast = declarationsOf(
      ruleFor(emitted, `${CONTRAST}.contrast, ${CONTRAST}[variant~="contrast"]`).body,
    );
    deepStrictEqual(contrast["background-color"], "var(--color-text)");
    deepStrictEqual(contrast["color"], "var(--color-surface)");
    deepStrictEqual(contrast["border-color"], "var(--color-text)");
    deepStrictEqual(
      declarationsOf(ruleFor(emitted, ".bare, [variant~=\"bare\"]").body),
      {
        "background-color": "transparent",
        padding: "var(--spacing-0)",
        "border-color": "transparent",
        "border-radius": "var(--radius-none)",
        "box-shadow": "none",
        "backdrop-filter": "none",
        "-webkit-backdrop-filter": "none",
        cursor: "pointer",
        "min-height": "0",
        "text-transform": "none",
        "border-width": "0",
        color: "inherit",
        "font-weight": "normal",
        "letter-spacing": "normal",
      },
    );
    deepStrictEqual(
      declarationsOf(ruleFor(emitted, ".button-icon").body),
      {
        display: "inline-block",
        "vertical-align": "-0.125em",
        "font-size": "var(--icon-md)",
        flex: "none",
        "background-color": "currentColor",
      },
    );
    const spinner = declarationsOf(
      ruleFor(emitted, `${BUTTON}[aria-busy="true"]::after`).body,
    );
    deepStrictEqual(spinner["border-width"], "var(--border-width-2)");
    deepStrictEqual(spinner["border-style"], "solid");
    deepStrictEqual(spinner["border-color"], "currentColor");
    deepStrictEqual(spinner["border-block-start-color"], "transparent");
    deepStrictEqual(spinner["border-radius"], "var(--radius-full)");
    deepStrictEqual(spinner["animation"], "spin var(--motion-duration-loop) linear infinite");
  });

  test(`the sanctioned range draws its fill under ${name}`, async () => {
    const css = await sanctionedSheet('<input type="range">', themeDoc(name), ["range"]);
    const emitted = sectionOf(css, "primitives");
    deepStrictEqual(
      declarationsOf(ruleFor(emitted, 'input[type="range"]').body),
      {
        "background-color": "var(--color-surface-sunken)",
        cursor: "pointer",
        "min-height": "0",
        height: "var(--spacing-1)",
        padding: "var(--spacing-0)",
        "border-style": "none",
        "border-radius": "var(--radius-full)",
        appearance: "none",
        "-webkit-appearance": "none",
        "-moz-appearance": "none",
        "background-image":
          "linear-gradient(to right, var(--color-primary) 0, var(--color-primary) var(--range-progress, 0%), transparent var(--range-progress, 0%), transparent 100%)",
      },
    );
    deepStrictEqual(
      declarationsOf(ruleFor(emitted, 'input[type="range"]::-webkit-slider-thumb').body),
      {
        width: "var(--spacing-4)",
        height: "var(--spacing-4)",
        "border-radius": "var(--radius-full)",
        "border-width": "var(--border-width)",
        "border-style": "solid",
        "border-color": "var(--color-primary)",
        cursor: "pointer",
        "-webkit-appearance": "none",
        appearance: "none",
      },
    );
    deepStrictEqual(
      declarationsOf(ruleFor(emitted, 'input[type="range"]::-moz-range-progress').body),
      {
        height: "var(--spacing-1)",
        "border-radius": "var(--radius-full)",
        "background-color": "var(--color-primary)",
      },
    );
  });

  test(`the sanctioned switch travels its grid under ${name}`, async () => {
    const css = await sanctionedSheet(
      '<input type="checkbox" role="switch">',
      themeDoc(name),
      ["switch"],
    );
    const emitted = sectionOf(css, "primitives");
    const shell = declarationsOf(
      ruleFor(emitted, 'input[type="checkbox"][role="switch"]').body,
    );
    deepStrictEqual(shell["display"], "inline-grid");
    deepStrictEqual(shell["grid-template-columns"], "0fr 1fr 1fr");
    deepStrictEqual(shell["position"], "relative");
    deepStrictEqual(
      shell["transition-property"],
      "grid-template-columns, background-color, border-color",
    );
    deepStrictEqual(
      shell["width"],
      "calc((var(--spacing-4) * 2) - var(--border-width) * 2)",
    );
    const thumb = declarationsOf(
      ruleFor(emitted, 'input[type="checkbox"][role="switch"]::before').body,
    );
    deepStrictEqual(thumb["grid-column"], "2");
    deepStrictEqual(thumb["grid-row"], "1");
    deepStrictEqual(
      thumb["height"],
      "calc(var(--spacing-4) - var(--border-width) * 2 - var(--spacing-4) / 8)",
    );
    deepStrictEqual(
      declarationsOf(ruleFor(emitted, 'input[type="checkbox"][role="switch"]:checked').body)[
        "grid-template-columns"
      ],
      "1fr 1fr 0fr",
    );
    deepStrictEqual(
      declarationsOf(
        ruleFor(emitted, 'input[type="checkbox"][role="switch"]:indeterminate').body,
      ),
      { "grid-template-columns": "0.5fr 1fr 0.5fr" },
    );
  });

  test(`the sanctioned card grids its header under ${name}`, async () => {
    const css = await sanctionedSheet(
      "<card><card-header><card-title>t</card-title><card-action>a</card-action></card-header>" +
        "<card-content>c</card-content><card-footer>f</card-footer></card>" +
        '<card class="card-default">d</card>' +
        '<card class="card-ghost card-wide"><card-figure>g</card-figure>' +
        "<card-description>d</card-description></card>",
      themeDoc(name),
      ["card"],
    );
    const emitted = sectionOf(css, "primitives");
    const surface = declarationsOf(ruleFor(emitted, "card").body);
    deepStrictEqual(surface["display"], "flex");
    deepStrictEqual(
      surface["border"],
      "var(--border-width) solid var(--card-border, var(--color-border))",
    );
    deepStrictEqual(surface["box-shadow"], "var(--shadow-surface)");
    if (name === "glassmorphic") {
      deepStrictEqual(surface["backdrop-filter"], "blur(var(--surface-blur))");
      deepStrictEqual(surface["-webkit-backdrop-filter"], "blur(var(--surface-blur))");
    } else {
      deepStrictEqual(surface, {
        display: "flex",
        "flex-direction": "column",
        gap: "var(--spacing-4)",
        "border-radius": "var(--radius-surface)",
        "box-shadow": "var(--shadow-surface)",
        "background-color": "var(--color-surface-raised)",
        border: "var(--border-width) solid var(--card-border, var(--color-border))",
      });
    }
    deepStrictEqual(
      declarationsOf(ruleFor(emitted, "card-header").body),
      {
        display: "grid",
        "align-items": "flex-start",
        gap: "var(--spacing-4)",
        "row-gap": "var(--spacing-1)",
        "padding-inline-start": "var(--spacing-4)",
        "padding-inline-end": "var(--spacing-4)",
        "padding-top": "var(--spacing-4)",
        "grid-template-columns": "minmax(0, 1fr) auto",
      },
    );
    const title = declarationsOf(ruleFor(emitted, "card-title").body);
    deepStrictEqual(title["grid-column"], "1");
    deepStrictEqual(title["min-width"], "0");
    const action = declarationsOf(ruleFor(emitted, "card-action").body);
    deepStrictEqual(action["grid-column"], "2");
    deepStrictEqual(action["grid-row"], "1");
    deepStrictEqual(
      declarationsOf(ruleFor(emitted, "card.card-ghost").body),
      {
        "background-color": "transparent",
        border: "none",
        "box-shadow": "none",
        "backdrop-filter": "none",
        "-webkit-backdrop-filter": "none",
      },
    );
    deepStrictEqual(declarationsOf(ruleFor(emitted, "card.card-default").body), {
      width: "100%",
      "max-width": "var(--card-width)",
    });
  });
}

test("the sanctioned carousel answers state, not class toggles", async () => {
  const css = await sanctionedSheet(
    '<div class="carousel-viewport" data-dragging="true">' +
      '<div class="carousel-slide" aria-current="true">s</div>' +
      '<button class="indicator" aria-current="true">i</button>' +
      '<button class="indicator">j</button></div>',
    designLanguages.minimal,
    ["carousel"],
  );
  const emitted = sectionOf(css, "primitives");
  const dragging = declarationsOf(
    ruleFor(emitted, '.carousel-viewport[data-dragging="true"]').body,
  );
  deepStrictEqual(dragging["cursor"], "grabbing");
  deepStrictEqual(dragging["scroll-snap-type"], "none");
  deepStrictEqual(
    declarationsOf(ruleFor(emitted, ".carousel-slide").body)["opacity"],
    "var(--opacity-50)",
  );
  deepStrictEqual(
    declarationsOf(ruleFor(emitted, '.carousel-slide[aria-current="true"]').body),
    { opacity: "var(--opacity-100)" },
  );
  const base = declarationsOf(ruleFor(emitted, ".indicator").body);
  deepStrictEqual(base["height"], "var(--spacing-2)");
  deepStrictEqual(base["width"], "var(--spacing-2)");
  deepStrictEqual(
    declarationsOf(ruleFor(emitted, '.indicator[aria-current="true"]').body),
    { width: "var(--spacing-4)", "border-color": "transparent" },
  );
  const order = emitted.map((rule) => rule.selector);
  assert(
    order.indexOf('.indicator[aria-current="true"]') > order.indexOf(".indicator"),
    "the current indicator sounds after — and above — the base",
  );
});

test("the spike records its sheet sizes", () => {
  const sources: Array<[file: string, css: string]> = [
    ["button.ts", readFileSync(new URL("../../button.ts", SANCTIONED), "utf8")],
    ["card.ts", readFileSync(new URL("../../card.ts", SANCTIONED), "utf8")],
    ["range.ts", readFileSync(new URL("../../range.ts", SANCTIONED), "utf8")],
    ["control.ts", readFileSync(new URL("../../control.ts", SANCTIONED), "utf8")],
    ["button.css", sanctionedCss("button")],
    ["range.css", sanctionedCss("range")],
    ["switch.css", sanctionedCss("switch")],
    ["card.css", sanctionedCss("card")],
    ["carousel.css", sanctionedCss("carousel")],
  ];
  const lines = (text: string): number => text.split("\n").length;
  const report = sources
    .map(([file, css]) => `${file}: ${lines(css)} lines`)
    .join("\n");
  // eslint-disable-next-line no-console
  console.log(`sanctioned line counts\n${report}`);
  for (const [file] of sources) assert(report.includes(file), `the report names ${file}`);
});
