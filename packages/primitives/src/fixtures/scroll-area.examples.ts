import { scrollArea } from "@spinjs/primitives";
import { cx, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";
/**
 * ScrollArea examples — the markup a consumer writes, beside the rule
 * that styles it.
 *
 * The class carries the scroll behavior and the bar styling; the
 * consumer owns the size. Every class used here resolves against the
 * preset's own catalog; the self-resolution test fails the suite if an
 * example demonstrates what the package cannot do.
 */

import type { ClassDoc, FixtureExample } from "./example.ts";

export const SCROLL_AREA_CLASSES: readonly ClassDoc[] = [
  {
    name: "scrollArea({})",
    kind: "Base",
    description: "Thin token-sized scrollbar over automatic overflow",
  },
  {
    name: 'axis: "horizontal"',
    kind: "Variant",
    description: "Keep wide content such as a data table scrollable without widening the page",
  },
];

export type ScrollAreaExample = FixtureExample;

export const scrollAreaFixtureNote =
  "A scroll container whose bar spends the scrollbar tokens instead of the platform default. Size and borders are the consumer's via ui().";

const rows = [
  "08:11 — Build queued",
  "08:12 — Assets compiled",
  "08:14 — Migrations applied",
  "08:15 — Canary receiving traffic",
  "08:17 — Health checks passed",
  "08:20 — Release live",
].map((line) => `<p>${line}</p>`).join("\n  ");

const stages = ["Preview", "Integration", "Staging", "Production"]
  .map((name) => `<li>${name}</li>`).join("\n    ");

export const SCROLL_AREA_EXAMPLES: readonly ScrollAreaExample[] = [
  {
    name: "Vertical scroll",
    html: `<div class="${cx(scrollArea({}), ui({ height: tokens.spacing[24], paddingInline: tokens.spacing[3] }))}" role="region" aria-label="Release activity" tabindex="0">
  ${rows}
</div>`,
    source: `<div class={cx(scrollArea({}), ui({ height: tokens.spacing[24], paddingInline: tokens.spacing[3] }))} role="region" aria-label="Release activity" tabindex="0">
  ${rows}
</div>`,
  },
  {
    name: "Horizontal scroll",
    html: `<div class="${cx(scrollArea({ axis: "horizontal" }), ui({ width: tokens.spacing[56] }))}" role="region" aria-label="Deployment environments" tabindex="0">
  <ol class="${ui({ display: "flex", justifyContent: "between", gap: tokens.spacing[4], minWidth: tokens.spacing[64], padding: tokens.spacing[3], textStyle: "label" })}">
    ${stages}
  </ol>
</div>`,
    source: `<div class={cx(scrollArea({ axis: "horizontal" }), ui({ width: tokens.spacing[56] }))} role="region" aria-label="Deployment environments" tabindex="0">
  <ol class={ui({ display: "flex", justifyContent: "between", gap: tokens.spacing[4], minWidth: tokens.spacing[64], padding: tokens.spacing[3], textStyle: "label" })}>
    ${stages}
  </ol>
</div>`,
  },
];
