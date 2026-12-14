import { badge, button } from "@spinjs/primitives";
import { cx, icon, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";
/**
 * Badge examples — the markup a consumer writes, beside the rule that
 * styles it.
 *
 * A bare `<badge>>` carries the base; tones are classes on the tag.
 * tag is the opt-in. Every class used here resolves against the preset's
 * own catalog; the self-resolution test fails the suite if an example
 * demonstrates what the package cannot do.
 */

import type { ClassDoc, FixtureExample } from "./example.ts";

export const BADGE_CLASSES: readonly ClassDoc[] = [
  {
    name: "badge({})",
    kind: "Base",
    description: "Smallest surface; spends a tone for counts and states",
  },
  {
    name: 'tone: "primary" | "secondary" | "neutral" | "accent" | "success" | "warning" | "danger" | "info"',
    kind: "Variant",
    description: "Tone fills the badge",
  },
  {
    name: 'style: "muted"',
    kind: "Variant",
    description: "Quieter tone for states that wait",
  },
  {
    name: 'size: "sm"',
    kind: "Variant",
    description: "Compact badge for dense rows",
  },
  {
    name: 'size: "lg"',
    kind: "Variant",
    description: "Roomy badge for standalone counts",
  },
  {
    name: 'dot: "true"',
    kind: "Variant",
    description: "Status dot before the label, in the badge's ink",
  },
  {
    name: 'pill: "true"',
    kind: "Variant",
    description: "Fully rounded ends",
  },

];

export type BadgeExample = FixtureExample;

const row = (inner: string): string =>
  `<div class="${ui({ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: tokens.spacing[2] })}">
${inner}
        </div>`;

export const badgeFixtureNote =
  "The smallest component: a tag that carries the base and spends a tone. Tones are variants or classes, `-muted` suffixes are quieter, sm and lg change the size, dot adds a status dot and pill rounds the ends fully.";

export const BADGE_EXAMPLES: readonly BadgeExample[] = [
  {
    name: "Tones",
    html: row(
      `          <badge class="${badge({ tone: "accent" })}">beta</badge>
          <badge class="${badge({ tone: "success" })}">passing</badge>
          <badge class="${badge({ tone: "warning" })}">degraded</badge>
          <badge class="${badge({ tone: "danger" })}">failing</badge>
          <badge class="${badge({ tone: "primary" })}">production</badge>
          <badge class="${badge({ tone: "secondary" })}">staging</badge>
          <badge class="${badge({ tone: "neutral" })}">paused</badge>
          <badge class="${badge({ tone: "info" })}">beta channel</badge>`,
    ),
    source: `<div class={ui({ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: tokens.spacing[2] })}>
          <badge class={badge({ tone: "accent" })}>beta</badge>
          <badge class={badge({ tone: "success" })}>passing</badge>
          <badge class={badge({ tone: "warning" })}>degraded</badge>
          <badge class={badge({ tone: "danger" })}>failing</badge>
          <badge class={badge({ tone: "primary" })}>production</badge>
          <badge class={badge({ tone: "secondary" })}>staging</badge>
          <badge class={badge({ tone: "neutral" })}>paused</badge>
          <badge class={badge({ tone: "info" })}>beta channel</badge>
        </div>`,
  },
  {
    name: "Muted tones",
    html: row(
      `          <badge class="${badge({ tone: "accent", style: "muted" })}">beta</badge>
          <badge class="${badge({ tone: "success", style: "muted" })}">passing</badge>
          <badge class="${badge({ tone: "warning", style: "muted" })}">degraded</badge>
          <badge class="${badge({ tone: "danger", style: "muted" })}">failing</badge>
          <badge class="${badge({ tone: "primary", style: "muted" })}">production</badge>
          <badge class="${badge({ tone: "secondary", style: "muted" })}">staging</badge>
          <badge class="${badge({ tone: "neutral", style: "muted" })}">paused</badge>
          <badge class="${badge({ tone: "info", style: "muted" })}">beta channel</badge>`,
    ),
    source: `<div class={ui({ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: tokens.spacing[2] })}>
          <badge class={badge({ tone: "accent", style: "muted" })}>beta</badge>
          <badge class={badge({ tone: "success", style: "muted" })}>passing</badge>
          <badge class={badge({ tone: "warning", style: "muted" })}>degraded</badge>
          <badge class={badge({ tone: "danger", style: "muted" })}>failing</badge>
          <badge class={badge({ tone: "primary", style: "muted" })}>production</badge>
          <badge class={badge({ tone: "secondary", style: "muted" })}>staging</badge>
          <badge class={badge({ tone: "neutral", style: "muted" })}>paused</badge>
          <badge class={badge({ tone: "info", style: "muted" })}>beta channel</badge>
        </div>`,
  },
  {
    name: "Sizes",
    html: row(
      `          <badge class="${badge({ size: "sm" })}">canary</badge>
          <badge class="${badge({})}">canary</badge>
          <badge class="${badge({ size: "lg" })}">canary</badge>`,
    ),
    source: `<div class={ui({ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: tokens.spacing[2] })}>
          <badge class={badge({ size: "sm" })}>canary</badge>
          <badge class={badge({})}>canary</badge>
          <badge class={badge({ size: "lg" })}>canary</badge>
        </div>`,
  },
  {
    name: "Dismissible",
    html: row(
      `          <badge class="${badge({})}">canary <button class="${cx(button({}), ui({ display: "inline-flex", alignItems: "center", justifyContent: "center", borderWidth: 0, padding: 0, minHeight: 0, boxShadow: "none", cursor: "pointer", overflow: "hidden", backgroundColor: "transparent", color: "inherit", fontSize: tokens.font.style.label.size, width: tokens.icon.md, height: tokens.icon.md, lineHeight: 0 }))}" aria-label="remove">×</button></badge>
          <badge class="${badge({ tone: "accent", style: "muted" })}">preview <button class="${cx(button({}), ui({ display: "inline-flex", alignItems: "center", justifyContent: "center", borderWidth: 0, padding: 0, minHeight: 0, boxShadow: "none", cursor: "pointer", overflow: "hidden", backgroundColor: "transparent", color: "inherit", fontSize: tokens.font.style.label.size, width: tokens.icon.md, height: tokens.icon.md, lineHeight: 0 }))}" aria-label="remove">×</button></badge>
          <badge class="${badge({ tone: "danger", style: "muted" })}">failed <button class="${cx(button({}), ui({ display: "inline-flex", alignItems: "center", justifyContent: "center", borderWidth: 0, padding: 0, minHeight: 0, boxShadow: "none", cursor: "pointer", overflow: "hidden", backgroundColor: "transparent", color: "inherit", fontSize: tokens.font.style.label.size, width: tokens.icon.md, height: tokens.icon.md, lineHeight: 0 }))}" aria-label="remove">×</button></badge>`,
    ),
    source: `<div class={ui({ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: tokens.spacing[2] })}>
          <badge class={badge({})}>canary <button class={cx(button({}), ui({ display: "inline-flex", alignItems: "center", justifyContent: "center", borderWidth: 0, padding: 0, minHeight: 0, boxShadow: "none", cursor: "pointer", overflow: "hidden", backgroundColor: "transparent", color: "inherit", fontSize: tokens.font.style.label.size, width: tokens.icon.md, height: tokens.icon.md, lineHeight: 0 }))} aria-label="remove">×</button></badge>
          <badge class={badge({ tone: "accent", style: "muted" })}>preview <button class={cx(button({}), ui({ display: "inline-flex", alignItems: "center", justifyContent: "center", borderWidth: 0, padding: 0, minHeight: 0, boxShadow: "none", cursor: "pointer", overflow: "hidden", backgroundColor: "transparent", color: "inherit", fontSize: tokens.font.style.label.size, width: tokens.icon.md, height: tokens.icon.md, lineHeight: 0 }))} aria-label="remove">×</button></badge>
          <badge class={badge({ tone: "danger", style: "muted" })}>failed <button class={cx(button({}), ui({ display: "inline-flex", alignItems: "center", justifyContent: "center", borderWidth: 0, padding: 0, minHeight: 0, boxShadow: "none", cursor: "pointer", overflow: "hidden", backgroundColor: "transparent", color: "inherit", fontSize: tokens.font.style.label.size, width: tokens.icon.md, height: tokens.icon.md, lineHeight: 0 }))} aria-label="remove">×</button></badge>
        </div>`,
  },
  {
    name: "With an icon",
    html: row(
      `          <badge class="${badge({})}"><i class="${icon("bell")}"></i>3 alerts</badge>
          <badge class="${badge({ tone: "accent" })}"><i class="${icon("check")}"></i>Passed</badge>`,
    ),
    source: `<div class={ui({ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: tokens.spacing[2] })}>
          <badge class={badge({})}><i class={icon("bell")}></i>3 alerts</badge>
          <badge class={badge({ tone: "accent" })}><i class={icon("check")}></i>Passed</badge>
        </div>`,
  },
  {
    name: "In text",
    html:
      `<p class="${ui({ textStyle: "body" })}">Every <badge class="${badge({ tone: "primary" })}">required</badge> check must pass before the release continues.</p>`,
    source: `<p class={ui({ textStyle: "body" })}>Every <badge class={badge({ tone: "primary" })}>required</badge> check must pass before the release continues.</p>`,
  },
  {
    name: "In a button",
    html: `<button class="${button({})}">Alerts <badge class="${badge({ tone: "accent" })}">3</badge></button>`,
    source: `<button class={button({})}>Alerts <badge class={badge({ tone: "accent" })}>3</badge></button>`,
  },
  {
    name: "With a dot",
    html: row(
      `          <badge class="${badge({ tone: "success", dot: "true" })}">passing</badge>
          <badge class="${badge({ tone: "danger", dot: "true" })}">failing</badge>
          <badge class="${badge({ tone: "neutral", dot: "true" })}">paused</badge>`,
    ),
    source: `<div class={ui({ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: tokens.spacing[2] })}>
          <badge class={badge({ tone: "success", dot: "true" })}>passing</badge>
          <badge class={badge({ tone: "danger", dot: "true" })}>failing</badge>
          <badge class={badge({ tone: "neutral", dot: "true" })}>paused</badge>
        </div>`,
  },
  {
    name: "Pill",
    html: row(
      `          <badge class="${badge({ tone: "primary", pill: "true" })}">production</badge>
          <badge class="${badge({ tone: "accent", style: "muted", pill: "true" })}">beta</badge>`,
    ),
    source: `<div class={ui({ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: tokens.spacing[2] })}>
          <badge class={badge({ tone: "primary", pill: "true" })}>production</badge>
          <badge class={badge({ tone: "accent", style: "muted", pill: "true" })}>beta</badge>
        </div>`,
  },
];
