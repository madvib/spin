import { test } from "bun:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (stem: string): string =>
  readFileSync(new URL(`./examples/${stem}.spin`, import.meta.url), "utf8");

const definition = readFileSync(new URL("./cascade.machine.ts", import.meta.url), "utf8");

/** The variant keys a part declares, read from the source that types its bag. */
const variantsOf = (part: string): string => {
  const start = definition.indexOf(`    ${part}: {`);
  assert.ok(start !== -1, `definition must declare the ${part} part/slot`);
  const variants = definition.indexOf("      variants:", start);
  const attrs = definition.indexOf("      attrs:", start);
  assert.ok(
    variants !== -1 && attrs !== -1 && variants < attrs,
    `${part} must declare variants beside attrs`,
  );
  return definition.slice(variants, attrs);
};

test("the basic example binds every surface noun-first", () => {
  const html = read("basic");
  for (const call of [
    "casc.Root(",
    "casc.Label(",
    "casc.Control(",
    "casc.Trigger(",
    "casc.ValueText(",
    "casc.Indicator(",
    "casc.ClearTrigger(",
    "casc.Positioner(",
    "casc.Content(",
    "casc.List(level,",
    "casc.Item(row,",
    "casc.ItemText(row,",
    "casc.ItemIndicator(row,",
    "casc.HiddenInput()",
  ]) {
    assert.ok(html.includes(call), `basic must bind ${call} noun-first`);
  }
  assert.ok(
    html.includes("casc.getValueTextRows()"),
    "basic must read the committed path for the trigger readout",
  );
  assert.ok(
    html.includes("casc.getLevels()") && html.includes("casc.getItems(level)"),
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
      assert.match(declared, new RegExp(`\\b${key}:`), `${part} must declare its ${key} variant`);
      assert.match(
        html,
        new RegExp(`\\b${key}:\\s*ui\\(\\{`),
        `basic must pass ${part}'s ${key} utilities in the style bag`,
      );
    }
  }
  for (const bag of [
    "disabled: ui({ opacity: 0.5 })",
    "open: ui({ borderColor: tokens.color.border_strong, backgroundColor: tokens.color.surface_raised })",
    "focused: ui({ boxShadow: outset(0, 0, 0, 2, tokens.color.border_strong) })",
    'disabled: ui({ opacity: 0.5, cursor: "not-allowed" })',
    "open: ui({ rotate: 180 })",
    'closed: ui({ pointerEvents: "none", visibility: "invisible", scale: 0.95, opacity: 0 })',
  ]) {
    assert.ok(html.includes(bag), `basic must keep the utilities ${bag}`);
  }
});

test("the basic example keeps its surfaces and decorative glyphs distinct", () => {
  const html = read("basic");
  for (const base of [
    'position: "relative", width: tokens.spacing[64], maxWidth: "full"',
    '${panel().root} ${ui({ display: "flex", width: "max-content"',
    "${panel().list} ${ui({ maxHeight: tokens.spacing[56]",
    "${button({ tone: \"ghost\", size: \"sm\" })} ${ui({ minWidth: tokens.height.control, minHeight: tokens.spacing[6]",
  ]) {
    assert.ok(html.includes(base), `basic must pass ${base} in a bag`);
  }
  assert.ok(
    html.includes('${icon("chevron-right", { size: "sm" })} ${ui({ textStyle: "caption" })}'),
    "the branch glyph stays a decorative inner span",
  );
});
