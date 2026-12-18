/**
 * The primitives catalog: metadata joined with live definitions.
 *
 * Names, tags, taxonomy, icons (as semantic names — rails call icon()),
 * scaffold tokens, and fixture notes come curated (see catalog-data);
 * variants and slots read live from the definitions beside them, so
 * documentation cannot drift from the calls it documents.
 */
import { describeRecipeCatalog, variantSelections } from "@spinjs/spinnaret/catalog";
import type { Primitive, SlotPrimitiveDef } from "@spinjs/spinnaret/runtime";
import { CATALOG_ENTRIES } from "./catalog-data.ts";
import { primitiveDefinitions } from "./definitions.ts";
import type { PrimitiveCategory } from "./taxonomy.ts";

/** One primitive, as documentation reads it. */
export interface CatalogPrimitive {
  readonly name: string;
  readonly tags: readonly string[];
  readonly variants: readonly string[];
  readonly slots?: readonly string[];
  readonly category?: PrimitiveCategory;
  /** Semantic icon name; rails resolve it through their brand. */
  readonly icon?: string;
  readonly component: readonly { path: string; type: string; value: string }[];
  readonly note?: string;
  readonly onLoad?: string;
}

const DEFS = new Map(primitiveDefinitions().map((entry) => [entry.name, entry]));
const RECIPE = new Map(
  describeRecipeCatalog({}).primitives.map((primitive) => [primitive.name, primitive]),
);

function slotsOf(def: Primitive | SlotPrimitiveDef): readonly string[] | undefined {
  if (!("slots" in def)) return undefined;
  return Object.keys(def.slots as Record<string, unknown>);
}

/** Every primitive with documentation metadata, in catalog order. */
export function primitivesCatalog(): readonly CatalogPrimitive[] {
  return CATALOG_ENTRIES.map((entry) => {
    const found = DEFS.get(entry.name);
    return {
      name: entry.name,
      tags: entry.tags,
      variants: found === undefined ? [] : variantSelections(found.def),
      ...(found === undefined || slotsOf(found.def) === undefined
        ? {}
        : { slots: slotsOf(found.def) as readonly string[] }),
      ...(entry.category === undefined ? {} : { category: entry.category }),
      ...(entry.icon === undefined ? {} : { icon: entry.icon }),
      component: RECIPE.get(entry.name)?.component ?? [],
      ...(entry.note === undefined ? {} : { note: entry.note }),
      ...(entry.onLoad === undefined ? {} : { onLoad: entry.onLoad }),
    };
  });
}

/** The element taxonomy for rails: name, group, and glyph, in reading order. */
export function primitiveElements(): readonly {
  name: string;
  category: PrimitiveCategory;
  icon: string;
}[] {
  return CATALOG_ENTRIES.filter((entry) =>
    entry.category !== undefined && entry.icon !== undefined
  ).map((entry) => ({
    name: entry.name,
    category: entry.category as PrimitiveCategory,
    icon: entry.icon as string,
  }));
}
