import { checkbox, label, switchInput } from "@spinjs/primitives";
import { ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";
/**
 * Checkbox and switch examples — the markup a consumer writes, beside the
 * rules that style them.
 *
 * An `<input type="checkbox">>` carries the base, and `role="switch"` on one
 * is a toggle. There are no variant classes and no custom tags: the platform
 * owns the control and its state, so the rule styles what the browser
 * renders. Both draw themselves rather than using the platform's rendering,
 * so a tick cannot be the platform's blue and a switch cannot be a tinted
 * box.
 */
import type { ClassDoc } from "./example.ts";

export interface ControlExample {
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

export const CHECKBOX_CLASSES: readonly ClassDoc[] = [
  {
    name: "checkbox({})",
    kind: "Base",
    description: "Self-drawn checkbox; the tick is a clip-path, not a glyph",
  },
  {
    name: "checked",
    kind: "State",
    description: "Draws the tick in via an animating clip-path polygon",
  },
  {
    name: "focusVisible",
    kind: "State",
    description: "Focus ring paint on the control",
  },
  {
    name: "disabled",
    kind: "State",
    description: "Dead posture: no depth, not-allowed cursor",
  },
];

export const SWITCH_CLASSES: readonly ClassDoc[] = [
  {
    name: "switchInput({})",
    kind: "Base",
    description: "Track plus thumb on a grid; the thumb travels on the grid, not a translate",
  },
  {
    name: "checked",
    kind: "State",
    description: "Primary fill and thumb moves to the other end of the track",
  },
  {
    name: "focusVisible",
    kind: "State",
    description: "Focus ring paint on the control",
  },
  {
    name: "disabled",
    kind: "State",
    description: "Dead posture on track and thumb",
  },
];

const row = (inner: string): string =>
  `<div class="${ui({ display: "grid", gridTemplateColumns: 3, alignItems: "center", justifyItems: "center", gap: tokens.spacing[2] })}">
${inner}
        </div>`;

const inputCheckbox = (attrs: string, text: string): string =>
  `<label class="${label({})}"><input type="checkbox" class="${checkbox({})}"${attrs ? ` ${attrs}` : ""}> ${text}</label>`;

const inputSwitch = (attrs: string, text: string): string =>
  `<label class="${label({})}"><input type="checkbox" role="switch" class="${switchInput({})}"${
    attrs ? ` ${attrs}` : ""
  }> ${text}</label>`;

export const controlFixtureNote =
  "A working checkbox: `checkbox({})` on the input carries the base and draws its own tick. `checked` and `disabled` are attributes; indeterminate is `data-mixed`.";

/**
 * `data-mixed` is the markup; `indeterminate` is the property. No markup
 * produces the state, so the fixture that names it ships the line that sets
 * it — and a consumer copying the row knows the same line is theirs to run.
 */
export const indeterminateOnLoad =
  "document.querySelectorAll('[data-mixed]').forEach((el) => { el.indeterminate = true; });";

export const CHECKBOX_EXAMPLES: readonly ControlExample[] = [
  {
    name: "Checkbox · states",
    html: row(
      `          ${inputCheckbox("", "Run health checks")}
          ${inputCheckbox("checked", "Require approval")}
          ${inputCheckbox("data-mixed", "Notify the on-call engineer")}
          ${inputCheckbox("disabled", "Block on failing tests")}
          ${
        inputCheckbox("checked disabled", "Keep the previous release warm")
      }`,
    ),
    source: `<div class={ui({ display: "grid", gridTemplateColumns: 3, alignItems: "center", justifyItems: "center", gap: tokens.spacing[2] })}>
          <label class={label({})}><input type="checkbox" class={checkbox({})}> Run health checks</label>
          <label class={label({})}><input type="checkbox" class={checkbox({})} checked> Require approval</label>
          <label class={label({})}><input type="checkbox" class={checkbox({})} data-mixed> Notify the on-call engineer</label>
          <label class={label({})}><input type="checkbox" class={checkbox({})} disabled> Block on failing tests</label>
          <label class={label({})}><input type="checkbox" class={checkbox({})} checked disabled> Keep the previous release warm</label>
        </div>`,
  },
  {
    name: "Checkbox · stacked",
    html: `        <div class="${ui({ display: "flex", flexDirection: "column", alignItems: "start", gap: tokens.spacing[2] })}">
          ${inputCheckbox("checked", "Run health checks")}
          ${inputCheckbox("", "Require approval")}
          ${inputCheckbox("disabled", "Notify the on-call engineer")}
        </div>`,
    source: `<div class={ui({ display: "flex", flexDirection: "column", alignItems: "start", gap: tokens.spacing[2] })}>
          <label class={label({})}><input type="checkbox" class={checkbox({})} checked> Run health checks</label>
          <label class={label({})}><input type="checkbox" class={checkbox({})}> Require approval</label>
          <label class={label({})}><input type="checkbox" class={checkbox({})} disabled> Notify the on-call engineer</label>
        </div>`,
  },
];

export const switchFixtureNote =
  'A checkbox wearing `role="switch"`: same input, same states, a track instead of a box. The label says what the switch turns on.';

export const SWITCH_EXAMPLES: readonly ControlExample[] = [
  {
    name: "Switch · states",
    html: row(
      `          ${inputSwitch("", "Auto-deploy")}
          ${inputSwitch("checked", "Canary first")}
          ${inputSwitch("data-mixed", "Notify the on-call engineer")}
          ${inputSwitch("disabled", "Deploy on merge")}
          ${inputSwitch("checked disabled", "Auto-deploy")}`,
    ),
    source: `<div class={ui({ display: "grid", gridTemplateColumns: 3, alignItems: "center", justifyItems: "center", gap: tokens.spacing[2] })}>
          <label class={label({})}><input type="checkbox" role="switch" class={switchInput({})}> Auto-deploy</label>
          <label class={label({})}><input type="checkbox" role="switch" class={switchInput({})} checked> Canary first</label>
          <label class={label({})}><input type="checkbox" role="switch" class={switchInput({})} data-mixed> Notify the on-call engineer</label>
          <label class={label({})}><input type="checkbox" role="switch" class={switchInput({})} disabled> Deploy on merge</label>
          <label class={label({})}><input type="checkbox" role="switch" class={switchInput({})} checked disabled> Auto-deploy</label>
        </div>`,
  },
  {
    name: "Switch · with description",
    html: row(
      `          <label class="${label({})}"><input type="checkbox" role="switch" checked class="${switchInput({})}"> <span>Auto-deploy <span>every merge to main</span></span></label>
          <label class="${label({})}"><input type="checkbox" role="switch" class="${switchInput({})}"> <span>Nightly window <span>02:00 to 06:00 UTC</span></span></label>`,
    ),
    source: `<div class={ui({ display: "grid", gridTemplateColumns: 3, alignItems: "center", justifyItems: "center", gap: tokens.spacing[2] })}>
          <label class={label({})}><input type="checkbox" role="switch" checked class={switchInput({})}> <span>Auto-deploy <span>every merge to main</span></span></label>
          <label class={label({})}><input type="checkbox" role="switch" class={switchInput({})}> <span>Nightly window <span>02:00 to 06:00 UTC</span></span></label>
        </div>`,
  },
];

export const CONTROL_EXAMPLES: readonly ControlExample[] = [
  ...CHECKBOX_EXAMPLES,
  ...SWITCH_EXAMPLES,
];
