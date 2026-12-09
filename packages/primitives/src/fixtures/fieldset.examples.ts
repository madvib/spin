import { badge, checkbox, field, fieldset, label, radio } from "@spinjs/primitives";
import { icon } from "@spinjs/spinnaret/runtime";
import type { ClassDoc } from "./example.ts";

export interface FieldsetExample {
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

export const fieldsetFixtureNote =
  "A fieldset groups related fields and disables them at once; the legend reads as the group's name.";

export const FIELDSET_CLASSES: readonly ClassDoc[] = [
  {
    name: "fieldset({})",
    kind: "Base",
    description: "Grouping box; flex column with the field box's border, radius, and spacing",
  },
  {
    name: "<legend>",
    kind: "Element",
    description: "Group name on the border; semibold small type with side padding",
  },
  {
    name: "disabled",
    kind: "Element",
    description: "Disables every control inside at once; the platform does the disabling",
  },
];

export const FIELDSET_EXAMPLES: readonly FieldsetExample[] = [
  {
    name: "Notification preferences",
    html:
      `        <fieldset class="${fieldset({})}">
          <legend><i class="${icon("bell")}" aria-hidden="true"></i>Notify me about</legend>
          <label class="${label({})}"><input type="checkbox" checked class="${checkbox({})}"><span>Deploys to eu-west-1</span></label>
          <label class="${label({})}"><input type="checkbox" class="${checkbox({})}"><span>Failed health checks</span></label>
          <label class="${label({})}"><input type="checkbox" class="${checkbox({})}"><span>Weekly changelog</span></label>
        </fieldset>`,
    source:
      `<fieldset class={fieldset({})}>
  <legend><i class={icon("bell")} aria-hidden="true"></i>Notify me about</legend>
  <label class={label({})}><input type="checkbox" checked class={checkbox({})}><span>Deploys to eu-west-1</span></label>
  <label class={label({})}><input type="checkbox" class={checkbox({})}><span>Failed health checks</span></label>
  <label class={label({})}><input type="checkbox" class={checkbox({})}><span>Weekly changelog</span></label>
</fieldset>`,
  },
  {
    name: "Release channel",
    html:
      `        <fieldset class="${fieldset({})}">
          <legend><i class="${icon("rocket")}" aria-hidden="true"></i>Release channel<badge class="${badge({ tone: "primary" })}">stable</badge></legend>
          <label class="${label({})}"><input type="radio" name="channel" checked class="${radio({})}"><span>Stable · v4.12.0</span></label>
          <label class="${label({})}"><input type="radio" name="channel" class="${radio({})}"><span>Beta · v4.12.1-rc2</span></label>
          <label class="${label({})}"><input type="radio" name="channel" class="${radio({})}"><span>Nightly</span></label>
        </fieldset>`,
    source:
      `<fieldset class={fieldset({})}>
  <legend><i class={icon("rocket")} aria-hidden="true"></i>Release channel<badge class={badge({ tone: "primary" })}>stable</badge></legend>
  <label class={label({})}><input type="radio" name="channel" checked class={radio({})}><span>Stable · v4.12.0</span></label>
  <label class={label({})}><input type="radio" name="channel" class={radio({})}><span>Beta · v4.12.1-rc2</span></label>
  <label class={label({})}><input type="radio" name="channel" class={radio({})}><span>Nightly</span></label>
</fieldset>`,
  },
  {
    name: "Locked while deploying",
    html:
      `        <fieldset disabled class="${fieldset({})}">
          <legend><i class="${icon("lock")}" aria-hidden="true"></i>Locked while a deploy runs</legend>
          <label class="${label({})}"><span>Service</span><input type="text" value="checkout-api" class="${field({})}"></label>
          <label class="${label({})}"><span>Target region</span><input type="text" value="us-east-2" class="${field({})}"></label>
        </fieldset>`,
    source:
      `<fieldset disabled class={fieldset({})}>
  <legend><i class={icon("lock")} aria-hidden="true"></i>Locked while a deploy runs</legend>
  <label class={label({})}><span>Service</span><input type="text" value="checkout-api" class={field({})}></label>
  <label class={label({})}><span>Target region</span><input type="text" value="us-east-2" class={field({})}></label>
</fieldset>`,
  },
];
