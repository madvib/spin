import { badge, hr } from "@spinjs/primitives";
import { ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";
/**
 * Hr examples — the markup a consumer writes, beside the rule that
 * styles it.
 *
 * A divider is a bare `<hr>>`: one tag and no class, drawn from the theme's
 * border tokens and spaced by the scale. The rule keeps the same room above
 * and below, so it sits between blocks instead of hugging the one before
 * it, and it spans its container — so the examples bound that container to a
 * text column rather than letting the rule run the width of the page. Two
 * variants give the divider its range: `style: "vertical"` turns the same
 * rule on its side for a row of items, and `style: "dashed"` keeps the line
 * but breaks it, which reads as continuation where the solid rule reads as
 * a stop. Every class used here resolves against the preset's own catalog;
 * the self-resolution test fails the suite if an example demonstrates what
 * the package cannot do.
 */
import type { ClassDoc, FixtureExample } from "./example.ts";

export type HrExample = FixtureExample;

export const hrFixtureNote =
  "A bare `<hr>` drawn from the theme's border token, with equal room above and below. Bound its container and it spans that, not the page. `style: \"vertical\"` turns the rule on its side; `style: \"dashed\"` breaks it.";

export const HR_CLASSES: readonly ClassDoc[] = [
  {
    name: "hr({})",
    kind: "Base",
    description: "Rule between blocks; the spacing scale above and below, the theme's border on the block-start edge",
  },
  {
    name: 'style: "vertical"',
    kind: "Variant",
    description: "Turns the rule on its side for a row of items; length from the spacing scale",
  },
  {
    name: 'style: "dashed"',
    kind: "Variant",
    description: "Breaks the line; reads as continuation where the solid rule reads as a stop",
  },
];

export const HR_EXAMPLES: readonly HrExample[] = [
  {
    name: "Between paragraphs",
    html: `<div class="${ui({ width: "full", maxWidth: tokens.breakpoint.sm })}">
  <p class="${ui({ textStyle: "body" })}">The rollout is paused at 10% of traffic.</p>
  <hr class="${hr({})}">
  <p class="${ui({ textStyle: "body" })}">The on-call engineer was notified 90 seconds later.</p>
</div>`,
    source: `<div class={ui({ width: "full", maxWidth: tokens.breakpoint.sm })}>
  <p class={ui({ textStyle: "body" })}>The rollout is paused at 10% of traffic.</p>
  <hr class={hr({})}>
  <p class={ui({ textStyle: "body" })}>The on-call engineer was notified 90 seconds later.</p>
</div>`,
  },
  {
    name: "Between sections",
    html: `<article class="${ui({ width: "full", maxWidth: tokens.breakpoint.sm })}">
  <h2 class="${ui({ textStyle: "title" })}">Rollout</h2>
  <p class="${ui({ textStyle: "body" })}">Ten per cent of traffic is on v4.12.0 in eu-west-1.</p>
  <hr class="${hr({ style: "dashed" })}">
  <h2 class="${ui({ textStyle: "title" })}">Rollback</h2>
  <p class="${ui({ textStyle: "body" })}>A rollback returns every instance to v4.11.2 in under two minutes.</p>
</article>`,
    source: `<article class={ui({ width: "full", maxWidth: tokens.breakpoint.sm })}>
  <h2 class={ui({ textStyle: "title" })}>Rollout</h2>
  <p class={ui({ textStyle: "body" })}>Ten per cent of traffic is on v4.12.0 in eu-west-1.</p>
  <hr class={hr({ style: "dashed" })}>
  <h2 class={ui({ textStyle: "title" })}>Rollback</h2>
  <p class={ui({ textStyle: "body" })}>A rollback returns every instance to v4.11.2 in under two minutes.</p>
</article>`,
  },
  {
    name: "Status row",
    html: `<div class="${ui({ display: "flex", flexWrap: "wrap", width: "full", maxWidth: tokens.spacing[64], alignItems: "center" })}">
  <badge class="${badge({ tone: "success" })}">live</badge>
  <hr class="${hr({ style: "vertical" })}">
  <span>production</span>
  <hr class="${hr({ style: "vertical" })}">
  <span class="${ui({ display: "inline-flex", alignItems: "center", gap: tokens.spacing[2] })}">
    <badge class="${badge({ tone: "warning" })}">canary</badge>
    <span>staging</span>
  </span>
</div>`,
    source: `<div class={ui({ display: "flex", flexWrap: "wrap", width: "full", maxWidth: tokens.spacing[64], alignItems: "center" })}>
  <badge class={badge({ tone: "success" })}>live</badge>
  <hr class={hr({ style: "vertical" })}>
  <span>production</span>
  <hr class={hr({ style: "vertical" })}>
  <span class={ui({ display: "inline-flex", alignItems: "center", gap: tokens.spacing[2] })}>
    <badge class={badge({ tone: "warning" })}>canary</badge>
    <span>staging</span>
  </span>
</div>`,
  },
];
