import { test } from "bun:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const read = (stem: string): string =>
  readFileSync(new URL(`./examples/${stem}.spin`, import.meta.url), "utf8");

const STEMS = readdirSync(new URL("./examples/", import.meta.url))
  .filter((file) => file.endsWith(".spin"))
  .map((file) => file.slice(0, -".spin".length))
  .sort();

const COMMON_CALLS = [
  "s.ContextTrigger({",
  "s.Positioner(",
  "s.Content({",
  "s.getBlocks()",
  "s.ItemGroup(block,",
  "s.ItemGroupLabel(block,",
  "s.getRows(block)",
  "s.Item(row,",
  "s.ItemText(row,",
  "s.ItemShortcut(row,",
  "s.ItemIndicator(row,",
  "s.ItemSubmenuIndicator(row,",
  "s.Separator(block)",
];

const STYLE_BAGS = [
  "panel().root",
  "base: ui({ paddingBlock: tokens.spacing[1] })",
  "open: ui({ rotate: 180 })",
  "open: ui({ rotate: 90 })",
  "show={row.checked === true}",
  "highlighted: ui({ backgroundColor: tokens.color.surface })",
  "disabled: ui({ opacity: 0.5 })",
];

test("every example uses noun-first part and slot calls", () => {
  for (const stem of STEMS) {
    const html = read(stem);
    for (const call of COMMON_CALLS) {
      assert.ok(html.includes(call), `${stem} example must call ${call}`);
    }
  }
});

test("every example keeps its styles in part and slot bags", () => {
  const withIndicator = STEMS.filter((stem) => read(stem).includes("s.TriggerIndicator("));
  assert.ok(withIndicator.length > 0, "an example renders a trigger indicator");
  for (const stem of STEMS) {
    const html = read(stem);
    const bags = withIndicator.includes(stem)
      ? STYLE_BAGS
      : STYLE_BAGS.filter((bag) => bag !== "open: ui({ rotate: 180 })");
    for (const bag of bags) {
      assert.ok(html.includes(bag), `${stem} example must pass ${bag} in a style bag`);
    }
  }
});

test("the user example colors the logout row through a ClassInput array", () => {
  const html = read("user");
  assert.ok(
    html.includes('row.value === "logout" ? ui({ color: tokens.color.semantic.error }) : ""'),
    "logout must be colored by a per-row base entry",
  );
});

test("the presentation declares the variants the examples pass", () => {
  const presentation = readFileSync(new URL("./menu.presentation.ts", import.meta.url), "utf8");
  for (const declaration of [
    'open: scope.state === "open"',
    "disabled: scope.slot.disabled === true",
    "highlighted: scope.context.highlightedValue === scope.slot.value",
    "checked: scope.slot.checked === true",
    "open: scope.context.openSubmenu === scope.slot.value",
  ]) {
    assert.ok(
      presentation.includes(declaration),
      `menu.presentation.ts must declare ${declaration}`,
    );
  }
});

test("nested example carries a row with children", () => {
  assert.ok(
    read("nested").includes("children:"),
    "nested example must carry a row with children or the level never opens",
  );
});
