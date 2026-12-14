import { panel, stat } from "@spinjs/primitives";
import { ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";
/**
 * Stat examples — the markup a consumer writes, beside the rule that styles
 * it.
 *
 * A stat is a metric with its context: a muted title over the figure, then
 * a meta line carrying the movement and the window it is measured against —
 * a `delta` toned by what the change means (a falling error rate is good,
 * so its delta is success-toned even though the sign is negative) beside a
 * `desc` naming the comparison ("vs previous 24 hours"). A row of stats
 * lays them out as equal columns that wrap, so figures in a grid stay
 * comparable. There is no `stat` tag; the class-entry parts are the opt-in.
 * Every class used here resolves against the preset's own catalog; the
 * self-resolution test fails the suite if an example demonstrates what the
 * package cannot do.
 */
import type { ClassDoc, FixtureExample } from "./example.ts";

export type StatExample = FixtureExample;

export const statFixtureNote =
  "A metric with context: title, figure, then a delta line — the signed change toned by meaning, beside the window it is measured against. A row of stats is equal columns that wrap.";

export const STAT_CLASSES: readonly ClassDoc[] = [
  {
    name: "stat({}).root",
    kind: "Base",
    description: "Metric container; title, value and meta line stacked tight",
  },
  {
    name: "stat().row",
    kind: "Slot",
    description: "Equal-basis columns that wrap; figures stay comparable at any width",
  },
  {
    name: "stat().title",
    kind: "Slot",
    description: "Label above the figure; small muted semibold",
  },
  {
    name: "stat().value",
    kind: "Slot",
    description: "The figure itself; title type in tabular numerals",
  },
  {
    name: "stat().delta",
    kind: "Slot",
    description: "Signed change on the meta line, toned by meaning; plain ink, never a pill",
  },
  {
    name: 'stat({ tone: "success" | "danger" | "warning" | "neutral" }).delta',
    kind: "Variant",
    description: "Tone the movement by whether it is good news, not by its sign",
  },
  {
    name: "stat().desc",
    kind: "Slot",
    description: "Comparison window beside the delta; small muted supporting line",
  },
];

const meta = (deltaClass: string, delta: string, window: string): string =>
  `<div class="${ui({ display: "flex", alignItems: "baseline", flexWrap: "wrap", gap: tokens.spacing[2] })}">
            <span class="${deltaClass}">${delta}</span>
            <span class="${stat().desc}">${window}</span>
          </div>`;
const metaSource = (deltaCall: string, delta: string, window: string): string =>
  `<div class={ui({ display: "flex", alignItems: "baseline", flexWrap: "wrap", gap: tokens.spacing[2] })}>
            <span class={${deltaCall}}>${delta}</span>
            <span class={stat().desc}>${window}</span>
          </div>`;

export const STAT_EXAMPLES: readonly StatExample[] = [
  {
    name: "Stat · title, value, description",
    html: `        <div class="${ui({ width: "full", maxWidth: tokens.spacing[56] })}">
          <div class="${stat().root}">
            <div class="${stat().title}">Error rate</div>
            <div class="${stat().value}">0.42%</div>
            ${meta(stat({ tone: "success" }).delta, "-0.11%", "vs previous 24 hours")}
          </div>
        </div>`,
    source: `        <div class={ui({ width: "full", maxWidth: tokens.spacing[56] })}>
          <div class={stat().root}>
            <div class={stat().title}>Error rate</div>
            <div class={stat().value}>0.42%</div>
            ${metaSource('stat({ tone: "success" }).delta', "-0.11%", "vs previous 24 hours")}
          </div>
        </div>`,
  },
  {
    name: "Stat · three in a row",
    html: `        <div class="${ui({ width: "full", maxWidth: tokens.breakpoint.sm })}">
          <div class="${stat().row}">
            <div class="${stat().root}">
              <div class="${stat().title}">p95 latency</div>
              <div class="${stat().value}">214 ms</div>
              ${meta(stat({ tone: "success" }).delta, "-18 ms", "vs previous 7 days")}
            </div>
            <div class="${stat().root}">
              <div class="${stat().title}">Deploys</div>
              <div class="${stat().value}">38</div>
              ${meta(stat({ tone: "neutral" }).delta, "+6", "vs previous 7 days")}
            </div>
            <div class="${stat().root}">
              <div class="${stat().title}">Failed checks</div>
              <div class="${stat().value}">3</div>
              ${meta(stat({ tone: "danger" }).delta, "+1", "vs previous 7 days")}
            </div>
          </div>
        </div>`,
    source: `        <div class={ui({ width: "full", maxWidth: tokens.breakpoint.sm })}>
          <div class={stat().row}>
            <div class={stat().root}>
              <div class={stat().title}>p95 latency</div>
              <div class={stat().value}>214 ms</div>
              ${metaSource('stat({ tone: "success" }).delta', "-18 ms", "vs previous 7 days")}
            </div>
            <div class={stat().root}>
              <div class={stat().title}>Deploys</div>
              <div class={stat().value}>38</div>
              ${metaSource('stat({ tone: "neutral" }).delta', "+6", "vs previous 7 days")}
            </div>
            <div class={stat().root}>
              <div class={stat().title}>Failed checks</div>
              <div class={stat().value}>3</div>
              ${metaSource('stat({ tone: "danger" }).delta', "+1", "vs previous 7 days")}
            </div>
          </div>
        </div>`,
  },
  {
    name: "Stat · with a delta",
    html: `        <div class="${ui({ width: "full", maxWidth: tokens.spacing[56] })}">
          <div class="${stat().root}">
            <div class="${stat().title}">Uptime</div>
            <div class="${stat().value}">99.98%</div>
            ${meta(stat({ tone: "success" }).delta, "+0.02%", "vs previous week")}
          </div>
        </div>`,
    source: `        <div class={ui({ width: "full", maxWidth: tokens.spacing[56] })}>
          <div class={stat().root}>
            <div class={stat().title}>Uptime</div>
            <div class={stat().value}>99.98%</div>
            ${metaSource('stat({ tone: "success" }).delta', "+0.02%", "vs previous week")}
          </div>
        </div>`,
  },
  {
    name: "Stat · in a panel",
    html: `        <div class="${ui({ width: "full", maxWidth: tokens.spacing[64] })}">
          <div class="${panel().root}">
            <div class="${stat().root}">
              <div class="${stat().title}">Deploy lead time</div>
              <div class="${stat().value}">14m 32s</div>
              ${meta(stat({ tone: "success" }).delta, "-2m 10s", "vs previous week")}
            </div>
          </div>
        </div>`,
    source: `        <div class={ui({ width: "full", maxWidth: tokens.spacing[64] })}>
          <div class={panel().root}>
            <div class={stat().root}>
              <div class={stat().title}>Deploy lead time</div>
              <div class={stat().value}>14m 32s</div>
              ${metaSource('stat({ tone: "success" }).delta', "-2m 10s", "vs previous week")}
            </div>
          </div>
        </div>`,
  },
  {
    name: "Stat · warning delta",
    html: `        <div class="${ui({ width: "full", maxWidth: tokens.spacing[56] })}">
          <div class="${stat().root}">
            <div class="${stat().title}">Churn</div>
            <div class="${stat().value}">2.4%</div>
            ${meta(stat({ tone: "warning" }).delta, "+0.3%", "vs previous week")}
          </div>
        </div>`,
    source: `        <div class={ui({ width: "full", maxWidth: tokens.spacing[56] })}>
          <div class={stat().root}>
            <div class={stat().title}>Churn</div>
            <div class={stat().value}>2.4%</div>
            ${metaSource('stat({ tone: "warning" }).delta', "+0.3%", "vs previous week")}
          </div>
        </div>`,
  },
];
