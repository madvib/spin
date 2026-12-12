import { test } from "bun:test";
import assert, { deepStrictEqual } from "node:assert/strict";
import { primitivesCatalog, primitiveElements } from "./catalog.ts";

test("the catalog joins curated metadata with live definitions", () => {
  const catalog = primitivesCatalog();
  assert.ok(catalog.length > 0, "primitives listed");
  const button = catalog.find((entry) => entry.name === "button");
  assert.ok(button !== undefined, "button catalogued");
  assert.ok(button.tags.includes("button"), "tags name claimed elements");
  assert.ok(button.variants.includes("tone: primary"), "variants read live from the definition");
  assert.ok(!button.variants.some((variant) => variant.includes("bogus")), "no invented variants");
  const stat = catalog.find((entry) => entry.name === "stat");
  deepStrictEqualSlots(stat?.slots);
  const elements = primitiveElements();
  assert.ok(elements.length > 0, "taxonomy listed");
  assert.ok(elements.every((element) => element.icon.length > 0), "every element has a glyph");
});

function deepStrictEqualSlots(slots: readonly string[] | undefined): void {
  deepStrictEqual(slots, ["root", "row", "title", "value", "delta", "desc"]);
}
