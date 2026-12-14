/**
 * Every design language side by side: one held-still screen per theme and
 * mode. A column scopes the theme stylesheet's own `data-theme`/`data-mode`
 * selectors to itself, so the same rules read there as on the document.
 */

import { For, Show } from "solid-js";
import { neg, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "minimal-ui/tokens";
import { alert, badge, button, card, checkbox, field, progress, scrollArea, stat, switchInput, table } from "minimal-ui/primitives";
import { renderingsFor, themeIsServed, THEMES } from "./themes.ts";

// One markup, rendered in every column. The table sits in a scroller: a
// table is never narrower than its content, so a wide one scrolls instead
// of crushing its columns.

const SCREEN_MARKUP = `<div class="${ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[4] })}">
<article class="${card().root}">
  <div class="${card().header}">
    <div>
      <h3 class="${card().title}">checkout-api</h3>
      <p class="${card().description}">12 instances across 3 regions</p>
    </div>
    <div class="${card().action}"><badge class="${badge({ tone: "success" })}">healthy</badge></div>
  </div>
  <div class="${card().content}">
    <p class="${ui({ textStyle: "body" })}">Running v4.12.0 since 09:14 UTC.</p>
  </div>
  <div class="${card().footer}">
    <button class="${button({})}">Deploy</button>
    <button class="${button({ tone: "ghost" })}">Roll back</button>
  </div>
</article>
<form class="${ui({ display: "flex", flexDirection: "column", alignItems: "start", gap: tokens.spacing[2] })}">
  <label class="${ui({ textStyle: "label" })}"><input type="text" value="checkout-api" class="${field({})}" /><span>Service name</span></label>
  <label class="${ui({ textStyle: "label" })}"><input type="checkbox" checked class="${checkbox({})}"><span>Auto-drain traffic</span></label>
  <label class="${ui({ textStyle: "label" })}"><input type="checkbox" role="switch" checked class="${switchInput({})}"><span>Canary gate</span></label>
  <button class="${button({})}">Deploy</button>
</form>
<progress value="68" max="100" class="${progress({})}">68%</progress>
<div class="${stat().row}">
  <div class="${stat().root}">
    <div class="${stat().title}">Errors</div>
    <div class="${stat().value}">0.42%</div>
    <div class="${stat().desc}">24 hours</div>
  </div>
  <div class="${stat().root}">
    <div class="${stat().title}">p95</div>
    <div class="${stat().value}">214</div>
    <div class="${stat().desc}">24 hours</div>
  </div>
  <div class="${stat().root}">
    <div class="${stat().title}">Deploys</div>
    <div class="${stat().value}">38</div>
    <div class="${stat().desc}">7 days</div>
  </div>
</div>
<div class="${scrollArea({ axis: "horizontal" })}" role="region" aria-label="Deploys by service, last 7 days" tabindex="0">
  <table class="${table({ striped: "true" })}">
    <caption>Deploys by service, last 7 days</caption>
    <thead>
      <tr>
        <th scope="col">Service</th>
        <th scope="col">Deploys</th>
        <th scope="col" data-align="end">p95</th>
      </tr>
    </thead>
    <tbody>
      <tr><td>checkout-api</td><td>128</td><td>214</td></tr>
      <tr><td>payments</td><td>96</td><td>198</td></tr>
      <tr><td>search</td><td>61</td><td>176</td></tr>
    </tbody>
  </table>
</div>
<div role="status" class="${alert({ tone: "accent" }).root}">
  <div class="${alert({}).body}">
    <strong class="${alert({}).title}">Deploy #4821 is running</strong>
    <p class="${alert({}).description}">Ten per cent of traffic is on v4.12.0 in eu-west-1.</p>
  </div>
</div>
<div class="${ui({ display: "flex", flexWrap: "wrap", alignItems: "center", gap: tokens.spacing[2] })}">
  <badge class="${badge({ tone: "primary" })}">production</badge>
  <badge class="${badge({ tone: "accent" })}">beta</badge>
  <badge class="${badge({ tone: "success" })}">passing</badge>
  <badge class="${badge({ tone: "warning" })}">degraded</badge>
</div>
<p class="${ui({ textStyle: "body" })}>A rollback sends every instance back to the previous release. It takes under two minutes, and it keeps the failed release in the history.</p>
</div>`;

// Page chrome wears the app's own theme, so only the screens differ.

const PAGE_HEAD = ui({ marginBottom: tokens.spacing[8], display: "flex", alignItems: "start", justifyContent: "between", gap: tokens.spacing[4] });
const KIND = ui({ textStyle: "code", color: tokens.color.text_muted });
const BADGE = ui({ flexShrink: 0, borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, paddingInline: tokens.spacing[2], paddingBlock: tokens.spacing[1], textStyle: "code", color: tokens.color.text_muted });
const LEAD = ui({ marginBottom: tokens.spacing[8], maxWidth: tokens.breakpoint.md, color: tokens.color.text_muted });

// Steps on the viewport, not the page: the rail takes a fixed bite out of
// every width beside it.
const GRID = ui({ marginInline: { base: 0, md: neg(tokens.spacing[8]) }, display: "grid", gridTemplateColumns: { base: 1, md: 2, xl: 4 }, alignItems: "start", gap: tokens.spacing[2] });

/** One theme's column: the name, and the renderings under it. */
const COLUMN = ui({ display: "flex", minWidth: 0, flexDirection: "column", gap: tokens.spacing[2] });
const THEME_NAME = ui({ margin: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", textStyle: "body-emphasized" });
const RENDERING = ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[1] });

// The surface is the column theme's own; unpainted text inherits its ink.
const SCREEN = ui({ borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface, padding: tokens.spacing[2] });

/** What a column says when its theme never reached the page. */
const NOT_RENDERED = ui({ borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "dashed", borderColor: tokens.color.border, backgroundColor: tokens.color.surface, padding: tokens.spacing[2], color: tokens.color.text_muted });

// A theme with no rendered block says so in its column rather than silently
// showing the app's theme.
function ThemeColumn(props: { name: string }) {
  const renderings = () => renderingsFor(props.name);
  const served = () => themeIsServed(props.name);
  return (
    <section class={COLUMN}>
      <h3 class={THEME_NAME}>{props.name}</h3>
      <Show
        when={served()}
        fallback={
          <p class={NOT_RENDERED}>
            This theme did not render: the page carries no tokens for it.
          </p>
        }
      >
        <For each={renderings()}>
          {(rendering) => (
            <div class={RENDERING}>
              <span class={KIND}>{rendering.label}</span>
              <div
                class={SCREEN}
                data-theme={props.name}
                data-mode={rendering.mode}
                innerHTML={SCREEN_MARKUP}
              />
            </div>
          )}
        </For>
      </Show>
    </section>
  );
}

/** The same screen in every theme, side by side. */
export function MontagePage() {
  const renderings = THEMES.reduce(
    (sum, name) => sum + renderingsFor(name).length,
    0,
  );
  return (
    <>
      <header class={PAGE_HEAD}>
        <div>
          <h2 class={ui({ textStyle: "title" })}>Themes</h2>
          <div class={KIND}>
            spin reference · {THEMES.length} themes · {renderings} renderings
          </div>
        </div>
        <span class={BADGE}>{THEMES.length} themes</span>
      </header>
      <p class={LEAD}>
        Every design language, side by side: one screen in each, the same words at
        the same sizes, so the themes can be compared rather than admired one at
        a time. A theme that serves a dark mode shows both of its renderings.
      </p>
      <div class={GRID}>
        <For each={THEMES}>
          {(name) => <ThemeColumn name={name} />}
        </For>
      </div>
    </>
  );
}
