import { scrollArea, table } from "@spinjs/primitives";
import { cx, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";
/**
 * Table examples — the markup a consumer writes, beside the rule that
 * styles it.
 *
 * The `table()` call carries the base on a `<table>` element: it fits its
 * container instead of demanding a scrollport, figures right-align on the
 * digit when the author marks the column `data-align="end"`, and cells are
 * separated by a rule rather than boxed. The header row is a semibold label
 * over a strong rule — no tinted fill — and it sticks only inside a bounded
 * scroller, whose title stays outside the scrollport so the bar never runs
 * through it. `striped` and `wrap` are the two variants: no element
 * expresses "every other row", and no element says "this table carries
 * sentences". Every class used here resolves against the preset's own
 * catalog; the self-resolution test fails the suite if an example
 * demonstrates what the package cannot do.
 */
import type { ClassDoc, FixtureExample } from "./example.ts";

export type TableExample = FixtureExample;

export const tableFixtureNote =
  "A document, not a spreadsheet: the table fits its container, numeric columns right-align with `data-align=\"end\"`, and the header is a label over a strong rule. Scroll only when a pinned column needs it. `striped` stripes rows, `wrap` wraps prose cells.";
export const TABLE_CLASSES: readonly ClassDoc[] = [
  {
    name: "table({})",
    kind: "Base",
    description: "Full-width table that fits its container; cells wrap instead of forcing horizontal scroll",
  },
  {
    name: "<caption>",
    kind: "Element",
    description: "Table title; small semibold ink above the header row",
  },
  {
    name: "<th>",
    kind: "Element",
    description: "Header cell; muted semibold label over a strong rule, sticky inside a bounded scroller",
  },
  {
    name: 'th[scope="row"]',
    kind: "Element",
    description: "Row header; emphasized ink at body size, never sticky or tinted",
  },
  {
    name: 'data-align="end"',
    kind: "Element",
    description: "Right-align a column on one line (figures); the column that can push a narrow table into its scroller",
  },
  {
    name: 'striped: "true"',
    kind: "Variant",
    description: "Zebra fill on every other body row for long tables",
  },
  {
    name: 'wrap: "true"',
    kind: "Variant",
    description: "Fixed layout; cells re-wrap and top-align, for reference tables that carry sentences",
  },
  {
    name: 'bordered: "true"',
    kind: "Variant",
    description: "Outer rule plus a rule between columns",
  },
  {
    name: 'density: "compact" | "spacious"',
    kind: "Variant",
    description: "Cell padding steps: tighter rows, or airier ones",
  },
];

const up = (label: string): string =>
  `<span class="${ui({ color: tokens.color.semantic.success })}">${label}</span>`;
const down = (label: string): string =>
  `<span class="${ui({ color: tokens.color.semantic.error })}">${label}</span>`;
const upSource = (label: string): string =>
  `<span class={ui({ color: tokens.color.semantic.success })}>${label}</span>`;
const downSource = (label: string): string =>
  `<span class={ui({ color: tokens.color.semantic.error })}>${label}</span>`;

export const TABLE_EXAMPLES: readonly TableExample[] = [
  {
    name: "Figures align",
    html: `<div class="${ui({ width: "full", maxWidth: tokens.breakpoint.sm })}"><div class="${scrollArea({ axis: "horizontal" })}"><table class="${table({})}">
          <caption id="deploy-table-caption">Deploys by service, last 7 days</caption>
          <thead>
            <tr>
              <th scope="col">Service</th>
              <th scope="col" data-align="end">Deploys</th>
              <th scope="col" data-align="end">p95 (ms)</th>
              <th scope="col" data-align="end">Change</th>
            </tr>
          </thead>
          <tbody>
            <tr><th scope="row">checkout-api</th><td data-align="end">128</td><td data-align="end">214</td><td data-align="end">${up("+12%")}</td></tr>
            <tr><th scope="row">payments-worker</th><td data-align="end">96</td><td data-align="end">198</td><td data-align="end">${up("+4%")}</td></tr>
            <tr><th scope="row">search-indexer</th><td data-align="end">61</td><td data-align="end">176</td><td data-align="end">${down("-3%")}</td></tr>
            <tr><th scope="row">webhooks-relay</th><td data-align="end">24</td><td data-align="end">203</td><td data-align="end">${up("+21%")}</td></tr>
          </tbody>
        </table></div></div>`,
    source: `<div class={ui({ width: "full", maxWidth: tokens.breakpoint.sm })}><div class={scrollArea({ axis: "horizontal" })}><table class={table({})}>
  <caption id="deploy-table-caption">Deploys by service, last 7 days</caption>
  <thead>
    <tr>
      <th scope="col">Service</th>
      <th scope="col" data-align="end">Deploys</th>
      <th scope="col" data-align="end">p95 (ms)</th>
      <th scope="col" data-align="end">Change</th>
    </tr>
  </thead>
  <tbody>
    <tr><th scope="row">checkout-api</th><td data-align="end">128</td><td data-align="end">214</td><td data-align="end">${upSource("+12%")}</td></tr>
    <tr><th scope="row">payments-worker</th><td data-align="end">96</td><td data-align="end">198</td><td data-align="end">${upSource("+4%")}</td></tr>
    <tr><th scope="row">search-indexer</th><td data-align="end">61</td><td data-align="end">176</td><td data-align="end">${downSource("-3%")}</td></tr>
    <tr><th scope="row">webhooks-relay</th><td data-align="end">24</td><td data-align="end">203</td><td data-align="end">${upSource("+21%")}</td></tr>
  </tbody>
</table></div></div>`,
  },
  {
    name: "A sticky header in a scroller",
    html: `<div class="${ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[2], width: "full", maxWidth: tokens.breakpoint.sm })}">
          <div id="deployment-timings-title" class="${ui({ textStyle: "subtitle-emphasized" })}">Deployment timings</div>
          <div class="${cx(scrollArea({ axis: "horizontal" }), ui({ maxHeight: tokens.spacing[40] }))}" role="region" aria-labelledby="deployment-timings-title" tabindex="0">
            <table class="${table({})}">
              <thead>
                <tr><th scope="col">Stage</th><th scope="col" data-align="end">ms</th></tr>
              </thead>
              <tbody>
                <tr><td>build</td><td data-align="end">18</td></tr>
                <tr><td>test</td><td data-align="end">42</td></tr>
                <tr><td>push</td><td data-align="end">7</td></tr>
                <tr><td>canary</td><td data-align="end">12</td></tr>
                <tr><td>promote</td><td data-align="end">3</td></tr>
                <tr><td>verify</td><td data-align="end">9</td></tr>
                <tr><td>notify</td><td data-align="end">1</td></tr>
              </tbody>
            </table>
          </div>
        </div>`,
    source: `<div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[2], width: "full", maxWidth: tokens.breakpoint.sm })}>
  <div id="deployment-timings-title" class={ui({ textStyle: "subtitle-emphasized" })}>Deployment timings</div>
  <div class={cx(scrollArea({ axis: "horizontal" }), ui({ maxHeight: tokens.spacing[40] }))} role="region" aria-labelledby="deployment-timings-title" tabindex="0">
    <table class={table({})}>
      <thead>
        <tr><th scope="col">Stage</th><th scope="col" data-align="end">ms</th></tr>
      </thead>
      <tbody>
        <tr><td>build</td><td data-align="end">18</td></tr>
        <tr><td>test</td><td data-align="end">42</td></tr>
        <tr><td>push</td><td data-align="end">7</td></tr>
        <tr><td>canary</td><td data-align="end">12</td></tr>
        <tr><td>promote</td><td data-align="end">3</td></tr>
        <tr><td>verify</td><td data-align="end">9</td></tr>
        <tr><td>notify</td><td data-align="end">1</td></tr>
      </tbody>
    </table>
  </div>
</div>`,
  },
  {
    name: "Striped rows",
    html: `<div class="${ui({ width: "full", maxWidth: tokens.breakpoint.sm })}"><table class="${table({ striped: "true" })}">
          <caption id="striped-table-caption">Deploys by service, last 7 days</caption>
          <thead>
            <tr><th scope="col">Service</th><th scope="col" data-align="end">Deploys</th><th scope="col" data-align="end">Change</th></tr>
          </thead>
          <tbody>
            <tr><th scope="row">checkout-api</th><td data-align="end">128</td><td data-align="end">${up("+12%")}</td></tr>
            <tr><th scope="row">payments-worker</th><td data-align="end">96</td><td data-align="end">${up("+4%")}</td></tr>
            <tr><th scope="row">search-indexer</th><td data-align="end">61</td><td data-align="end">${down("-3%")}</td></tr>
            <tr><th scope="row">webhooks-relay</th><td data-align="end">24</td><td data-align="end">${up("+21%")}</td></tr>
          </tbody>
        </table></div>`,
    source: `<div class={ui({ width: "full", maxWidth: tokens.breakpoint.sm })}><table class={table({ striped: "true" })}>
  <caption id="striped-table-caption">Deploys by service, last 7 days</caption>
  <thead>
    <tr><th scope="col">Service</th><th scope="col" data-align="end">Deploys</th><th scope="col" data-align="end">Change</th></tr>
  </thead>
  <tbody>
    <tr><th scope="row">checkout-api</th><td data-align="end">128</td><td data-align="end">${upSource("+12%")}</td></tr>
    <tr><th scope="row">payments-worker</th><td data-align="end">96</td><td data-align="end">${upSource("+4%")}</td></tr>
    <tr><th scope="row">search-indexer</th><td data-align="end">61</td><td data-align="end">${downSource("-3%")}</td></tr>
    <tr><th scope="row">webhooks-relay</th><td data-align="end">24</td><td data-align="end">${upSource("+21%")}</td></tr>
  </tbody>
</table></div>`,
  },
  {
    name: "Wrapping prose cells",
    html: `<div class="${ui({ width: "full", maxWidth: tokens.breakpoint.sm })}"><table class="${table({ wrap: "true" })}">
          <caption>Command reference</caption>
          <thead>
            <tr><th scope="col">Command</th><th scope="col">What it does</th></tr>
          </thead>
          <tbody>
            <tr><td><code class="${ui({ textStyle: "code" })}">spin init</code></td><td>Makes a project: detects the bundler, writes the first theme, and wires the plugin into the bundler config.</td></tr>
            <tr><td><code class="${ui({ textStyle: "code" })}">spin studio</code></td><td>Opens the standalone theme editor: the API at <code class="${ui({ textStyle: "code" })}">/rpc</code> and the Studio at <code class="${ui({ textStyle: "code" })}">/studio/</code>.</td></tr>
          </tbody>
        </table></div>`,
    source: `<div class={ui({ width: "full", maxWidth: tokens.breakpoint.sm })}><table class={table({ wrap: "true" })}>
  <caption>Command reference</caption>
  <thead>
    <tr><th scope="col">Command</th><th scope="col">What it does</th></tr>
  </thead>
  <tbody>
    <tr><td><code class={ui({ textStyle: "code" })}>spin init</code></td><td>Makes a project: detects the bundler, writes the first theme, and wires the plugin into the bundler config.</td></tr>
    <tr><td><code class={ui({ textStyle: "code" })}>spin studio</code></td><td>Opens the standalone theme editor: the API at <code class={ui({ textStyle: "code" })}">/rpc</code> and the Studio at <code class={ui({ textStyle: "code" })}">/studio/</code>.</td></tr>
  </tbody>
</table></div>`,
  },
];
