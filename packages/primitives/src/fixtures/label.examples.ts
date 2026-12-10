import { field, kbd, label } from "@spinjs/primitives";
import { cx, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";
/**
 * Label examples — the markup a consumer writes, beside the rule that
 * styles it.
 *
 * A bare `<label>>` carries the base; the tag is the opt-in. There is no
 * `label` class and never was one — the tag is the opt-in. Every class
 * used here resolves against the preset's own catalog; the
 * self-resolution test fails the suite if an example demonstrates what
 * the package cannot do.
 */

import type { ClassDoc } from "./example.ts";
export interface LabelExample {
  /** What this example is showing. Rendered as the row's label. */
  readonly name: string;
  /** The markup, exactly as a consumer would write it. */
  readonly html: string;
  /**
   * The authored snippet shown in the Code tab: the typed calls as a
   * consumer writes them, before compilation. `html` is the built output
   * the Preview renders; `source` is what a reader copies.
   */
  readonly source?: string;
}

const row = (inner: string): string =>
  `<div class="${ui({ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: tokens.spacing[2] })}">
${inner}
        </div>`;

export const labelFixtureNote =
  "A working label with no class: the caption above the control it names.";

export const LABEL_CLASSES: readonly ClassDoc[] = [
  {
    name: "label({})",
    kind: "Base",
    description: "Bare label as a captioned control",
  },
];

export const LABEL_EXAMPLES: readonly LabelExample[] = [
  {
    name: "Naming a control",
    html: row(
      `          <label class="${label({})}"><span>Release tag</span><input type="text" placeholder="v4.12.0" class="${field({})}"></label>
          <label class="${label({})}"><span>Service name</span><input type="text" value="checkout-api" class="${field({})}"></label>
          <label class="${label({})}"><span>Locked by policy</span><input type="text" value="payments-worker" disabled class="${field({})}"></label>`,
    ),
    source: `<div class={ui({ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: tokens.spacing[2] })}>
          <label class={label({})}><span>Release tag</span><input type="text" placeholder="v4.12.0" class={field({})}></label>
          <label class={label({})}><span>Service name</span><input type="text" value="checkout-api" class={field({})}></label>
          <label class={label({})}><span>Locked by policy</span><input type="text" value="payments-worker" disabled class={field({})}></label>
        </div>`,
  },
  {
    name: "With a select",
    html: row(
      `          <label class="${label({})}"><span>Target</span><select class="${field({})}"><option>production</option><option>staging</option></select></label>
          <label class="${label({})}"><span>Locked by policy</span><select disabled class="${field({})}"><option>preview</option></select></label>`,
    ),
    source: `<div class={ui({ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: tokens.spacing[2] })}>
          <label class={label({})}><span>Target</span><select class={field({})}><option>production</option><option>staging</option></select></label>
          <label class={label({})}><span>Locked by policy</span><select disabled class={field({})}><option>preview</option></select></label>
        </div>`,
  },
  {
    name: "With a textarea",
    html: row(
      `          <label class="${label({})}"><span>Reason</span><textarea rows="2" placeholder="Why are you rolling back?" class="${field({})}"></textarea></label>
          <label class="${label({})}"><span>Locked by policy</span><textarea rows="2" disabled class="${field({})}">Deploy blocked by failing health checks</textarea></label>`,
    ),
    source: `<div class={ui({ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: tokens.spacing[2] })}>
          <label class={label({})}><span>Reason</span><textarea rows="2" placeholder="Why are you rolling back?" class={field({})}></textarea></label>
          <label class={label({})}><span>Locked by policy</span><textarea rows="2" disabled class={field({})}>Deploy blocked by failing health checks</textarea></label>
        </div>`,
  },
  {
    name: "Search with a shortcut",
    html: row(
      `          <label class="${cx(label({}), ui({ display: "flex", flexDirection: "row", alignItems: "center", gap: tokens.spacing[2] }))}"><input type="search" placeholder="Search services" class="${field({})}"><kbd class="${kbd({})}">K</kbd></label>`,
    ),
    source: `<div class={ui({ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: tokens.spacing[2] })}>
          <label class={cx(label({}), ui({ display: "flex", flexDirection: "row", alignItems: "center", gap: tokens.spacing[2] }))}><input type="search" placeholder="Search services" class={field({})}><kbd class={kbd({})}>K</kbd></label>
        </div>`,
  },
];
