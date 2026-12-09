/**
 * One-shot: extract primitive catalog metadata before the preset deletes.
 *
 * Joins the manifest (tags, component tokens), the taxonomy (category,
 * icon remapped to semantic names), and the fixture notes into the
 * curated data the catalog module serves. Run once, commit the output,
 * delete this with the preset.
 */
import { writeFileSync } from "node:fs";
import { primitiveContracts } from "@spinjs/preset";
import { primitiveElements } from "@spinjs/preset";
import { componentExamples } from "@spinjs/preset";

const RENAMES: Record<string, string> = {
  "i-lucide-x": "close",
  "i-lucide-pencil": "edit",
  "i-lucide-circle-x": "x-circle",
  "i-lucide-circle-check": "check-circle",
  "i-lucide-alert-triangle": "warning",
  "i-lucide-alert-circle": "error",
  "i-lucide-external-link": "external",
  "i-lucide-menu-2": "menu",
  "i-lucide-info-circle": "info",
  "i-lucide-code-2": "code",
  "i-lucide-trash-2": "trash",
  "i-tabler-home": "home",
  "i-tabler-star": "star",
};

const semOf = (glyph: string): string =>
  RENAMES[glyph] ?? glyph.replace(/^i-(?:lucide|tabler|carbon|ph|material-symbols)-/, "");

const icons = new Map(primitiveElements.map((element) => [element.name, element]));
const rows = Object.entries(primitiveContracts).map(([name, contract]) => {
  const element = icons.get(name);
  const examples = componentExamples[name];
  return {
    name,
    tags: contract.tags,
    category: element?.category ?? contract.category,
    icon: element !== undefined ? semOf(element.icon) : contract.icon !== undefined ? semOf(contract.icon) : undefined,
    component: contract.component,
    note: examples?.note,
    onLoad: examples?.onLoad,
  };
});
const out = `/**
 * Primitive catalog metadata, curated at the preset's deletion.
 *
 * TOMBSTONE DATA — edit by hand when primitives change. Tags, taxonomy,
 * icons (as semantic names — rails call icon()), scaffold tokens, and
 * fixture notes: the descriptive half of the catalog. Variants, slots,
 * and reads derive live from the definitions beside this file.
 */
export interface CatalogEntry {
  readonly name: string;
  readonly tags: readonly string[];
  readonly category?: string;
  readonly icon?: string;
  readonly component: readonly { path: string; type: string; value: string }[];
  readonly note?: string;
  readonly onLoad?: string;
}

export const CATALOG_ENTRIES: readonly CatalogEntry[] = ${JSON.stringify(rows, null, 2)};
`;
writeFileSync(
  new URL("../packages/primitives/src/catalog-data.ts", import.meta.url),
  out,
);
console.log(`${rows.length} entries extracted.`);
