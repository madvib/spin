import { badge, button, card } from "@spinjs/primitives";
import { icon, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";
/**
 * Card examples — the markup a consumer writes, beside the rule that
 * styles it.
 *
 * The root class carries the base; sizes are variant selections on it.
 * Eight slots, each its own class: header, title, description, action, content, footer,
 * figure. Every class used here resolves against the recipes catalog;
 * the self-resolution test fails the suite if an example demonstrates what
 * the package cannot do.
 */

import type { ClassDoc, FixtureExample } from "./example.ts";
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
    description: "Holds the heading and action, wrapping the action below when needed",
  },
  {
    name: "card().title",
    kind: "Slot",
    description: "Name of what the card is about",
  },
  {
    name: "card().description",
    kind: "Slot",
    description: "Supporting copy under the title",
  },
  {
    name: "card().action",
    kind: "Slot",
    description: "Control or status at the header's end",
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
    description: "Direct child that bleeds to the card's edges at the selected padding",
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

export type CardExample = FixtureExample;

const row = (inner: string): string =>
  `<div class="${ui({ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: tokens.spacing[2] })}">
${inner}
        </div>`;

export const cardFixtureNote =
  "Use `card().root` on the container. Add the slots you need, such as `title`, `description` and `footer`, to the elements inside it.";

export const CARD_EXAMPLES: readonly CardExample[] = [
  {
    name: "Every part",
    html: row(
      `          <article class="${card({ width: "narrow" }).root}">
            <div class="${card().header}">
              <div>
                <h3 class="${card().title}">${sample.service.name}</h3>
                <p class="${card().description}">${sample.service.instances} instances across ${sample.service.regions} regions</p>
              </div>
              <div class="${card().action}"><badge class="${badge({ tone: "success" })}">${sample.service.status}</badge></div>
            </div>
            <div class="${card().content}">
              <p class="${ui({ textStyle: "body" })}">Running ${sample.service.version} since 09:14 UTC. p95 latency is
              214 ms and the error rate is 0.42%.</p>
            </div>
            <div class="${card().footer}">
              <button class="${button({})}">${sample.actions.primary}</button><button class="${button({ tone: "ghost" })}">${sample.actions.secondary}</button>
            </div>
          </article>`),
    source: `<div class={ui({ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: tokens.spacing[2] })}>
          <article class={card({ width: "narrow" }).root}>
            <div class={card().header}>
              <div>
                <h3 class={card().title}>checkout-api</h3>
                <p class={card().description}>12 instances across 3 regions</p>
              </div>
              <div class={card().action}><badge class={badge({ tone: "success" })}>healthy</badge></div>
            </div>
            <div class={card().content}>
              <p class={ui({ textStyle: "body" })}>Running v4.12.0 since 09:14 UTC. p95 latency is
              214 ms and the error rate is 0.42%.</p>
            </div>
            <div class={card().footer}>
              <button class={button({})}>Deploy</button><button class={button({ tone: "ghost" })}>Roll back</button>
            </div>
          </article>
        </div>`,
  },
  {
    name: "Content only",
    html: row(
      `          <article class="${card({ width: "narrow" }).root}">
            <div class="${card().content}">
              <p class="${ui({ textStyle: "body" })}">${sample.article.paragraphs[0]}</p>
            </div>
          </article>`,
    ),
    source: `<div class={ui({ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: tokens.spacing[2] })}>
          <article class={card({ width: "narrow" }).root}>
            <div class={card().content}>
              <p class={ui({ textStyle: "body" })}>A release is promoted by traffic, not by a switch. Ten per cent goes to the new version first, and the share only grows while the health checks stay green.</p>
            </div>
          </article>
        </div>`,
  },
  {
    name: "Sizes",
    html: `<div class="${ui({ display: "flex", flexWrap: "wrap", alignItems: "center", gap: tokens.spacing[8] })}">
          <article class="${card({ width: "narrow" }).root}">
            <div class="${card().header}">
              <h3 class="${card().title}">Service</h3>
              <p class="${card().description}">24rem wide</p>
            </div>
            <div class="${card().content}"><p class="${ui({ textStyle: "body" })}">A service card in a sidebar.</p></div>
          </article>
          <article class="${card({ width: "default" }).root}">
            <div class="${card().header}">
              <h3 class="${card().title}">Release</h3>
              <p class="${card().description}">32rem wide</p>
            </div>
            <div class="${card().content}"><p class="${ui({ textStyle: "body" })}">A release card in the main column.</p></div>
          </article>
          <article class="${card({ width: "wide" }).root}">
            <div class="${card().header}">
              <h3 class="${card().title}">Deploy</h3>
              <p class="${card().description}">48rem wide</p>
            </div>
            <div class="${card().content}"><p class="${ui({ textStyle: "body" })}">A deploy card with its build log.</p></div>
          </article>
        </div>`,
    source: `<div class={ui({ display: "flex", flexWrap: "wrap", alignItems: "center", gap: tokens.spacing[8] })}>
          <article class={card({ width: "narrow" }).root}>
            <div class={card().header}>
              <h3 class={card().title}>Service</h3>
              <p class={card().description}>24rem wide</p>
            </div>
            <div class={card().content}><p class={ui({ textStyle: "body" })}>A service card in a sidebar.</p></div>
          </article>
          <article class={card({ width: "default" }).root}>
            <div class={card().header}>
              <h3 class={card().title}>Release</h3>
              <p class={card().description}>32rem wide</p>
            </div>
            <div class={card().content}><p class={ui({ textStyle: "body" })}>A release card in the main column.</p></div>
          </article>
          <article class={card({ width: "wide" }).root}>
            <div class={card().header}>
              <h3 class={card().title}>Deploy</h3>
              <p class={card().description}>48rem wide</p>
            </div>
            <div class={card().content}><p class={ui({ textStyle: "body" })}>A deploy card with its build log.</p></div>
          </article>
        </div>`,
  },
  {
    name: "Header only",
    html: row(
      `          <article class="${card({ width: "narrow" }).root}">
            <div class="${card().header}">
              <h3 class="${card().title}">${sample.service.name}</h3>
              <div class="${card().action}"><badge class="${badge({ tone: "success" })}">${sample.service.status}</badge></div>
            </div>
          </article>`),
    source: `<div class={ui({ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: tokens.spacing[2] })}>
          <article class={card({ width: "narrow" }).root}>
            <div class={card().header}>
              <h3 class={card().title}>checkout-api</h3>
              <div class={card().action}><badge class={badge({ tone: "success" })}>healthy</badge></div>
            </div>
          </article>
        </div>`,
  },
  {
    name: "Footer actions",
    html: row(
      `          <article class="${card({ width: "narrow" }).root}">
            <div class="${card().content}"><p class="${ui({ textStyle: "body" })}">Approve the release, or send it back to the author.</p></div>
            <div class="${card().footer}">
              <button class="${button({ tone: "ghost" })}">Cancel</button>
              <button class="${button({})}">Approve</button>
            </div>
          </article>`,
    ),
    source: `<div class={ui({ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: tokens.spacing[2] })}>
          <article class={card({ width: "narrow" }).root}>
            <div class={card().content}><p class={ui({ textStyle: "body" })}>Approve the release, or send it back to the author.</p></div>
            <div class={card().footer}>
              <button class={button({ tone: "ghost" })}>Cancel</button>
              <button class={button({})}>Approve</button>
            </div>
          </article>
        </div>`,
  },
  {
    name: "Image on top",
    html: row(
      `          <article class="${card({ width: "narrow" }).root}">
            <div class="${card().figure}">
              <div class="${ui({ display: "flex", height: tokens.spacing[20], width: "full", alignItems: "center", justifyContent: "center", backgroundColor: tokens.color.surface_sunken, color: tokens.color.primary })}"><span class="${icon("rocket", { size: "lg" })}" aria-hidden="true"></span></div>
            </div>
            <div class="${card().header}">
              <h3 class="${card().title}">Deploy #4821</h3>
            </div>
            <div class="${card().content}">
              <p class="${ui({ textStyle: "body" })}">Ten per cent of traffic is on v4.12.0. The share grows in five minutes.</p>
            </div>
          </article>`,
    ),
    source: `<div class={ui({ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: tokens.spacing[2] })}>
          <article class={card({ width: "narrow" }).root}>
            <div class={card().figure}>
              <div class={ui({ display: "flex", height: tokens.spacing[20], width: "full", alignItems: "center", justifyContent: "center", backgroundColor: tokens.color.surface_sunken, color: tokens.color.primary })}><span class={icon("rocket", { size: "lg" })} aria-hidden="true"></span></div>
            </div>
            <div class={card().header}>
              <h3 class={card().title}>Deploy #4821</h3>
            </div>
            <div class={card().content}>
              <p class={ui({ textStyle: "body" })}>Ten per cent of traffic is on v4.12.0. The share grows in five minutes.</p>
            </div>
          </article>
        </div>`,
  },
  {
    name: "Ghost",
    html: row(
      `          <article class="${card({ ghost: "true" }).root}">
            <div class="${card().header}">
              <h3 class="${card().title}">Release notes</h3>
            </div>
            <div class="${card().content}">
              <p class="${ui({ textStyle: "body" })}">Deploy #4821 runs v4.12.0 in production: twelve instances, three
              regions, no failed health checks.</p>
            </div>
          </article>`,
    ),
    source: `<div class={ui({ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: tokens.spacing[2] })}>
          <article class={card({ ghost: "true" }).root}>
            <div class={card().header}>
              <h3 class={card().title}>Release notes</h3>
            </div>
            <div class={card().content}>
              <p class={ui({ textStyle: "body" })}>Deploy #4821 runs v4.12.0 in production: twelve instances, three
              regions, no failed health checks.</p>
            </div>
          </article>
        </div>`,
  },
  {
    name: "With a link",
    html: row(
      `          <article class="${card({ interactive: "true" }).root}">
            <h3 class="${card().title}">Deployment details</h3>
            <a href="#deployment" class="${ui({ color: tokens.color.link, textDecorationLine: "underline", textDecorationThickness: tokens.link.underline, textUnderlineOffset: tokens.link.offset })}">View deployment</a>
          </article>`,
    ),
    source: `<div class={ui({ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: tokens.spacing[2] })}>
          <article class={card({ interactive: "true" }).root}>
            <h3 class={card().title}>Deployment details</h3>
            <a href="#deployment" class={ui({ color: tokens.color.link, textDecorationLine: "underline", textDecorationThickness: tokens.link.underline, textUnderlineOffset: tokens.link.offset })}>View deployment</a>
          </article>
        </div>`,
  },
];
