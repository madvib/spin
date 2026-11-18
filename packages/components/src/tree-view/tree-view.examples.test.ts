import { test } from "bun:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const read = (stem: string): string =>
  readFileSync(new URL(`./examples/${stem}.spin`, import.meta.url), "utf8");

const STEMS = readdirSync(new URL("./examples/", import.meta.url))
  .filter((file) => file.endsWith(".spin"))
  .map((file) => file.slice(0, -".spin".length))
  .sort();


test("every example renders its tree through noun-first parts and slots", () => {
  for (const stem of STEMS) {
    const html = read(stem);
    assert.ok(
      html.includes("const s = treeView({"),
      `${stem} must configure the component as s`,
    );
    assert.ok(
      html.includes("s.Root({") && html.includes("s.Label({") &&
        html.includes("s.Tree({"),
      `${stem} must style its parts with noun-first bags`,
    );
    assert.ok(
      html.includes("s.getVisibleRows()") && html.includes("s.Item(row,") &&
        html.includes("s.BranchControl(row,") &&
        html.includes("s.BranchText(row,"),
      `${stem} must render one styled row per visible node`,
    );
    assert.ok(
      html.includes("s.Rail(row,") &&
        html.includes("s.BranchIndicator(row,") &&
        html.includes("s.ItemIcon(row,"),
      `${stem} must use noun-first slot bags for the row decorations`,
    );
    assert.ok(
      !/\bget[A-Z]\w*Props\s*\(/.test(html),
      `${stem} must not call the legacy get*Props aliases`,
    );
  }
});

test("selection and branch visuals live in variant bags, not a style block", () => {
  for (const stem of STEMS) {
    const html = read(stem);
    assert.ok(!html.includes("<style"), `${stem} must author no <style> block`);
    assert.ok(
      !html.includes("@apply") && !html.includes("[data-part=") &&
        !html.includes("[data-state="),
      `${stem} must not encode visual state in CSS selectors`,
    );
    assert.ok(
      html.includes('selected: "bg-surface-sunken"') &&
        html.includes('notSelected: "bg-transparent"'),
      `${stem} must move the item selection rules into s.Item variants`,
    );
    assert.ok(
      html.includes('branch: "inline-flex"') &&
        html.includes('leaf: "hidden"') &&
        html.includes('expanded: "rotate-90"'),
      `${stem} must move the branchIndicator rules into slot variants`,
    );
    for (const line of html.split("\n")) {
      if (/\{\s*s\.[A-Z]\w*\(/.test(line)) {
        assert.ok(
          !/\bclass=/.test(line),
          `${stem}: a part's utilities belong in its style bag, not class=`,
        );
      }
    }
  }
});

test("the loading example renders the spinner through the loading slot", () => {
  const html = read("loading");
  assert.ok(
    html.includes("s.Loading(row,"),
    "loading must render the lazy-load slot",
  );
  assert.ok(
    html.includes('class="i-lucide-loader-circle animate-spin"'),
    "the spinner stays on a decorative inner span",
  );
});
