// The shipped primitive definitions, imported once: the set compileProject
// seeds every build with (projects override by name) and the catalog
// summarizes. Node-side: definition modules run at import.
import { alert } from "./primitives/alert.primitive.ts";
import { badge } from "./primitives/badge.primitive.ts";
import { breadcrumbs } from "./primitives/breadcrumbs.primitive.ts";
import { button } from "./primitives/button.primitive.ts";
import { card } from "./primitives/card.primitive.ts";
import { checkbox } from "./primitives/checkbox.primitive.ts";
import { details } from "./primitives/details.primitive.ts";
import { dialog } from "./primitives/dialog.primitive.ts";
import { field } from "./primitives/field.primitive.ts";
import { fieldset } from "./primitives/fieldset.primitive.ts";
import { hide } from "./primitives/hide.primitive.ts";
import { hr } from "./primitives/hr.primitive.ts";
import { join } from "./primitives/join.primitive.ts";
import { kbd } from "./primitives/kbd.primitive.ts";
import { label } from "./primitives/label.primitive.ts";
import { meter } from "./primitives/meter.primitive.ts";
import { panel } from "./primitives/panel.primitive.ts";
import { progress } from "./primitives/progress.primitive.ts";
import { prose } from "./primitives/prose.primitive.ts";
import { radio } from "./primitives/radio.primitive.ts";
import { range } from "./primitives/range.primitive.ts";
import { skeleton } from "./primitives/skeleton.primitive.ts";
import { stat } from "./primitives/stat.primitive.ts";
import { swatch } from "./primitives/swatch.primitive.ts";
import { switchInput } from "./primitives/switch.primitive.ts";
import { table } from "./primitives/table.primitive.ts";
import type { Primitive } from "./schema.ts";
import type { SlotPrimitiveDef } from "./slots.ts";

export interface RecipeDefinition {
  readonly name: string;
  readonly kind: "primitive" | "slot";
  readonly def: Primitive | SlotPrimitiveDef;
}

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
];

export const recipeDefinitions: readonly RecipeDefinition[] = DEFS.map(([name, def]) => ({
  name,
  kind: "slots" in def ? "slot" : "primitive",
  def,
}));
