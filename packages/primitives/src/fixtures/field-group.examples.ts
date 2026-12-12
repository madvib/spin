import { field, fieldGroup } from "@spinjs/primitives";
import { ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";
/**
 * Field-group examples — the markup a consumer writes, beside the rule that
 * styles it.
 *
 * Seven slots: root, label, control, icon, action, helper, error. The
 * control slot carries the `field` classes itself; adornments overlay it
 * and the control compensates inline padding only when one is present.
 * Every class used here resolves against the recipes catalog; the
 * self-resolution test fails the suite if an example demonstrates what
 * the package cannot do.
 */

import type { ClassDoc, FixtureExample } from "./example.ts";

export type FieldGroupExample = FixtureExample;

export const FIELD_GROUP_CLASSES: readonly ClassDoc[] = [
  {
    name: "fieldGroup({}).root",
    kind: "Base",
    description: "Label/control/helper stack for one field",
  },
  {
    name: "fieldGroup().label",
    kind: "Slot",
    description: "The field's label",
  },
  {
    name: "fieldGroup().control",
    kind: "Slot",
    description: "Positioning context for the control and its adornments",
  },
  {
    name: "fieldGroup().icon",
    kind: "Slot",
    description: "Leading adornment overlaid on the control",
  },
  {
    name: "fieldGroup().action",
    kind: "Slot",
    description: "Trailing adornment overlaid on the control",
  },
  {
    name: "fieldGroup().helper",
    kind: "Slot",
    description: "Supporting text under the control",
  },
  {
    name: "fieldGroup().error",
    kind: "Slot",
    description: "Error text under an invalid control",
  },
];

const col = (inner: string): string =>
  `<div class="${ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[4] })}" style="width: 320px">${inner}</div>`;

export const fieldGroupFixtureNote =
  "Label, control, and helper as one stack; adornments overlay the control.";

export const FIELD_GROUP_EXAMPLES: readonly FieldGroupExample[] = [
  {
    name: "Labeled field with helper",
    html: col(
      `<div class="${fieldGroup({}).root}">
        <label class="${fieldGroup().label}" for="fg-email">Email address</label>
        <div class="${fieldGroup().control}"><input id="fg-email" type="email" class="${field({ size: "md" })}" placeholder="you@example.com"></div>
        <p class="${fieldGroup().helper}">We never share your email.</p>
      </div>`,
    ),
    source: `<div class={fieldGroup({}).root}>
  <label class={fieldGroup().label} for="fg-email">Email address</label>
  <div class={fieldGroup().control}>
    <input id="fg-email" type="email" class={field({ size: "md" })} placeholder="you@example.com">
  </div>
  <p class={fieldGroup().helper}>We never share your email.</p>
</div>`,
  },
  {
    name: "Icon adornment",
    html: col(
      `<div class="${fieldGroup({}).root}">
        <label class="${fieldGroup().label}" for="fg-icon">Email address</label>
        <div class="${fieldGroup().control}">
          <span class="${fieldGroup().icon}" data-icon=""><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="m3 7 9 6 9-6" fill="none" stroke="currentColor" stroke-width="2"/></svg></span>
          <input id="fg-icon" type="email" class="${field({ size: "md" })}" placeholder="you@example.com">
        </div>
      </div>`,
    ),
    source: `<div class={fieldGroup({}).root}>
  <label class={fieldGroup().label} for="fg-icon">Email address</label>
  <div class={fieldGroup().control}>
    <span class={fieldGroup().icon} data-icon=""><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="m3 7 9 6 9-6" fill="none" stroke="currentColor" stroke-width="2"/></svg></span>
    <input id="fg-icon" type="email" class={field({ size: "md" })} placeholder="you@example.com">
  </div>
</div>`,
  },
  {
    name: "Invalid with error text",
    html: col(
      `<div class="${fieldGroup({}).root}">
        <label class="${fieldGroup().label}" for="fg-invalid">Email address</label>
        <div class="${fieldGroup().control}"><input id="fg-invalid" type="email" class="${field({ size: "md" })}" value="not-an-email" aria-invalid="true"></div>
        <p class="${fieldGroup().error}">Enter a valid email address.</p>
      </div>`,
    ),
    source: `<div class={fieldGroup({}).root}>
  <label class={fieldGroup().label} for="fg-invalid">Email address</label>
  <div class={fieldGroup().control}>
    <input id="fg-invalid" type="email" class={field({ size: "md" })} value="not-an-email" aria-invalid="true">
  </div>
  <p class={fieldGroup().error}>Enter a valid email address.</p>
</div>`,
  },
];
