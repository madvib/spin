import { test } from "bun:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (stem: string): string =>
  readFileSync(new URL(`./examples/${stem}.spin`, import.meta.url), "utf8");

const presentation = readFileSync(
  new URL("./cascade.presentation.ts", import.meta.url),
  "utf8",
);

/** The variant keys a part declares, read from the source that types its bag. */
const variantsOf = (part: string): string => {
  const start = presentation.indexOf(`    ${part}: {`);
  assert.ok(start !== -1, `presentation must declare the ${part} part/slot`);
  const variants = presentation.indexOf("      variants:", start);
  const attrs = presentation.indexOf("      attrs:", start);
  assert.ok(
    variants !== -1 && attrs !== -1 && variants < attrs,
    `${part} must declare variants beside attrs`,
  );
  return presentation.slice(variants, attrs);
};

test("the basic example binds every surface noun-first", () => {
  const html = read("basic");
  for (const call of [
    "s.Root(",
    "s.Label(",
    "s.Control(",
    "s.Trigger(",
    "s.ValueText(",
    "s.Indicator(",
    "s.ClearTrigger(",
    "s.Positioner(",
    "s.Content(",
    "s.List(level,",
    "s.Item(row,",
    "s.ItemText(row,",
    "s.ItemIndicator(row,",
    "s.HiddenInput()",
  ]) {
    assert.ok(html.includes(call), `basic must bind ${call} noun-first`);
  }
  assert.ok(
    html.includes("s.getValueTextRows()"),
    "basic must read the committed path for the trigger readout",
  );
  assert.ok(
    html.includes("s.getLevels()") && html.includes("s.getItems(level)"),
    "basic must render one list per drilled level and one row per node",
  );
});

test("the basic example styles each visual state through a declared variant", () => {
  const html = read("basic");
  const expected: Record<string, readonly string[]> = {
    label: ["disabled"],
    trigger: ["open", "focused", "disabled"],
    indicator: ["open"],
    positioner: ["closed"],
  };
  for (const [part, keys] of Object.entries(expected)) {
    const declared = variantsOf(part);
    for (const key of keys) {
      assert.match(
        declared,
        new RegExp(`\\b${key}:`),
        `${part} must declare its ${key} variant`,
      );
      assert.match(
        html,
        new RegExp(`\\b${key}:\\s*"[^"]+"`),
        `basic must pass ${part}'s ${key} utilities in the style bag`,
      );
    }
  }
  for (const bag of [
    'disabled: "opacity-50"',
    'open: "border-strong bg-surface-raised"',
    'focused: "ring-2 ring-border-strong"',
    'disabled: "opacity-50 cursor-not-allowed"',
    'open: "rotate-180"',
    'closed: "pointer-events-none invisible scale-95 opacity-0"',
  ]) {
    assert.ok(html.includes(bag), `basic must keep the utilities ${bag}`);
  }
});

test("the basic example keeps its surfaces and decorative glyphs distinct", () => {
  const html = read("basic");
  for (const base of [
    "relative w-64 max-w-full",
    "panel flex w-max",
    "panel-list max-h-56",
    "ghost icon s-sm",
  ]) {
    assert.ok(html.includes(`base: "${base}`), `basic must pass ${base} in a bag`);
    assert.ok(!html.includes(`class="${base}`), `${base} must not sit on a part element`);
  }
  assert.ok(
    html.includes('class="i-lucide-chevron-right type-caption"'),
    "the branch glyph stays a decorative inner span",
  );
  assert.ok(
    !html.includes("<style") &&
      !html.includes("@apply") &&
      !html.includes("data-part") &&
      !/get[A-Z][A-Za-z]*Props\(/.test(html),
    "basic must not fall back to stylesheets, data selectors, or getProps aliases",
  );
});
