// The shipped primitive definitions, imported once: the set compileProject
// seeds every build with (projects override by name) and the catalog
// summarizes. Node-side: definition modules run at import.
import {
  alert,
  badge,
  breadcrumbs,
  button,
  card,
  checkbox,
  details,
  dialog,
  field,
  fieldset,
  hide,
  hr,
  join,
  kbd,
  label,
  meter,
  panel,
  progress,
  prose,
  radio,
  range,
  skeleton,
  stat,
  swatch,
  switchInput,
  table,
  tooltip,
} from "./primitives/index.ts";
import type { Primitive, SlotPrimitiveDef } from "@spinjs/spinnaret";

export interface PrimitiveDefinition {
  readonly name: string;
  readonly kind: "primitive" | "slot";
  readonly def: Primitive | SlotPrimitiveDef;
}

let cached: readonly PrimitiveDefinition[] | undefined;

/** The shipped definitions, read lazily: `.definition` access happens here, after every module loaded. */
export function primitiveDefinitions(): readonly PrimitiveDefinition[] {
  if (cached !== undefined) return cached;
  const DEFS: [string, Primitive | SlotPrimitiveDef][] = [
  ["alert", alert.definition],
  ["badge", badge.definition],
  ["breadcrumbs", breadcrumbs.definition],
  ["button", button.definition],
  ["card", card.definition],
  ["checkbox", checkbox.definition],
  ["details", details.definition],
  ["dialog", dialog.definition],
  ["field", field.definition],
  ["fieldset", fieldset.definition],
  ["hide", hide.definition],
  ["hr", hr.definition],
  ["join", join.definition],
  ["kbd", kbd.definition],
  ["label", label.definition],
  ["meter", meter.definition],
  ["panel", panel.definition],
  ["progress", progress.definition],
  ["prose", prose.definition],
  ["radio", radio.definition],
  ["range", range.definition],
  ["skeleton", skeleton.definition],
  ["stat", stat.definition],
  ["swatch", swatch.definition],
  ["switch", switchInput.definition],
  ["table", table.definition],
  ["tooltip", tooltip.definition],
];

  cached = DEFS.map(([name, def]) => ({
    name,
    kind: "slots" in def ? "slot" : "primitive",
    def,
  }));
  return cached;
}
