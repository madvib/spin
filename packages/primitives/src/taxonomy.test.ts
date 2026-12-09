import { test } from "bun:test";
import assert, { deepStrictEqual } from "node:assert/strict";
import { PRIMITIVE_CATEGORIES, type PrimitiveCategory } from "./taxonomy.ts";
import { primitivesCatalog } from "./catalog.ts";

test("every catalog category is a seeded purpose", () => {
  const seeds = new Set(Object.keys(PRIMITIVE_CATEGORIES));
  const used = new Set<PrimitiveCategory>();
  for (const entry of primitivesCatalog()) {
    if (entry.category === undefined) continue;
    assert.ok(seeds.has(entry.category), `unseeded category "${entry.category}"`);
    used.add(entry.category);
  }
  deepStrictEqual([...used].sort(), [...seeds].sort());
});
