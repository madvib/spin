/**
 * The shipped primitive registry, derived from the `.primitive.ts` files
 * in this directory by `bun run codegen`. Do not edit; the directory is
 * the source of truth and definitions.ts consumes this table.
 */
export const PRIMITIVE_REGISTRY: readonly {
  readonly name: string;
  readonly exportName: string;
}[] = [
  { name: "alert", exportName: "alert" },
  { name: "badge", exportName: "badge" },
  { name: "breadcrumbs", exportName: "breadcrumbs" },
  { name: "button", exportName: "button" },
  { name: "card", exportName: "card" },
  { name: "checkbox", exportName: "checkbox" },
  { name: "details", exportName: "details" },
  { name: "dialog", exportName: "dialog" },
  { name: "field-group", exportName: "fieldGroup" },
  { name: "field", exportName: "field" },
  { name: "fieldset", exportName: "fieldset" },
  { name: "hide", exportName: "hide" },
  { name: "hr", exportName: "hr" },
  { name: "join", exportName: "join" },
  { name: "kbd", exportName: "kbd" },
  { name: "label", exportName: "label" },
  { name: "loader", exportName: "loader" },
  { name: "meter", exportName: "meter" },
  { name: "panel", exportName: "panel" },
  { name: "progress", exportName: "progress" },
  { name: "prose", exportName: "prose" },
  { name: "radio", exportName: "radio" },
  { name: "range", exportName: "range" },
  { name: "scroll-area", exportName: "scrollArea" },
  { name: "skeleton", exportName: "skeleton" },
  { name: "stat", exportName: "stat" },
  { name: "swatch", exportName: "swatch" },
  { name: "switch", exportName: "switchInput" },
  { name: "table", exportName: "table" },
];
