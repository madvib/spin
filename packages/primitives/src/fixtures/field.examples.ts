import { button, field, label } from "@spinjs/primitives";
import { ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";
/**
 * Field examples — the markup a consumer writes, beside the rule that
 * styles it.
 *
 * A bare `<input>>` or `<textarea>>` carries the base; the tag is the opt-in.
 * There is no `field` class on the control itself and never was one — the tag
 * carries the box. Every class used here resolves against the preset's own
 * catalog; the self-resolution test fails the suite if an example
 * demonstrates what the package cannot do.
 */

import type { ClassDoc } from "./example.ts";

export interface FieldExample {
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

export const INPUT_CLASSES: readonly ClassDoc[] = [
  {
    name: "field({})",
    kind: "Base",
    description: "Text field that carries its own box; the tag is the opt-in",
  },
  {
    name: 'input[type="range" | "submit" | "reset" | "button" | "file" | "image" | "hidden"]',
    kind: "Element",
    description: "Box types that lay out their own contents: no field padding or stretch",
  },
  {
    name: 'bare: "true"',
    kind: "Variant",
    description: "Unstyled reset that drops the box for chrome-adjacent inline editors",
  },
  {
    name: 'size: "sm"',
    kind: "Variant",
    description: "Small control: sm type, one spacing step of padding, small field height",
  },
  {
    name: 'size: "lg"',
    kind: "Variant",
    description: "Large control: lg type, four spacing steps of padding, large field height",
  },
  {
    name: "::placeholder",
    kind: "Element",
    description: "Muted placeholder text at full opacity",
  },
  {
    name: "focusVisible",
    kind: "State",
    description: "Focus ring painted as an outline that never changes the field's size",
  },
  {
    name: "[aria-invalid]",
    kind: "Element",
    description: "Unjudged field: primary border, attention without judgement",
  },
  {
    name: '[aria-invalid="false"]',
    kind: "Element",
    description: "Passed validation: success border",
  },
  {
    name: '[aria-invalid="true"]',
    kind: "Element",
    description: "Failed validation: error border",
  },
  {
    name: "disabled",
    kind: "State",
    description: "Disabled posture: theme's disabled fill and ink, not-allowed cursor",
  },
];

export const TEXTAREA_CLASSES: readonly ClassDoc[] = [
  {
    name: "<textarea>",
    kind: "Element",
    description: "Multi-line field that wraps and resizes vertically, with a min height",
  },

];

const row = (inner: string): string =>
  `<div class="${ui({ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: tokens.spacing[2] })}">
${inner}
        </div>`;

export const fieldFixtureNote =
  "A text field works with no class: the tag carries the box and states are attributes. `aria-invalid` carries validity — unjudged, passed, failed.";

export const INPUT_EXAMPLES: readonly FieldExample[] = [
  {
    name: "Input · states",
    html: row(
      `          <label class="${label({})}"><span>Search</span><input type="text" placeholder="Search services" class="${field({})}"></label>
          <label class="${label({})}"><span>Service name</span><input type="text" value="checkout-api" class="${field({})}"></label>
          <label class="${label({})}"><span>Locked by policy</span><input type="text" value="payments-worker" disabled class="${field({})}"></label>
          <label class="${label({})}"><span>Version</span><input type="text" value="v4.12.0" readonly class="${field({})}"></label>`,
    ),
    source: `<div class={ui({ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: tokens.spacing[2] })}>
          <label class={label({})}><span>Search</span><input type="text" placeholder="Search services" class={field({})}></label>
          <label class={label({})}><span>Service name</span><input type="text" value="checkout-api" class={field({})}></label>
          <label class={label({})}><span>Locked by policy</span><input type="text" value="payments-worker" disabled class={field({})}></label>
          <label class={label({})}><span>Version</span><input type="text" value="v4.12.0" readonly class={field({})}></label>
        </div>`,
  },
  {
    name: "Input · validity",
    html: row(
      `          <label class="${label({})}"><span>Unjudged</span><input type="text" aria-invalid value="v4.12" class="${field({})}"></label>
          <label class="${label({})}"><span>Passed</span><input type="text" aria-invalid="false" value="v4.12.0" class="${field({})}"></label>
          <label class="${label({})}"><span>Failed</span><input type="text" aria-invalid="true" value="v4.12.0-rc1" class="${field({})}"></label>`,
    ),
    source: `<div class={ui({ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: tokens.spacing[2] })}>
          <label class={label({})}><span>Unjudged</span><input type="text" aria-invalid value="v4.12" class={field({})}></label>
          <label class={label({})}><span>Passed</span><input type="text" aria-invalid="false" value="v4.12.0" class={field({})}></label>
          <label class={label({})}><span>Failed</span><input type="text" aria-invalid="true" value="v4.12.0-rc1" class={field({})}></label>
        </div>`,
  },
  {
    name: "Input · beside a select and a submit",
    html: row(
      `          <input type="text" placeholder="Service name" aria-label="Service name" class="${field({})}">
          <select aria-label="Target" class="${field({})}"><option>production</option><option>staging</option></select>
          <button type="submit" class="${button({})}">Deploy</button>`,
    ),
    source: `<div class={ui({ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: tokens.spacing[2] })}>
          <input type="text" placeholder="Service name" aria-label="Service name" class={field({})}>
          <select aria-label="Target" class={field({})}><option>production</option><option>staging</option></select>
          <button type="submit" class={button({})}>Deploy</button>
        </div>`,
  },
  {
    name: "Input · types",
    html: row(
      `          <label class="${label({})}"><span>Email</span><input type="email" placeholder="priya@lodestar.dev" class="${field({})}"></label>
          <label class="${label({})}"><span>Password</span><input type="password" placeholder="••••••" class="${field({})}"></label>
          <label class="${label({})}"><span>Search</span><input type="search" placeholder="Find a service" class="${field({})}"></label>
          <label class="${label({})}"><span>Instances</span><input type="number" value="12" class="${field({})}"></label>
          <label class="${label({})}"><span>Date</span><input type="date" value="2026-10-19" class="${field({})}"></label>`,
    ),
    source: `<div class={ui({ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: tokens.spacing[2] })}>
          <label class={label({})}><span>Email</span><input type="email" placeholder="priya@lodestar.dev" class={field({})}></label>
          <label class={label({})}><span>Password</span><input type="password" placeholder="••••••" class={field({})}></label>
          <label class={label({})}><span>Search</span><input type="search" placeholder="Find a service" class={field({})}></label>
          <label class={label({})}><span>Instances</span><input type="number" value="12" class={field({})}></label>
          <label class={label({})}><span>Date</span><input type="date" value="2026-10-19" class={field({})}></label>
        </div>`,
  },
];

export const textareaFixtureNote =
  "A multi-line box that wraps and resizes vertically, with a min height that keeps a one-row textarea a textarea.";

export const TEXTAREA_EXAMPLES: readonly FieldExample[] = [
  {
    name: "Textarea",
    html: row(
      `          <label class="${label({})}"><span>Reason</span><textarea rows="2" placeholder="Why are you rolling back?" class="${field({})}"></textarea></label>
          <label class="${label({})}"><span>Invalid</span><textarea aria-invalid="true" rows="2" class="${field({})}"></textarea></label>
          <label class="${label({})}"><span>Locked by policy</span><textarea rows="2" disabled class="${field({})}">Deploy blocked by failing health checks</textarea></label>`,
    ),
    source: `<div class={ui({ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: tokens.spacing[2] })}>
          <label class={label({})}><span>Reason</span><textarea rows="2" placeholder="Why are you rolling back?" class={field({})}></textarea></label>
          <label class={label({})}><span>Invalid</span><textarea aria-invalid="true" rows="2" class={field({})}></textarea></label>
          <label class={label({})}><span>Locked by policy</span><textarea rows="2" disabled class={field({})}>Deploy blocked by failing health checks</textarea></label>
        </div>`,
  },
  {
    name: "Textarea · readonly",
    html: row(
      `          <label class="${label({})}"><span>Deployed by</span><textarea rows="2" readonly class="${field({})}">Deployed at 09:14 UTC by Tomas Berg</textarea></label>`,
    ),
    source: `<div class={ui({ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: tokens.spacing[2] })}>
          <label class={label({})}><span>Deployed by</span><textarea rows="2" readonly class={field({})}>Deployed at 09:14 UTC by Tomas Berg</textarea></label>
        </div>`,
  },
  {
    name: "Textarea · one line at rest",
    html: row(
      `          <label class="${label({})}"><span>Reason</span><textarea rows="1" placeholder="What went wrong?" class="${field({})}"></textarea></label>`,
    ),
    source: `<div class={ui({ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: tokens.spacing[2] })}>
          <label class={label({})}><span>Reason</span><textarea rows="1" placeholder="What went wrong?" class={field({})}></textarea></label>
        </div>`,
  },
];

export const FIELD_EXAMPLES: readonly FieldExample[] = [
  ...INPUT_EXAMPLES,
  ...TEXTAREA_EXAMPLES,
];
