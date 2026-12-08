import { test } from "bun:test";
import assert, { deepStrictEqual } from "node:assert/strict";
import { describeRecipeCatalog } from "../src/catalog.ts";
import {
  RECIPE_SECTIONS,
  claimedFamilies,
  propsFor,
  sectionForFamily,
} from "../src/organization.ts";
import { minimalLanguage } from "@spinjs/theme";

const catalog = describeRecipeCatalog({ minimal: minimalLanguage as never });

test("every family is claimed by exactly one section", () => {
  const claimed = RECIPE_SECTIONS.flatMap((s) => [...s.families]).sort();
  deepStrictEqual(claimed, catalog.families.map((f) => f.id).sort());
  deepStrictEqual(new Set(claimed).size, claimed.length);
  deepStrictEqual(claimedFamilies(), new Set(claimed));
});

test("sections draw every family prop exactly once", () => {
  const drawn = RECIPE_SECTIONS.flatMap((s) => propsFor(s, catalog.families)).sort();
  deepStrictEqual(drawn, catalog.families.flatMap((f) => [...f.props]).sort());
});

test("every section explains itself and names a known family", () => {
  const ids = new Set(catalog.families.map((f) => f.id));
  for (const section of RECIPE_SECTIONS) {
    assert.ok(section.title.length > 0, `${section.id} title`);
    assert.ok(section.blurb.length > 0, `${section.id} blurb`);
    for (const family of section.families) {
      assert.ok(ids.has(family), `${section.id} claims ${family}`);
      deepStrictEqual(sectionForFamily(family)?.id, section.id);
    }
  }
  deepStrictEqual(sectionForFamily("nope"), undefined);
});

test("colors answers the palette as one section", () => {
  const colors = RECIPE_SECTIONS.find((s) => s.id === "colors");
  assert.ok(colors !== undefined);
  deepStrictEqual([...colors.families].sort(), ["backgrounds", "color"]);
  const props = propsFor(colors, catalog.families);
  assert.ok(props.includes("backgroundColor"), "backgroundColor in colors");
  assert.ok(props.includes("color"), "color in colors");
});
