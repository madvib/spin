import { test } from "bun:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const read = (stem: string): string =>
  readFileSync(new URL(`./examples/${stem}.spin`, import.meta.url), "utf8");

const presentation = readFileSync(
  new URL("./listbox.presentation.ts", import.meta.url),
  "utf8",
);

const STEMS = readdirSync(new URL("./examples/", import.meta.url))
  .filter((file) => file.endsWith(".spin"))
  .map((file) => file.slice(0, -".spin".length))
  .sort();

/** The variant keys a part/slot declares, read from the source that types its bag. */
const variantsOf = (name: string): string => {
  const start = presentation.indexOf(`    ${name}: {`);
  assert.ok(start !== -1, `presentation must declare ${name}`);
  const variants = presentation.indexOf("      variants:", start);
  const attrs = presentation.indexOf("      attrs:", start);
  assert.ok(
    variants !== -1 && attrs !== -1 && variants < attrs,
    `${name} must declare variants beside attrs`,
  );
  return presentation.slice(variants, attrs);
};

test("every example binds its surfaces and rows noun-first", () => {
  for (const stem of STEMS) {
    const html = read(stem);
    for (const call of [
      "s.Root(",
      "s.Label(",
      "s.ValueText(",
      "s.Content(",
      "s.ItemGroup(block,",
      "s.ItemGroupLabel(block,",
      "s.Item(row,",
      "s.ItemText(row,",
      "s.ItemIndicator(row,",
      "s.getBlocks()",
      "s.getRows(block)",
    ]) {
      assert.ok(html.includes(call), `${stem} must bind ${call} noun-first`);
    }
  }
});

test("every example keys the row's live state on declared style-bag variants", () => {
  const declared = variantsOf("item");
  const states: Record<string, string> = {
    highlighted: "bg-surface",
    selected: "bg-selected text-on-selected",
    disabled: "cursor-not-allowed opacity-50",
  };
  for (const [key, utilities] of Object.entries(states)) {
    assert.match(declared, new RegExp(`\\b${key}:`), `item must declare ${key}`);
    const bag = `${key}: "${utilities}"`;
    for (const stem of STEMS) {
      assert.ok(
        read(stem).includes(bag),
        `${stem} must pass ${bag} in its item bag`,
      );
    }
  }
  const labelVariants = variantsOf("label");
  const valueVariants = variantsOf("valueText");
  assert.match(labelVariants, /\bdisabled:/, "label must declare disabled");
  assert.match(valueVariants, /\bempty:/, "valueText must declare empty");
  for (const stem of STEMS) {
    const html = read(stem);
    assert.ok(
      html.includes('disabled: "opacity-50 cursor-not-allowed"'),
      `${stem} must carry the label's disabled utilities in its bag`,
    );
    assert.ok(
      html.includes('empty: "hidden"'),
      `${stem} must hide the empty readout through the valueText bag`,
    );
  }
});

test("every example keeps its surfaces in bags, never in a stylesheet", () => {
  for (const stem of STEMS) {
    const html = read(stem);
    for (const [part, base] of [
      ["Root", "w-64 max-w-full"],
      ["Content", "panel max-h-60"],
      ["Item", "relative flex cursor-default"],
    ] as const) {
      assert.ok(
        html.includes(`base: "${base}`),
        `${stem} must pass ${part}'s base utilities in its bag`,
      );
      assert.ok(
        !html.includes(`class="${base}`),
        `${stem} must not restate ${part}'s base on the element`,
      );
    }
    assert.ok(
      !html.includes("<style") &&
        !html.includes("@apply") &&
        !html.includes("data-part") &&
        !/get[A-Z][A-Za-z]*Props\(/.test(html),
      `${stem} must not fall back to stylesheets, data selectors, or getProps aliases`,
    );
  }
});

test("seeded examples pass real arrays, never encoded strings", () => {
  for (const stem of ["controlled", "icons", "multiple", "settings"]) {
    const html = read(stem);
    assert.ok(
      html.includes("value: ["),
      `${stem} must seed the value as an array: the script calls the factory directly, so a string is a parsing bug waiting to happen`,
    );
  }
});

test("the icons example shows one glyph per row", () => {
  const html = read("icons");
  assert.ok(
    html.includes("i-lucide-frame") && html.includes("i-lucide-code"),
    "icons must render per-row glyphs, or the name promises what the specimen does not show",
  );
});
