import type { CatalogEntry } from "@spinjs/kit";

export { CATALOG } from "@spinjs/kit/shipped-catalog";

export function componentRequirement(entry: CatalogEntry): string {
  return entry.controller === true
    ? "Web component with DOM behavior. No host bindings required."
    : "Statechart-driven web component. No host bindings required.";
}
