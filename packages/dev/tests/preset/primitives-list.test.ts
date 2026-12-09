import { test } from "bun:test";
import assert, { deepStrictEqual } from "node:assert/strict";
import { UNIFIED_COMPONENT_GROUPS } from "@spinjs/components";
import { primitiveElements } from "@spinjs/primitives/catalog";
import { PRIMITIVE_SOURCES } from "@spinjs/primitives/primitive-sources";
import { componentExamples } from "@spinjs/primitives/fixtures";
import { describeRecipeCatalog } from "@spinjs/spinnaret";
import { listedPrimitives as listedComponents } from "../../src/api/components-procedures.ts";

/**
 * The gallery list is a CONTRACT, not a projection of the catalog.
 *
 * The catalog also holds an entry that is not something anyone browses —
 * `hide` is a display primitive with nothing to show — and the examples
 * hold entries the catalog does not model at all. Deriving the list from
 * either one alone ships a gallery with dead ends and holes.
 */

const listed = listedComponents();

test("every browsable component ships examples", () => {
  for (const component of listed) {
    assert(
      component.examples !== undefined,
      `${component.name} is listed but has nothing to show`,
    );
    assert(
      component.examples.rows.length > 0,
      `${component.name} is listed but its example set is empty`,
    );
  }
});

test("every authored example set is reachable from the gallery", () => {
  deepStrictEqual(
    new Set(listed.map((component) => component.name)),
    new Set(Object.keys(componentExamples)),
  );
});

test("every shipped primitive definition has taxonomy, examples, and unified nav parity", () => {
  // `hide` is a shipped definition with nothing to show: a utility in
  // primitive form, deliberately absent from taxonomy and the gallery.
  const shipped = new Set(Object.keys(PRIMITIVE_SOURCES).filter((name) => name !== "hide"));
  const taxonomy = new Set(primitiveElements().map((element) => element.name));
  const examples = new Set(Object.keys(componentExamples));
  const browsable = new Set(listed.map((component) => component.name));
  const unifiedPrimitives = new Set(
    UNIFIED_COMPONENT_GROUPS.flatMap((group) => group.members).filter(
      (member) => !member.startsWith("component-"),
    ),
  );

  for (const name of shipped) {
    assert(taxonomy.has(name), `${name} is shipped but no taxonomy entry`);
    assert(examples.has(name), `${name} is shipped but no examples`);
    assert(browsable.has(name), `${name} is shipped but is not browsable`);
    assert(
      unifiedPrimitives.has(name),
      `${name} is shipped but is missing from the unified nav`,
    );
  }

  // `icon` is a taxonomy entry without a definition of its own: its look is
  // the utility layer, not a primitive recipe. `tooltip` likewise appears in
  // the registries as a machine-backed entry with no recipe of its own.
  // Every other name is shared one-for-one across the four registries.
  const withoutIcon = (names: ReadonlySet<string>) =>
    new Set([...names].filter((name) => name !== "icon" && name !== "tooltip"));

  deepStrictEqual(withoutIcon(taxonomy), shipped, "taxonomy must match the shipped definitions");
  deepStrictEqual(withoutIcon(examples), shipped, "examples must match the shipped definitions");
  deepStrictEqual(
    withoutIcon(unifiedPrimitives),
    shipped,
    "unified nav must match the shipped definitions",
  );
});

test("catalog data rides along where the catalog models the component", () => {
  const button = listed.find((component) => component.name === "button");
  const summary = describeRecipeCatalog({}).primitives.find((p) => p.name === "button");
  assert(button !== undefined);
  assert(summary !== undefined);
  // Class APIs claim no tags: they attach to whatever element wears them.
  deepStrictEqual(button.tags, []);
  deepStrictEqual(button.variants, [...summary.variants]);
  deepStrictEqual(button.reads, [...summary.reads]);
});

test("the field examples show the elements one field covers", () => {
  // input and textarea are one component's examples, not components of
  // their own: the field entry is where their examples live.
  const field = listed.find((component) => component.name === "field");
  assert(field !== undefined, "field must be browsable");
  const html = (field.examples?.rows ?? []).map((row) => row.html).join(" ");
  assert(html.includes("<input"), "field examples omit the input");
  assert(html.includes("<textarea"), "field examples omit the textarea");
});

test("a component's wiring agrees with the attributes its examples use", () => {
  // A script that names an attribute no row sets is wiring left over from a
  // fixture that changed: it reads as supported and does nothing. A script
  // with no data attribute anywhere in its rows is the same defect with no
  // attribute to point at.
  const attributesOf = (rows: readonly { html: string }[]) =>
    new Set(
      rows.flatMap((row) => [...row.html.matchAll(/data-[a-z-]+/g)]).map(
        (match) => match[0],
      ),
    );

  for (const component of listed) {
    const script = component.examples?.onLoad;
    if (script === undefined) continue;
    const rows = component.examples?.rows ?? [];
    const used = attributesOf(rows);
    for (const match of script.matchAll(/data-[a-z-]+/g)) {
      assert(
        used.has(match[0]),
        `${component.name} wires ${match[0]}, which none of its rows set`,
      );
    }
    assert(used.size > 0, `${component.name} ships a script for no attribute`);
  }
});
