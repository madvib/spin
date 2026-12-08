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
  'base: "panel"',
  "base: ui({ paddingBlock: tokens.spacing[1] })",
  "open: ui({ rotate: 180 })",
  "open: ui({ rotate: 90 })",
  "checked: ui({ scale: 1, opacity: 1 })",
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

test("every example renders its submenu level inline", () => {
  for (const stem of STEMS) {
    const html = read(stem);
    assert.ok(
      html.includes("s.SubmenuContent(row,"),
      `${stem} example must render the inline submenu level`,
    );
    assert.ok(
      html.includes("show={s.openSubmenu === row.value}"),
      `${stem} example must gate the level on its own row`,
    );
    assert.ok(
      html.includes("s.SubmenuItem(child,"),
      `${stem} example must bind the level's rows to submenu items`,
    );
    assert.ok(
      html.includes("insetInlineStart: pct(100)"),
      `${stem} example must place the level beside its row, where the content scan reads it`,
    );
  }
});

test("the user example colors the logout row through a ClassInput array", () => {
  const html = read("user");
  assert.ok(
    html.includes('{ "text-semantic-error": row.value === "logout" }'),
    "logout must be colored by a per-row base entry",
  );
});

test("the presentation declares the variants the examples pass", () => {
  const presentation = readFileSync(new URL("./menu.presentation.ts", import.meta.url), "utf8");
  for (const declaration of [
    'open: scope.state === "open"',
    "disabled: scope.slot.disabled === true",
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
