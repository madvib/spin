import { field, fieldGroup, hide, kbd, label } from "@spinjs/primitives";
import { cx, rem, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";
import type { ClassDoc, FixtureExample } from "./example.ts";

export type LabelExample = FixtureExample;

const row = (inner: string): string =>
  `<div class="${ui({ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: tokens.spacing[2] })}">
${inner}
        </div>`;

export const labelFixtureNote =
  "Use `label()` on a native label. Wrap the control or match the label’s `for` to the control’s `id` so clicking the text activates it.";

export const LABEL_CLASSES: readonly ClassDoc[] = [
  {
    name: "label({})",
    kind: "Base",
    description: "Bare label as a captioned control",
  },
  {
    name: 'required: "true"',
    kind: "Variant",
    description: "The required marker: an asterisk after the caption",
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
      `          <div class="${cx(fieldGroup().root, ui({ width: "full", maxWidth: rem(16) }))}">
            <label class="${cx(fieldGroup().label, hide({}))}" for="label-search-services">Search services</label>
            <div class="${cx(fieldGroup().control, ui({ backgroundColor: tokens.color.field, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border_strong, borderRadius: tokens.radius.control, states: { focusWithin: { outlineWidth: tokens.focus.width, outlineStyle: "solid", outlineColor: tokens.color.focus_ring, outlineOffset: tokens.focus.offset } } }))}">
              <input id="label-search-services" type="search" placeholder="Search services" class="${cx(field({ bare: "true" }), ui({ flex: 1, minWidth: 0, paddingInlineStart: tokens.spacing[3], paddingBlock: tokens.spacing[2], textStyle: "body-sm", color: tokens.color.text, cursor: "text", states: { focus: { outline: "none" } } }))}">
              <span class="${ui({ display: "flex", flexShrink: 0, paddingInline: tokens.spacing[2] })}" aria-hidden="true"><kbd class="${kbd({})}">K</kbd></span>
            </div>
          </div>`,
    ),
    source: `<div class={ui({ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: tokens.spacing[2] })}>
          <div class={cx(fieldGroup().root, ui({ width: "full", maxWidth: rem(16) }))}>
            <label class={cx(fieldGroup().label, hide({}))} for="label-search-services">Search services</label>
            <div class={cx(fieldGroup().control, ui({ backgroundColor: tokens.color.field, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border_strong, borderRadius: tokens.radius.control, states: { focusWithin: { outlineWidth: tokens.focus.width, outlineStyle: "solid", outlineColor: tokens.color.focus_ring, outlineOffset: tokens.focus.offset } } }))}>
              <input id="label-search-services" type="search" placeholder="Search services" class={cx(field({ bare: "true" }), ui({ flex: 1, minWidth: 0, paddingInlineStart: tokens.spacing[3], paddingBlock: tokens.spacing[2], textStyle: "body-sm", color: tokens.color.text, cursor: "text", states: { focus: { outline: "none" } } }))}>
              <span class={ui({ display: "flex", flexShrink: 0, paddingInline: tokens.spacing[2] })} aria-hidden="true"><kbd class={kbd({})}>K</kbd></span>
            </div>
          </div>
        </div>`,
  },
  {
    name: "Required",
    html: row(
      `          <label class="${label({ required: "true" })}" for="label-required-tag"><span>Release tag</span></label>
          <input id="label-required-tag" type="text" placeholder="v4.12.0" class="${field({})}">`,
    ),
    source: `<div class={ui({ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: tokens.spacing[2] })}>
          <label class={label({ required: "true" })} for="label-required-tag"><span>Release tag</span></label>
          <input id="label-required-tag" type="text" placeholder="v4.12.0" class={field({})}>
        </div>`,
  },
];
