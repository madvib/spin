import { label, radio } from "@spinjs/primitives";
import { ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";
/**
 * Radio examples — the markup a consumer writes, beside the rule that
 * styles it.
 *
 * An `<input type="radio">>` carries the base; there are no variant classes
 * and no custom tags — the control draws itself. Every class used here
 * resolves against the preset's own catalog; the self-resolution test fails
 * the suite if an example demonstrates what the package cannot do.
 */

import type { ClassDoc } from "./example.ts";

export interface RadioExample {
  /** What this example is showing. Rendered as the row's label. */
  readonly name: string;
  /** The markup, exactly as a consumer would write it. */
  readonly html: string;
}

export const RADIO_CLASSES: readonly ClassDoc[] = [
  {
    name: ".radio",
    kind: "Component",
    description:
      "Drawn radio control: appearance:none with a border, surface, and ::after dot",
  },
  {
    name: ":checked",
    kind: "Behavior",
    description:
      "Checked takes the tone in the border, keeping the surface so the ring-and-dot reads",
  },
  {
    name: ":focus-visible",
    kind: "Behavior",
    description:
      "Focus ring drawn on the control's own border so a mouse press leaves none",
  },
  {
    name: ":disabled",
    kind: "Behavior",
    description:
      "Disables the control and its dot together, so a dead radio is dead all the way through",
  },
];

const row = (inner: string): string =>
  `<div class="${ui({ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: tokens.spacing[2] })}">
${inner}
        </div>`;

export const radioFixtureNote =
  "A working radio with no class: the input carries the base. A group is labelled inputs sharing a name.";

export const RADIO_EXAMPLES: readonly RadioExample[] = [
  {
    name: "A group",
    html: `        <div role="radiogroup" aria-label="Target environment">
          <label class="${label({})}"><input type="radio" name="choice" checked class="${radio({})}"> production</label>
          <label class="${label({})}"><input type="radio" name="choice" class="${radio({})}"> staging</label>
          <label class="${label({})}"><input type="radio" name="choice" disabled class="${radio({})}"> preview</label>
        </div>`,
  },
  {
    name: "States",
    html: row(
      `          <label class="${label({})}"><input type="radio" name="s" checked class="${radio({})}"> production</label>
          <label class="${label({})}"><input type="radio" name="s" class="${radio({})}"> staging</label>
          <label class="${label({})}"><input type="radio" name="s" disabled class="${radio({})}"> preview</label>`,
    ),
  },
  {
    name: "Stacked",
    html:
      `        <div role="radiogroup" aria-label="Stacked" class="${ui({ display: "flex", flexDirection: "column", alignItems: "start", gap: tokens.spacing[2] })}">
          <label class="${label({})}"><input type="radio" name="stack" checked class="${radio({})}"> production</label>
          <label class="${label({})}"><input type="radio" name="stack" class="${radio({})}"> staging</label>
          <label class="${label({})}"><input type="radio" name="stack" class="${radio({})}"> preview</label>
        </div>`,
  },
];
