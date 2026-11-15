import { test } from "bun:test";
import assert, { deepStrictEqual } from "node:assert/strict";
import { createGenerator } from "@unocss/core";
import { readFileSync } from "node:fs";
import { designLanguages, type ThemeDocument } from "@spinjs/theme";
import { spinPreset } from "../src/index.ts";
import { compileApplyPrimitives } from "../src/rules/primitives/apply-compiler.ts";

/**
 * Track B spike: `@apply`-only primitives compiled to lazy rules.
 *
 * `button.css` and `card.css` compile and run behind the opt-in
 * `primitiveStyles` option; `range.css` intentionally does not — its widget
 * plumbing is what the strict compiler exists to refuse. Each test below
 * answers one of the spike's empirical questions, and every gap it records
 * is a positive statement about what the sheet carries, never an absence.
 */

const SPIKE = new URL("../src/rules/primitives/spike/", import.meta.url);
const buttonCss = readFileSync(new URL("button.css", SPIKE), "utf8");
const cardCss = readFileSync(new URL("card.css", SPIKE), "utf8");
const rangeCss = readFileSync(new URL("range.css", SPIKE), "utf8");

const BUTTON =
  ':is(button:where(:not([role])), :where([type="submit"], [type="reset"], [type="button"]:not([role]), [role="button"]))';
const ALIVE = ':not(:disabled):not([aria-disabled="true"])';
const IDLE = `${ALIVE}:not([aria-busy="true"])`;
const DEAD = ':is(:disabled, [aria-disabled="true"])';
const FALLBACK = "@supports not selector(:focus-visible)";

/** One emitted rule: its at-rule wrapper, its selector, its declarations. */
interface Emitted {
  readonly parent: string | undefined;
  readonly selector: string;
  readonly body: string;
}

/** Every rule the sheet carries in one layer, comments aside. */
function sectionOf(css: string, layer: string): Emitted[] {
  const section = css.split(`/* layer: ${layer} */`)[1]?.split("/* layer:")[0] ?? "";
  return rulesOf(section, undefined);
}

function rulesOf(css: string, parent: string | undefined): Emitted[] {
  const out: Emitted[] = [];
  let i = 0;
  while (i < css.length) {
    while (i < css.length && /\s/.test(css[i]!)) i++;
    if (i >= css.length) break;
    const open = indexOfBrace(css, i);
    if (open === -1) break;
    const head = css.slice(i, open).trim();
    const close = matchBrace(css, open);
    const body = css.slice(open + 1, close);
    i = close + 1;
    if (head.startsWith("@")) out.push(...rulesOf(body, head));
    else if (head !== "") out.push({ parent, selector: head, body: body.trim() });
  }
  return out;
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
  throw new Error("test: unbalanced braces in generated sheet");
}

/** One rule's declarations, as a property -> value table. */
function declarationsOf(body: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const entry of body.split(";")) {
    const text = entry.trim();
    if (text === "") continue;
    const colon = text.indexOf(":");
    if (colon === -1) continue;
    out[text.slice(0, colon).trim()] = text.slice(colon + 1).trim();
  }
  return out;
}

/** The one rule for a selector, which the sheet must carry exactly once. */
function ruleFor(emitted: readonly Emitted[], selector: string, parent?: string): Emitted {
  const found = emitted.filter((rule) => rule.selector === selector && rule.parent === parent);
  deepStrictEqual(
    found.length,
    1,
    `the sheet carries ${found.length} rules for ${parent === undefined ? "" : `${parent} `}${selector}`,
  );
  return found[0]!;
}

/** A selector set as comparable keys, parents included. */
function keysOf(emitted: readonly Emitted[]): string[] {
  return emitted.map((rule) => `${rule.parent ?? ""}\n${rule.selector}`).sort();
}

async function spikedSheet(
  markup: string,
  theme: ThemeDocument,
  roots: readonly string[] = ["button", "card"],
): Promise<string> {
  const sources = {
    button: buttonCss,
    card: cardCss,
  } as const;
  const uno = await createGenerator({
    presets: [
      spinPreset({
        theme,
        primitiveStyles: roots.map((root) => ({
          root,
          css: sources[root as keyof typeof sources],
        })),
      }),
    ],
  });
  return (await uno.generate(markup, { preflights: false })).css;
}

/** The base button's seven selectors: the control and its six states. */
function baseSelectors(): Array<{ parent?: string; selector: string }> {
  return [
    { selector: BUTTON },
    { selector: `${BUTTON}:hover${IDLE}` },
    { selector: `${BUTTON}:active${IDLE}` },
    { selector: `${BUTTON}:focus-visible${ALIVE}` },
    { selector: `${BUTTON}:focus:not(:focus-visible)` },
    { parent: FALLBACK, selector: `button:focus${ALIVE}` },
    { selector: `${BUTTON}:disabled, ${BUTTON}[aria-disabled="true"]` },
  ];
}

/** A variant's paint and the dead state that overrules it. */
function variantSelectors(name: string): Array<{ parent?: string; selector: string }> {
  return [
    { selector: `${BUTTON}.${name}, ${BUTTON}[variant~="${name}"]` },
    { selector: `${BUTTON}.${name}${DEAD}, ${BUTTON}[variant~="${name}"]${DEAD}` },
  ];
}

function expectedKeys(selectors: ReadonlyArray<{ parent?: string; selector: string }>): string[] {
  return selectors.map((rule) => `${rule.parent ?? ""}\n${rule.selector}`).sort();
}

test("a bare button emits exactly the base control and its six states", async () => {
  const css = await spikedSheet("<button>Save</button>", designLanguages.neobrutalist);
  const emitted = sectionOf(css, "primitives");
  deepStrictEqual(emitted.length, 7);
  deepStrictEqual(keysOf(emitted), expectedKeys(baseSelectors()));
});

test("one variant adds exactly its paint and its dead state", async () => {
  const css = await spikedSheet(
    '<button class="primary">Save</button>',
    designLanguages.neobrutalist,
  );
  const emitted = sectionOf(css, "primitives");
  deepStrictEqual(emitted.length, 9);
  deepStrictEqual(
    keysOf(emitted),
    expectedKeys([...baseSelectors(), ...variantSelectors("primary")]),
  );
});

test("three variants emit a strictly larger ruleset, one rule per variant block", async () => {
  const css = await spikedSheet(
    '<button class="primary danger pill">Save</button>',
    designLanguages.neobrutalist,
  );
  const emitted = sectionOf(css, "primitives");
  deepStrictEqual(emitted.length, 12);
  deepStrictEqual(
    keysOf(emitted),
    expectedKeys([
      ...baseSelectors(),
      ...variantSelectors("primary"),
      ...variantSelectors("danger"),
      { selector: ".pill" },
    ]),
  );
  assert(emitted.length > 9, "three variants must emit more than one");
});

test("the compiler inventories variants and utilities without probing rules", () => {
  const compiled = compileApplyPrimitives([{ root: "button", css: buttonCss }]);
  deepStrictEqual(compiled.rules.length, 13);
  // Eleven variants: the spike carries no contrast, icon, or button-icon, and
  // the inventory says so — a consumer reads this list, not the rule bodies.
  deepStrictEqual(compiled.variants, [
    "bare",
    "danger",
    "ghost",
    "outline",
    "pill",
    "primary",
    "s-lg",
    "s-sm",
    "s-xs",
    "secondary",
    "subtle",
  ]);
  deepStrictEqual(compiled.utilities, [
    "backdrop-blur-none",
    "bg-accent",
    "bg-disabled",
    "bg-primary",
    "bg-secondary",
    "bg-semantic-error",
    "bg-surface",
    "bg-surface-raised",
    "bg-transparent",
    "border",
    "border-0",
    "border-accent",
    "border-on-disabled",
    "border-primary",
    "border-semantic-error",
    "border-strong",
    "border-transparent",
    "button-active",
    "button-edge",
    "button-hover-lift",
    "button-radius",
    "button-shadow",
    "button-shadow-active",
    "button-shadow-hover",
    "cursor-not-allowed",
    "cursor-pointer",
    "duration-fast",
    "ease-standard",
    "gap-2",
    "inline-flex",
    "items-center",
    "items-stretch",
    "justify-center",
    "min-h-0",
    "min-h-control",
    "ms-0",
    "no-underline",
    "normal-case",
    "outline-none",
    "outline-ring",
    "p-0",
    "pb-1",
    "pb-4",
    "pe-2",
    "pe-8",
    "ps-2",
    "ps-8",
    "pt-1",
    "pt-4",
    "px-4",
    "py-2",
    "rounded-ee-md",
    "rounded-es-md",
    "rounded-full",
    "rounded-md",
    "rounded-none",
    "rounded-se-md",
    "rounded-ss-md",
    "select-none",
    "shadow-none",
    "text-center",
    "text-on-accent",
    "text-on-disabled",
    "text-on-primary",
    "text-on-secondary",
    "text-on-semantic-error",
    "transform-none",
    "transition",
    "type-code",
    "type-label",
    "type-subtitle",
    "whitespace-nowrap",
    "z-1",
  ]);
  const card = compileApplyPrimitives([{ root: "card", css: cardCss }]);
  deepStrictEqual(card.rules.length, 11);
  deepStrictEqual(card.variants, ["card-ghost", "card-narrow", "card-wide"]);
});

test("a variant under a prefix never reaches the primitive rule", async () => {
  const css = await spikedSheet(
    '<button class="hover:primary">Save</button>',
    designLanguages.neobrutalist,
  );
  const emitted = sectionOf(css, "primitives");
  deepStrictEqual(keysOf(emitted), expectedKeys(baseSelectors()));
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

/** Compiling must throw synchronously, naming the root and the selector. */
function throwsWith(root: string, css: string, message: string): void {
  try {
    compileApplyPrimitives([{ root, css }]);
  } catch (error) {
    deepStrictEqual((error as Error).message, message);
    return;
  }
  assert.fail(`compiling ${JSON.stringify(css)} threw nothing`);
}
/** Range CSS with its plumbing stripped line by line, violations in file order. */
function stripRangePlumbing(): { violations: string[]; subset: string } {
  const violations: string[] = [];
  const lines = rangeCss.split("\n");
  let compiled = false;
  for (let round = 0; round < 20 && !compiled; round++) {
    try {
      compileApplyPrimitives([{ root: "range", css: lines.join("\n") }]);
      compiled = true;
    } catch (error) {
      const message = (error as Error).message;
      violations.push(message);
      const decl = /declaration "([^"]+)" in/.exec(message)?.[1];
      assert(decl !== undefined, `unexpected violation shape: ${message}`);
      const index = lines.findIndex((line) => line.trim() === `${decl};`);
      assert(index !== -1, `violation names no line: ${message}`);
      lines.splice(index, 1);
    }
  }
  assert(compiled, "removing every violation must leave a compiling stylesheet");
  return { violations, subset: lines.join("\n") };
}

test("raw CSS declarations are refused with the root and selector named", () => {
  throwsWith(
    "button",
    "button { padding: 12px; }",
    'spin/primitives(button): raw CSS declaration "padding: 12px" in "button" is forbidden — use @apply with Spin utilities',
  );
  throwsWith(
    "button",
    "button { color: #ff0000; }",
    'spin/primitives(button): raw CSS declaration "color: #ff0000" in "button" is forbidden — use @apply with Spin utilities',
  );
});

test("!important inside @apply is refused", () => {
  throwsWith(
    "button",
    "button { @apply bg-primary !important; }",
    'spin/primitives(button): !important is forbidden in @apply for "button"',
  );
});

test("at-rules other than @supports/@media are refused", () => {
  throwsWith(
    "button",
    '@import "reset.css";',
    'spin/primitives(button): unsupported at-rule "@import" — only @supports/@media and @apply are allowed',
  );
  throwsWith(
    "button",
    "@keyframes spin { to { transform: rotate(1turn); } }",
    'spin/primitives(button): unsupported at-rule "@keyframes" — only @supports/@media and @apply are allowed',
  );
});

test("empty and cyclic @apply are refused", () => {
  throwsWith(
    "button",
    "button { @apply; }",
    'spin/primitives(button): empty @apply in "button" — name the Spin utilities it spends',
  );
  throwsWith(
    "button",
    "button { @apply primary; } .primary { @apply bg-primary; }",
    'spin/primitives(button): @apply of "primary" in "button" is cyclic — a primitive cannot apply its own "primary" trigger',
  );
});

test("an unknown Spin utility fails generation", async () => {
  const uno = await createGenerator({
    presets: [
      spinPreset({
        theme: designLanguages.minimal,
        primitiveStyles: [{ root: "button", css: "button { @apply bg-hotpink-999; }" }],
      }),
    ],
  });
  await assert.rejects(
    uno.generate("<button>x</button>"),
    /spin\/primitives\(button\): unknown Spin utility "bg-hotpink-999" in "button"/,
  );
});

test("the default ink has no utility, so the base inherits it", async () => {
  // `text-text` is dead by design — the default ink needs no naming — which
  // leaves an @apply-only base no way to state its own color. The base omits
  // it and inherits the page ink, the way the select trigger already does.
  const uno = await createGenerator({
    presets: [
      spinPreset({
        theme: designLanguages.minimal,
        primitiveStyles: [{ root: "button", css: "button { @apply text-text; }" }],
      }),
    ],
  });
  await assert.rejects(
    uno.generate("<button>x</button>"),
    /spin\/primitives\(button\): unknown Spin utility "text-text" in "button"/,
  );
  const css = await spikedSheet("<button>x</button>", designLanguages.minimal, ["button"]);
  deepStrictEqual(declarationsOf(ruleFor(sectionOf(css, "primitives"), BUTTON).body), {
    display: "inline-flex",
    "align-items": "center",
    "justify-content": "center",
    gap: "var(--spacing-2)",
    "min-height":
      "calc(max(var(--font-style-body-size) * var(--font-style-body-leading), var(--font-style-label-size) * var(--font-style-label-leading)) + (2 * var(--spacing-2)) + (2 * var(--border-width)))",
    "padding-left": "var(--spacing-4)",
    "padding-right": "var(--spacing-4)",
    "padding-top": "var(--spacing-2)",
    "padding-bottom": "var(--spacing-2)",
    "font-family": "var(--font-style-label-family)",
    "font-size": "var(--font-style-label-size)",
    "font-weight": "var(--font-style-label-weight)",
    "letter-spacing": "var(--font-style-label-tracking)",
    "line-height": "var(--font-style-label-leading)",
    "background-color": "var(--color-surface-raised)",
    "border-width": "var(--border-width)",
    "border-style": "solid",
    "border-color": "var(--color-border)",
    "border-radius": "var(--button-radius)",
    "box-shadow": "var(--button-shadow)",
    "transition-property":
      "color, background-color, border-color, text-decoration-color, fill, stroke, opacity, box-shadow, transform, translate, scale, rotate",
    "transition-duration": "var(--motion-duration-fast)",
    "transition-timing-function": "var(--motion-easing-standard)",
    cursor: "pointer",
    "user-select": "none",
    "text-align": "center",
    "text-decoration": "none",
    "white-space": "nowrap",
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

test("a utility overrides the primitive, in the default layer after it", async () => {
  const css = await spikedSheet(
    '<button class="primary rounded-full">Go</button>',
    designLanguages.neobrutalist,
  );
  const primitivesAt = css.indexOf("/* layer: primitives */");
  const defaultAt = css.indexOf("/* layer: default */");
  const variantAt = css.indexOf(".primary");
  const utilityAt = css.indexOf(".rounded-full");
  assert(primitivesAt !== -1 && defaultAt !== -1, `both layers are in the sheet:\n${css}`);
  assert(variantAt !== -1 && utilityAt !== -1, `both selectors are in the sheet:\n${css}`);
  assert(primitivesAt < defaultAt, `primitives sorts before default:\n${css}`);
  assert(variantAt < utilityAt, `the variant sorts before the utility:\n${css}`);
  const utility = ruleFor(sectionOf(css, "default"), ".rounded-full");
  deepStrictEqual(declarationsOf(utility.body), { "border-radius": "var(--radius-full)" });
});

test("spiking a root leaves every other primitive on its generated rules", async () => {
  const markup = "<badge>3</badge>";
  const spiked = await spikedSheet(markup, designLanguages.minimal);
  const uno = await createGenerator({ presets: [spinPreset({ theme: designLanguages.minimal })] });
  const plain = (await uno.generate(markup, { preflights: false })).css;
  deepStrictEqual(sectionOf(spiked, "primitives"), sectionOf(plain, "primitives"));
});

test("neobrutalist spends its edge, lift, and press tokens through the spike", async () => {
  const css = await spikedSheet("<button>Go</button>", designLanguages.neobrutalist);
  const emitted = sectionOf(css, "primitives");
  const base = declarationsOf(ruleFor(emitted, BUTTON).body);
  deepStrictEqual(base["border-color"], "var(--button-edge)");
  deepStrictEqual(base["box-shadow"], "var(--button-shadow)");
  deepStrictEqual(base["border-radius"], "var(--button-radius)");
  const hover = declarationsOf(ruleFor(emitted, `${BUTTON}:hover${IDLE}`).body);
  deepStrictEqual(hover["box-shadow"], "var(--button-shadow-hover)");
  deepStrictEqual(
    hover["transform"],
    "translate(var(--button-hover-lift-x, 0), var(--button-hover-lift-y, 0))",
  );
  const active = declarationsOf(ruleFor(emitted, `${BUTTON}:active${IDLE}`).body);
  deepStrictEqual(active["box-shadow"], "var(--button-shadow-active)");
  deepStrictEqual(
    active["transform"],
    "translate(var(--button-active-x, 0), var(--button-active-y, 0))",
  );
});

test("minimal omits its undeclared lift and press without empty declarations", async () => {
  const css = await spikedSheet("<button>Go</button>", designLanguages.minimal);
  const emitted = sectionOf(css, "primitives");
  deepStrictEqual(
    keysOf(emitted),
    expectedKeys(baseSelectors().filter((rule) => !rule.selector.includes(":active"))),
  );
  const base = declarationsOf(ruleFor(emitted, BUTTON).body);
  deepStrictEqual(base["border-color"], "var(--color-border)");
  deepStrictEqual(base["box-shadow"], "var(--button-shadow)");
  deepStrictEqual(declarationsOf(ruleFor(emitted, `${BUTTON}:hover${IDLE}`).body), {
    "box-shadow": "var(--button-shadow-hover)",
  });
});

test("glassmorphic spends its edge but omits the lift it never declares", async () => {
  const css = await spikedSheet("<button>Go</button>", designLanguages.glassmorphic);
  const emitted = sectionOf(css, "primitives");
  deepStrictEqual(
    keysOf(emitted),
    expectedKeys(baseSelectors().filter((rule) => !rule.selector.includes(":active"))),
  );
  deepStrictEqual(
    declarationsOf(ruleFor(emitted, BUTTON).body)["border-color"],
    "var(--button-edge)",
  );
  deepStrictEqual(declarationsOf(ruleFor(emitted, `${BUTTON}:hover${IDLE}`).body), {
    "box-shadow": "var(--button-shadow-hover)",
  });
});

test("card component tokens re-theme while scale fallbacks hold the shape", async () => {
  const glass = sectionOf(
    await spikedSheet("<card></card>", designLanguages.glassmorphic),
    "primitives",
  );
  deepStrictEqual(
    declarationsOf(
      ruleFor(glass, "card:not(:has(> :is(card-header, card-content, card-footer, card-figure)))")
        .body,
    ),
    { padding: "var(--card-padding)" },
  );
  const neo = sectionOf(
    await spikedSheet("<card></card>", designLanguages.neobrutalist),
    "primitives",
  );
  deepStrictEqual(declarationsOf(ruleFor(neo, "card").body)["border-color"], "var(--card-border)");
  // The surface gap reads the spacing scale, not the card's padding step: one
  // component token spent on two properties has exactly one utility.
  const minimal = sectionOf(
    await spikedSheet("<card></card>", designLanguages.minimal),
    "primitives",
  );
  deepStrictEqual(declarationsOf(ruleFor(minimal, "card").body)["gap"], "var(--spacing-4)");
});

test("range widget plumbing fails strict compilation, one exact diagnostic per line", () => {
  const { violations } = stripRangePlumbing();
  const groove = 'input[type="range"]';
  const webkitThumb = 'input[type="range"]::-webkit-slider-thumb';
  const mozThumb = 'input[type="range"]::-moz-range-thumb';
  const pressedThumb =
    'input[type="range"]:not(:disabled):not([aria-disabled="true"])::-webkit-slider-thumb:active';
  const refused = (decl: string, selector: string) =>
    `spin/primitives(range): raw CSS declaration "${decl}" in "${selector}" is forbidden — use @apply with Spin utilities`;
  deepStrictEqual(violations, [
    refused("appearance: none", groove),
    refused("-webkit-appearance: none", groove),
    refused("-moz-appearance: none", groove),
    refused(
      "background-image: linear-gradient(to right, var(--color-primary) 0, var(--color-primary) var(--range-progress, 0%), transparent var(--range-progress, 0%), transparent 100%)",
      groove,
    ),
    refused("-webkit-appearance: none", webkitThumb),
    refused("appearance: none", webkitThumb),
    refused("-moz-appearance: none", mozThumb),
    refused("appearance: none", mozThumb),
    refused("-webkit-appearance: none", pressedThumb),
  ]);
});

test("the range subset that compiles emits every track and thumb selector", async () => {
  const { subset } = stripRangePlumbing();
  const uno = await createGenerator({
    presets: [
      spinPreset({
        theme: designLanguages.minimal,
        primitives: ["range"],
        primitiveStyles: [{ root: "range", css: subset }],
      }),
    ],
  });
  const { css } = await uno.generate('<input type="range">', { preflights: false });
  const emitted = sectionOf(css, "primitives");
  deepStrictEqual(
    keysOf(emitted),
    expectedKeys([
      { selector: 'input[type="range"]' },
      // The two thumbs share every declaration, so the sheet merges them.
      {
        selector:
          'input[type="range"]::-moz-range-thumb,\ninput[type="range"]::-webkit-slider-thumb',
      },
      { selector: 'input[type="range"]::-moz-range-track' },
      { selector: 'input[type="range"]::-moz-range-progress' },
      { selector: 'input[type="range"]:focus-visible' },
      { selector: 'input[type="range"]:is(:disabled, [aria-disabled="true"])' },
      {
        selector:
          'input[type="range"]:not(:disabled):not([aria-disabled="true"])::-webkit-slider-thumb:active',
      },
    ]),
  );
  deepStrictEqual(declarationsOf(ruleFor(emitted, 'input[type="range"]').body), {
    "background-color": "var(--color-surface-sunken)",
    cursor: "pointer",
    "min-height": "0",
    height: "var(--spacing-1)",
    padding: "var(--spacing-0)",
    "border-style": "none",
    "border-radius": "var(--radius-full)",
  });
  deepStrictEqual(
    declarationsOf(ruleFor(emitted, 'input[type="range"]::-moz-range-progress').body),
    {
      height: "var(--spacing-1)",
      "border-radius": "var(--radius-full)",
      "background-color": "var(--color-primary)",
    },
  );
});

test("a select trigger resolves its layout and focus against the spike", async () => {
  const markup = readFileSync(
    new URL("../../components/src/select/examples/basic.html", import.meta.url),
    "utf8",
  ).replace('["bare ', '["');
  assert(!markup.includes('"bare'), "the trigger wears no reset class");
  const css = await spikedSheet(markup, designLanguages.minimal);
  const base = declarationsOf(ruleFor(sectionOf(css, "primitives"), BUTTON).body);
  assert.match(base["min-height"] ?? "", /^calc\(max\(/, "the spike floors the trigger");
  const focus = declarationsOf(
    ruleFor(sectionOf(css, "primitives"), `${BUTTON}:focus-visible${ALIVE}`).body,
  );
  deepStrictEqual(focus["outline"], "var(--focus-width) solid var(--color-focus-ring)");
  deepStrictEqual(focus["outline-offset"], "var(--focus-offset)");
  const trigger = ruleFor(sectionOf(css, "default"), ".h-8");
  deepStrictEqual(declarationsOf(trigger.body), { height: "var(--spacing-8)" });
});
