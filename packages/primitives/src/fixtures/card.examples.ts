import { badge, button, card } from "@spinjs/primitives";
import { icon, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";
/**
 * Card examples — the markup a consumer writes, beside the rule that
 * styles it.
 *
 * A bare `<card>>` carries the base; sizes are classes on the tag. There is
 * no `card` class and never was one — the tag is the opt-in. Seven parts,
 * each its own tag: header, title, description, action, content, footer,
 * figure. Every class used here resolves against the preset's own catalog;
 * the self-resolution test fails the suite if an example demonstrates what
 * the package cannot do.
 */

import type { ClassDoc } from "./example.ts";
import { sample } from "./sample-copy.ts";

export const CARD_CLASSES: readonly ClassDoc[] = [
  {
    name: "card({}).root",
    kind: "Base",
    description: "Raised surface that groups a topic",
  },
  {
    name: "card().header",
    kind: "Slot",
    description: "Top row holding title, description, and action",
  },
  {
    name: "card().title",
    kind: "Slot",
    description: "Name of what the card is about",
  },
  {
    name: "card().description",
    kind: "Slot",
    description: "One-line summary under the title",
  },
  {
    name: "card().action",
    kind: "Slot",
    description: "Control or state pinned to the header's end",
  },
  {
    name: "card().content",
    kind: "Slot",
    description: "Body of the card",
  },
  {
    name: "card().footer",
    kind: "Slot",
    description: "Action row along the bottom edge",
  },
  {
    name: "card().figure",
    kind: "Slot",
    description: "Media band across the top of the card",
  },
  {
    name: 'width: "narrow"',
    kind: "Variant",
    description: "Sidebar-width card (24rem)",
  },
  {
    name: 'width: "default"',
    kind: "Variant",
    description: "Standard-width card (32rem)",
  },
  {
    name: 'width: "wide"',
    kind: "Variant",
    description: "Main-column card (48rem)",
  },
  {
    name: 'ghost: "true"',
    kind: "Variant",
    description: "Drops the chrome; keeps the parts",
  },
  {
    name: 'interactive: "true"',
    kind: "Variant",
    description: "Emphasizes the border on hover and while an action has focus",
  },
];

export interface CardExample {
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

const row = (inner: string): string =>
  `<div class="${ui({ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: tokens.spacing[2] })}">
${inner}
        </div>`;

export const cardFixtureNote =
  "A surface with eight parts, each its own tag. Sizes are classes on the tag; `card-ghost` drops the chrome.";

export const CARD_EXAMPLES: readonly CardExample[] = [
  {
    name: "Every part",
    html: row(
      `          <card class="${card({ width: "narrow" }).root}">
            <card-header class="${card().header}">
              <card-title class="${card().title}">${sample.service.name}</card-title>
              <card-description class="${card().description}">${sample.service.instances} instances across ${sample.service.regions} regions</card-description>
              <card-action class="${card().action}"><badge class="${badge({ tone: "success" })}">${sample.service.status}</badge></card-action>
            </card-header>
            <card-content class="${card().content}">
              <p class="${ui({ textStyle: "body" })}">Running ${sample.service.version} since 09:14 UTC. p95 latency is
              214 ms and the error rate is 0.42%.</p>
            </card-content>
            <card-footer class="${card().footer}">
              <button class="${button({})}">${sample.actions.primary}</button><button class="${button({ tone: "ghost" })}">${sample.actions.secondary}</button>
            </card-footer>
          </card>`),
    source: `<div class={ui({ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: tokens.spacing[2] })}>
          <card class={card({ width: "narrow" }).root}>
            <card-header class={card().header}>
              <card-title class={card().title}>checkout-api</card-title>
              <card-description class={card().description}>12 instances across 3 regions</card-description>
              <card-action class={card().action}><badge class={badge({ tone: "success" })}>healthy</badge></card-action>
            </card-header>
            <card-content class={card().content}>
              <p class={ui({ textStyle: "body" })}>Running v4.12.0 since 09:14 UTC. p95 latency is
              214 ms and the error rate is 0.42%.</p>
            </card-content>
            <card-footer class={card().footer}>
              <button class={button({})}>Deploy</button><button class={button({ tone: "ghost" })}>Roll back</button>
            </card-footer>
          </card>
        </div>`,
  },
  {
    name: "Content only",
    html: row(
      `          <card class="${card({ width: "narrow" }).root}">
            <card-content class="${card().content}">
              <p class="${ui({ textStyle: "body" })}">${sample.article.paragraphs[0]}</p>
            </card-content>
          </card>`,
    ),
    source: `<div class={ui({ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: tokens.spacing[2] })}>
          <card class={card({ width: "narrow" }).root}>
            <card-content class={card().content}>
              <p class={ui({ textStyle: "body" })}>A release is promoted by traffic, not by a switch. Ten per cent goes to the new version first, and the share only grows while the health checks stay green.</p>
            </card-content>
          </card>
        </div>`,
  },
  {
    name: "Sizes",
    html: `<div class="${ui({ display: "flex", flexWrap: "wrap", alignItems: "center", gap: tokens.spacing[8] })}">
          <card class="${card({ width: "narrow" }).root}">
            <card-header class="${card().header}">
              <card-title class="${card().title}">Service</card-title>
              <card-description class="${card().description}">24rem wide</card-description>
            </card-header>
            <card-content class="${card().content}"><p class="${ui({ textStyle: "body" })}">A service card in a sidebar.</p></card-content>
          </card>
          <card class="${card({ width: "default" }).root}">
            <card-header class="${card().header}">
              <card-title class="${card().title}">Release</card-title>
              <card-description class="${card().description}">32rem wide</card-description>
            </card-header>
            <card-content class="${card().content}"><p class="${ui({ textStyle: "body" })}">A release card in the main column.</p></card-content>
          </card>
          <card class="${card({ width: "wide" }).root}">
            <card-header class="${card().header}">
              <card-title class="${card().title}">Deploy</card-title>
              <card-description class="${card().description}">48rem wide</card-description>
            </card-header>
            <card-content class="${card().content}"><p class="${ui({ textStyle: "body" })}">A deploy card with its build log.</p></card-content>
          </card>
        </div>`,
    source: `<div class={ui({ display: "flex", flexWrap: "wrap", alignItems: "center", gap: tokens.spacing[8] })}>
          <card class={card({ width: "narrow" }).root}>
            <card-header class={card().header}>
              <card-title class={card().title}>Service</card-title>
              <card-description class={card().description}>24rem wide</card-description>
            </card-header>
            <card-content class={card().content}><p class={ui({ textStyle: "body" })}>A service card in a sidebar.</p></card-content>
          </card>
          <card class={card({ width: "default" }).root}>
            <card-header class={card().header}>
              <card-title class={card().title}>Release</card-title>
              <card-description class={card().description}>32rem wide</card-description>
            </card-header>
            <card-content class={card().content}><p class={ui({ textStyle: "body" })}>A release card in the main column.</p></card-content>
          </card>
          <card class={card({ width: "wide" }).root}>
            <card-header class={card().header}>
              <card-title class={card().title}>Deploy</card-title>
              <card-description class={card().description}>48rem wide</card-description>
            </card-header>
            <card-content class={card().content}><p class={ui({ textStyle: "body" })}>A deploy card with its build log.</p></card-content>
          </card>
        </div>`,
  },
  {
    name: "Header only",
    html: row(
      `          <card class="${card({ width: "narrow" }).root}">
            <card-header class="${card().header}">
              <card-title class="${card().title}">${sample.service.name}</card-title>
              <card-action class="${card().action}"><badge class="${badge({ tone: "success" })}">${sample.service.status}</badge></card-action>
            </card-header>
          </card>`),
    source: `<div class={ui({ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: tokens.spacing[2] })}>
          <card class={card({ width: "narrow" }).root}>
            <card-header class={card().header}>
              <card-title class={card().title}>checkout-api</card-title>
              <card-action class={card().action}><badge class={badge({ tone: "success" })}>healthy</badge></card-action>
            </card-header>
          </card>
        </div>`,
  },
  {
    name: "Footer actions",
    html: row(
      `          <card class="${card({ width: "narrow" }).root}">
            <card-content class="${card().content}"><p class="${ui({ textStyle: "body" })}">Approve the release, or send it back to the author.</p></card-content>
            <card-footer class="${card().footer}">
              <button class="${button({ tone: "ghost" })}">Cancel</button>
              <button class="${button({})}">Approve</button>
            </card-footer>
          </card>`,
    ),
    source: `<div class={ui({ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: tokens.spacing[2] })}>
          <card class={card({ width: "narrow" }).root}>
            <card-content class={card().content}><p class={ui({ textStyle: "body" })}>Approve the release, or send it back to the author.</p></card-content>
            <card-footer class={card().footer}>
              <button class={button({ tone: "ghost" })}>Cancel</button>
              <button class={button({})}>Approve</button>
            </card-footer>
          </card>
        </div>`,
  },
  {
    name: "Image on top",
    html: row(
      `          <card class="${card({ width: "narrow" }).root}">
            <card-figure class="${card().figure}">
              <div class="${ui({ display: "flex", height: tokens.spacing[20], width: "full", alignItems: "center", justifyContent: "center", backgroundColor: tokens.color.surface_sunken, color: tokens.color.primary })}"><span class="${icon("rocket", { size: "lg" })}" aria-hidden="true"></span></div>
            </card-figure>
            <card-header class="${card().header}">
              <card-title class="${card().title}">Deploy #4821</card-title>
            </card-header>
            <card-content class="${card().content}">
              <p class="${ui({ textStyle: "body" })}">Ten per cent of traffic is on v4.12.0. The share grows in five minutes.</p>
            </card-content>
          </card>`,
    ),
    source: `<div class={ui({ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: tokens.spacing[2] })}>
          <card class={card({ width: "narrow" }).root}>
            <card-figure class={card().figure}>
              <div class={ui({ display: "flex", height: tokens.spacing[20], width: "full", alignItems: "center", justifyContent: "center", backgroundColor: tokens.color.surface_sunken, color: tokens.color.primary })}><span class={icon("rocket", { size: "lg" })} aria-hidden="true"></span></div>
            </card-figure>
            <card-header class={card().header}>
              <card-title class={card().title}>Deploy #4821</card-title>
            </card-header>
            <card-content class={card().content}>
              <p class={ui({ textStyle: "body" })}>Ten per cent of traffic is on v4.12.0. The share grows in five minutes.</p>
            </card-content>
          </card>
        </div>`,
  },
  {
    name: "Ghost",
    html: row(
      `          <card class="${card({ ghost: "true" }).root}">
            <card-header class="${card().header}">
              <card-title class="${card().title}">Release notes</card-title>
            </card-header>
            <card-content class="${card().content}">
              <p class="${ui({ textStyle: "body" })}">Deploy #4821 runs v4.12.0 in production: twelve instances, three
              regions, no failed health checks.</p>
            </card-content>
          </card>`,
    ),
    source: `<div class={ui({ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: tokens.spacing[2] })}>
          <card class={card({ ghost: "true" }).root}>
            <card-header class={card().header}>
              <card-title class={card().title}>Release notes</card-title>
            </card-header>
            <card-content class={card().content}>
              <p class={ui({ textStyle: "body" })}>Deploy #4821 runs v4.12.0 in production: twelve instances, three
              regions, no failed health checks.</p>
            </card-content>
          </card>
        </div>`,
  },
  {
    name: "With a link",
    html: row(
      `          <card class="${card({ interactive: "true" }).root}">
            <card-title class="${card().title}">Deployment details</card-title>
            <a href="#deployment" class="${ui({ color: tokens.color.link, textDecorationLine: "underline", textDecorationThickness: tokens.link.underline, textUnderlineOffset: tokens.link.offset })}">View deployment</a>
          </card>`,
    ),
    source: `<div class={ui({ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: tokens.spacing[2] })}>
          <card class={card({ interactive: "true" }).root}>
            <card-title class={card().title}>Deployment details</card-title>
            <a href="#deployment" class={ui({ color: tokens.color.link, textDecorationLine: "underline", textDecorationThickness: tokens.link.underline, textUnderlineOffset: tokens.link.offset })}>View deployment</a>
          </card>
        </div>`,
  },
];
