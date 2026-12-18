import { test } from "bun:test";
import assert, { deepStrictEqual } from "node:assert/strict";
import { describeRecipeCatalog } from "../src/catalog.ts";
import {
  RECIPE_CALL_CONTROLS,
  RECIPE_SECTIONS,
  claimedFamilies,
  propsFor,
  sectionForFamily,
} from "../src/organization.ts";
import { CSS_PROPS } from "../src/schema.ts";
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
  deepStrictEqual([...colors.families].sort(), ["color"]);
  const props = propsFor(colors, catalog.families);
  assert.ok(props.includes("backgroundColor"), "backgroundColor in colors");
  assert.ok(props.includes("color"), "color in colors");
});

test("sections cover every CSS property and expose ui call controls", () => {
  const drawn = RECIPE_SECTIONS.flatMap((s) => propsFor(s, catalog.families));
  deepStrictEqual([...drawn].sort(), [...CSS_PROPS].sort());
  deepStrictEqual([...RECIPE_CALL_CONTROLS].sort(), ["states", "textStyle"]);
  const typography = RECIPE_SECTIONS.find((s) => s.id === "typography");
  deepStrictEqual(typography?.controls, ["textStyle"]);
});

test("section titles and blurbs match their actual contents", () => {
  const colors = sectionForFamily("color");
  deepStrictEqual(colors?.id, "colors");
  const backgrounds = sectionForFamily("backgrounds");
  deepStrictEqual(backgrounds?.id, "effects");
  const content = sectionForFamily("content");
  deepStrictEqual(content?.id, "typography");
  assert.match(content?.blurb ?? "", /::before.*::after.*::marker.*::selection/);
  const tables = sectionForFamily("tables");
  deepStrictEqual(tables?.id, "layout");
  assert.match(tables?.blurb ?? "", /table layout/);
});
