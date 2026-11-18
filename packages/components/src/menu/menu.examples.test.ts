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
  'base: "py-1"',
  'open: "rotate-180"',
  'open: "rotate-90"',
  'checked: "scale-100 opacity-100"',
  'disabled: "opacity-50"',
];

test("every example uses noun-first part and slot calls", () => {
  for (const stem of STEMS) {
    const html = read(stem);
    for (const call of COMMON_CALLS) {
      assert.ok(html.includes(call), `${stem} example must call ${call}`);
    }
    assert.ok(
      !/get[A-Z]\w*Props\(/.test(html),
      `${stem} example must not use legacy get*Props aliases`,
    );
  }
});

test("every example keeps its styles in part and slot bags", () => {
  for (const stem of STEMS) {
    const html = read(stem);
    assert.ok(!html.includes("<style>"), `${stem} example must have no <style>`);
    assert.ok(!html.includes("@apply"), `${stem} example must not use @apply`);
    assert.ok(
      !html.includes("[data-part"),
      `${stem} example must not style through data-part selectors`,
    );
    for (const bag of STYLE_BAGS) {
      if (bag === 'open: "rotate-180"' && !html.includes("s.TriggerIndicator(")) continue;
      assert.ok(
        html.includes(bag),
        `${stem} example must pass ${bag} in a style bag`,
      );
    }
    // Part elements carry their classes only through the spread's style bag;
    // class= remains allowed on decorative inner spans.
    for (const tag of html.match(/<[a-z][a-zA-Z0-9-]*[^>]*>/g) ?? []) {
      if (tag.includes("{...s.")) {
        assert.ok(
          !/(^|\s)class=/.test(tag),
          `${stem} part element must not use class=: ${tag}`,
        );
      }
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
      html.includes("start-full"),
      `${stem} example must place the level beside its row, where the content scan reads it`,
    );
  }
});

test("no example mounts a nested menu element", () => {
  for (const stem of STEMS) {
    assert.ok(
      !read(stem).includes("<spin-menu"),
      `${stem} example must not nest a menu element: no such element is defined`,
    );
  }
});

test("the user example colors the logout row through a ClassInput array", () => {
  const html = read("user");
  assert.ok(
    html.includes('{ "text-semantic-error": row.value === "logout" }'),
    "logout must be colored by a per-row base entry",
  );
  assert.ok(
    !html.includes('[data-value="logout"]'),
    "logout must not be colored by a data-value selector",
  );
});

test("the presentation declares the variants the examples pass", () => {
  const presentation = readFileSync(
    new URL("./menu.presentation.ts", import.meta.url),
    "utf8",
  );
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
