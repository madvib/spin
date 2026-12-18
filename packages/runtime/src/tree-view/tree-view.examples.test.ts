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
    assert.ok(html.includes("const tree = treeView({"), `${stem} must configure the component as tree`);
    assert.ok(
      html.includes("tree.Root({") && html.includes("tree.Label({") && html.includes("tree.Tree({"),
      `${stem} must style its parts with noun-first bags`,
    );
    assert.ok(
      html.includes("tree.getVisibleRows()") &&
        html.includes("tree.Item(row,") &&
        html.includes("tree.BranchControl(row,") &&
        html.includes("tree.BranchText(row,"),
      `${stem} must render one styled row per visible node`,
    );
    assert.ok(
      html.includes("tree.Rail(row,") &&
        html.includes("tree.BranchIndicator(row,") &&
        html.includes("tree.ItemIcon(row,"),
      `${stem} must use noun-first slot bags for the row decorations`,
    );
  }
});

test("selection and branch visuals live in variant bags", () => {
  for (const stem of STEMS) {
    const html = read(stem);
    assert.ok(
      html.includes("selected: ui({ backgroundColor: tokens.color.surface_sunken })") &&
        html.includes('notSelected: ui({ backgroundColor: "transparent" })'),
      `${stem} must move the item selection rules into tree.Item variants`,
    );
    assert.ok(
      html.includes('branch: ui({ display: "inline-flex" })') &&
        html.includes('leaf: ui({ display: "none" })') &&
        html.includes("expanded: ui({ rotate: 90 })"),
      `${stem} must move the branchIndicator rules into slot variants`,
    );
  }
});

test("the loading example renders the spinner through the loading slot", () => {
  const html = read("loading");
  assert.ok(html.includes("tree.Loading(row,"), "loading must render the lazy-load slot");
  assert.ok(
    html.includes('icon("loader-circle"') && html.includes('animate("spin"'),
    "the spinner stays on a decorative inner span",
  );
});
