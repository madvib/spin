import { test } from "bun:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { PRIMITIVES, primitiveDefinitions } from "./definitions.ts";
import { CATALOG_ENTRIES } from "./catalog-data.ts";
import { componentExamples } from "./fixtures/index.ts";

const FIXTURE_EXTRAS = new Set(["icon"]);
const CATALOG_EXTRAS = new Set(["a11y", "icon"]);

test("every primitive file is registered exactly once", () => {
  const files = readdirSync(new URL("./primitives/", import.meta.url))
    .filter((f) => f.endsWith(".primitive.ts"))
    .map((f) => f.slice(0, -".primitive.ts".length))
    .sort();
  assert.deepEqual(
    PRIMITIVES.map((r) => r.name).sort(),
    files,
    "PRIMITIVES table covers exactly the .primitive.ts files",
  );
});

test("the barrel exports every registered exportName and nothing else primitive-shaped", () => {
  const barrel = readFileSync(new URL("./primitives/index.ts", import.meta.url), "utf8");
  const exported = [...barrel.matchAll(/export \{ (\w+) \} from "\.\/([\w-]+)\.primitive\.ts"/g)].map(
    (m) => m[1],
  );
  assert.deepEqual([...exported].sort(), PRIMITIVES.map((r) => r.exportName).sort());
});

test("definitions derive from the registry", () => {
  assert.deepEqual(
    primitiveDefinitions().map((d) => d.name),
    PRIMITIVES.map((r) => r.name),
  );
});

test("every primitive has a fixture, extras are only the documented pseudo entries", () => {
  const names = new Set(PRIMITIVES.map((r) => r.name));
  for (const name of names) {
    assert.ok(componentExamples[name] !== undefined, `${name} has a fixture`);
  }
  for (const key of Object.keys(componentExamples)) {
    assert.ok(names.has(key) || FIXTURE_EXTRAS.has(key), `fixture ${key} is registered or allowlisted`);
  }
});

test("every primitive has a catalog entry, extras are only the documented pseudo entries", () => {
  const names = new Set(PRIMITIVES.map((r) => r.name));
  const catalog = new Set(CATALOG_ENTRIES.map((e) => e.name));
  for (const name of names) {
    assert.ok(catalog.has(name), `${name} has a catalog entry`);
  }
  for (const name of catalog) {
    assert.ok(names.has(name) || CATALOG_EXTRAS.has(name), `catalog ${name} is registered or allowlisted`);
  }
});
