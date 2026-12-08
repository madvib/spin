import { test } from "bun:test";
import assert, { deepStrictEqual } from "node:assert/strict";
import { readdirSync } from "node:fs";
import { describeRecipeCatalog } from "../src/catalog.ts";
import { CSS_PROPS } from "../src/schema.ts";
import { GROUP_STATE_PREFIX, STATE_PSEUDO } from "../src/compiler.ts";
import { KEYFRAME_NAMES } from "../src/keyframes.ts";
import { loadTheme } from "../src/theme.ts";
import { minimalLanguage } from "@spinjs/theme";
import { primitiveDefinitions } from "@spinjs/primitives/definitions";

const catalog = describeRecipeCatalog({ minimal: minimalLanguage as never });

test("families cover every supported prop exactly once", () => {
  const covered = catalog.families.flatMap((f) => f.props).sort();
  deepStrictEqual(covered, [...CSS_PROPS].sort());
});

test("primitives list every shipped definition", () => {
  const files = readdirSync(new URL("../../primitives/src/primitives", import.meta.url))
    .filter((f) => f.endsWith(".primitive.ts"))
    .map((f) => f.slice(0, -".primitive.ts".length))
    .sort();
  deepStrictEqual(catalog.primitives.map((p) => p.name).sort(), files);
  deepStrictEqual(catalog.primitives.length, 26);
  for (const p of catalog.primitives) {
    assert.ok(Array.isArray(p.variants), `${p.name} variants array`);
  }
});

test("the primitives barrel exports every shipped binding", async () => {
  const stems = readdirSync(new URL("../../primitives/src/primitives", import.meta.url))
    .filter((f) => f.endsWith(".primitive.ts"))
    .map((f) => f.slice(0, -".primitive.ts".length));
  const expected = stems.map((s) => (s === "switch" ? "switchInput" : s)).sort();
  const barrel = (await import("@spinjs/primitives")) as Record<string, unknown>;
  deepStrictEqual(Object.keys(barrel).sort(), expected);
});

test("states mirror the engine tables", () => {
  deepStrictEqual(catalog.states, [
    ...Object.keys(STATE_PSEUDO),
    ...Object.keys(GROUP_STATE_PREFIX),
  ]);
});

test("breakpoints come from the theme documents", () => {
  deepStrictEqual(catalog.breakpoints, loadTheme(minimalLanguage as never).breakpoints());
  deepStrictEqual(describeRecipeCatalog({}).breakpoints, {});
});

test("keyframes list the shipped set", () => {
  deepStrictEqual(catalog.keyframes, [...KEYFRAME_NAMES]);
});

test("patterns name the four layout calls", () => {
  deepStrictEqual(
    catalog.patterns.map((p) => p.name).sort(),
    ["Box", "Grid", "Row", "Stack"],
  );
  for (const p of catalog.patterns) assert.ok(p.props.length > 0, `${p.name} props`);
});

test("primitives carry sorted reads and namespaced component tokens", () => {
  for (const p of catalog.primitives) {
    deepStrictEqual(p.reads, [...p.reads].sort(), `${p.name} reads sorted`);
    deepStrictEqual(new Set(p.reads).size, p.reads.length, `${p.name} reads unique`);
    for (const read of p.reads) {
      assert.ok(read.startsWith("--"), `${p.name} read ${read} is a var name`);
    }
    deepStrictEqual(
      p.component.map((c) => c.path),
      [...p.component.map((c) => c.path)].sort(),
      `${p.name} component sorted`,
    );
    for (const entry of p.component) {
      assert.ok(
        entry.path.startsWith(`${p.name}.`),
        `${p.name} component ${entry.path} namespaced`,
      );
      assert.ok(entry.type.length > 0, `${entry.path} type`);
      assert.ok(entry.value.length > 0, `${entry.path} value`);
    }
  }
});

test("component tokens resolve from the default theme", () => {
  const alert = catalog.primitives.find((p) => p.name === "alert");
  assert.ok(alert !== undefined);
  deepStrictEqual(alert.component, [
    { path: "alert.padding", type: "dimension", value: "0.5rem" },
    { path: "alert.padding-inline", type: "dimension", value: "1rem" },
  ]);
});

test("every definition token resolves in the default theme", () => {
  const theme = loadTheme(minimalLanguage as never);
  const refs = new Set<string>();
  const walk = (value: unknown): void => {
    if (Array.isArray(value)) {
      for (const item of value) walk(item);
      return;
    }
    if (typeof value !== "object" || value === null) return;
    const record = value as Record<string, unknown>;
    if (typeof record.token === "string") {
      refs.add(record.token);
      return;
    }
    for (const item of Object.values(record)) walk(item);
  };
  for (const { def } of primitiveDefinitions()) walk(def);
  assert.ok(refs.size > 0, "definitions spend tokens");
  for (const ref of refs) {
    assert.ok(theme.exists(ref), `${ref} resolves in minimal`);
  }
});

test("variants are selectable axis-value entries", () => {
  for (const p of catalog.primitives) {
    deepStrictEqual(p.variants, [...p.variants].sort(), `${p.name} variants sorted`);
    for (const entry of p.variants) {
      assert.ok(/^[^:]+: [^:]+$/.test(entry), `${p.name} variant ${entry} is axis-value`);
    }
  }
  const button = catalog.primitives.find((p) => p.name === "button");
  assert.ok(button !== undefined);
  assert.ok(button.variants.includes("tone: bare"), "tone: bare selectable");
  assert.ok(button.variants.includes("size: lg"), "size: lg selectable");
});
