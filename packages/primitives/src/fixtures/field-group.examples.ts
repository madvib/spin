import { button, field, fieldGroup } from "@spinjs/primitives";
import { icon, rem, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";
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
  `<div class="${ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[4], width: rem(20) })}">${inner}</div>`;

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
    name: "Action adornment",
    html: col(
      `<div class="${fieldGroup({}).root}">
        <label class="${fieldGroup().label}" for="fg-action">Email address</label>
        <div class="${fieldGroup().control}">
          <input id="fg-action" type="email" class="${field({ size: "md" })}" placeholder="you@example.com">
          <span class="${fieldGroup().action}"><button type="button" class="${button({ tone: "ghost" })}" aria-label="Clear email"><i class="${icon("close")}" aria-hidden="true"></i></button></span>
        </div>
      </div>`,
    ),
    source: `<div class={fieldGroup({}).root}>
  <label class={fieldGroup().label} for="fg-action">Email address</label>
  <div class={fieldGroup().control}>
    <input id="fg-action" type="email" class={field({ size: "md" })} placeholder="you@example.com">
    <span class={fieldGroup().action}><button type="button" class={button({ tone: "ghost" })} aria-label="Clear email"><i class={icon("close")} aria-hidden="true"></i></button></span>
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
