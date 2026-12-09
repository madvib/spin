import { badge, hr } from "@spinjs/primitives";
import { ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";
/**
 * Hr examples — the markup a consumer writes, beside the rule that
 * styles it.
 *
 * A divider is a bare `<hr>>`: one tag and no class, drawn from the theme's
 * border tokens and spaced by the scale. It sits between blocks — paragraphs,
 * sections, groups of items — and takes its weight from the theme rather than
 * a heavy default. Two variants give the divider its range: `divider-vertical`
 * turns the same rule on its side for a row of items, and `divider-dashed`
 * keeps the line but breaks it, which reads as continuation where the solid
 * rule reads as a stop. Every class used here resolves against the preset's
 * own catalog; the self-resolution test fails the suite if an example
 * demonstrates what the package cannot do.
 */
import type { ClassDoc } from "./example.ts";

export interface HrExample {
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

export const hrFixtureNote =
  "A bare `<hr>` drawn from the theme's border token — thicken the borders and the divider thickens with them. `divider-vertical` turns the rule on its side; `divider-dashed` breaks it.";

export const HR_CLASSES: readonly ClassDoc[] = [
  {
    name: "hr({})",
    kind: "Base",
    description: "Rule between blocks; zero height with the theme's border on the block-start edge",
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
    html: `<div class="${ui({ width: "full" })}">
  <p class="${ui({ textStyle: "body" })}">The rollout is paused at 10% of traffic.</p>
  <hr class="${hr({})}">
  <p class="${ui({ textStyle: "body" })}">The on-call engineer was notified 90 seconds later.</p>
</div>`,
    source: `<div class={ui({ width: "full" })}>
  <p class={ui({ textStyle: "body" })}>The rollout is paused at 10% of traffic.</p>
  <hr class={hr({})}>
  <p class={ui({ textStyle: "body" })}>The on-call engineer was notified 90 seconds later.</p>
</div>`,
  },
  {
    name: "Between sections",
    html: `<article class="${ui({ width: "full" })}">
  <h2 class="${ui({ textStyle: "title" })}">Rollout</h2>
  <p class="${ui({ textStyle: "body" })}">Ten per cent of traffic is on v4.12.0 in eu-west-1.</p>
  <hr class="${hr({ style: "dashed" })}">
  <h2 class="${ui({ textStyle: "title" })}">Rollback</h2>
  <p class="${ui({ textStyle: "body" })}">A rollback returns every instance to v4.11.2 in under two minutes.</p>
</article>`,
    source: `<article class={ui({ width: "full" })}>
  <h2 class={ui({ textStyle: "title" })}>Rollout</h2>
  <p class={ui({ textStyle: "body" })}>Ten per cent of traffic is on v4.12.0 in eu-west-1.</p>
  <hr class={hr({ style: "dashed" })}>
  <h2 class={ui({ textStyle: "title" })}>Rollback</h2>
  <p class={ui({ textStyle: "body" })}>A rollback returns every instance to v4.11.2 in under two minutes.</p>
</article>`,
  },
  {
    name: "Status row",
    html: `<div class="${ui({ display: "flex", alignItems: "center" })}">
  <badge class="${badge({ tone: "success" })}">live</badge>
  <hr class="${hr({ style: "vertical" })}">
  <span>production</span>
  <hr class="${hr({ style: "vertical" })}">
  <span class="${ui({ display: "inline-flex", alignItems: "center", gap: tokens.spacing[2] })}">
    <badge class="${badge({ tone: "warning" })}">canary</badge>
    <span>staging</span>
  </span>
</div>`,
    source: `<div class={ui({ display: "flex", alignItems: "center" })}>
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
