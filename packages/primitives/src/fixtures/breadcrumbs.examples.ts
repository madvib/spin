import { breadcrumbs } from "@spinjs/primitives";
import { cx, mul, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";
/**
 * Breadcrumbs examples — the markup a consumer writes, beside the rule that
 * styles it.
 *
 * A trail is a class-entry composite: `breadcrumbs` on the `<nav>`,
 * `breadcrumbs-list` on its `<ol class="${ui({ textStyle: "body", marginBlockStart: 0, marginBlockEnd: tokens.spacing[4], listStyleType: "decimal", paddingInlineStart: mul(tokens.spacing[4], 1.5) })}">`. The claim is a class because a bare
 * `<nav>` or `<ol class="${ui({ textStyle: "body", marginBlockStart: 0, marginBlockEnd: tokens.spacing[4], listStyleType: "decimal", paddingInlineStart: mul(tokens.spacing[4], 1.5) })}">` is generic — no tag genuinely means "breadcrumb trail",
 * so the class is the opt-in. Every earlier step is a link; the last step is
 * the page the reader is on, so it carries `aria-current="page"` and is not
 * a link. The separator is typed content, not a palette choice. Every class
 * used here resolves against the preset's own catalog; the self-resolution
 * test fails the suite if an example demonstrates what the package cannot
 * do.
 */

import type { ClassDoc } from "./example.ts";

export interface BreadcrumbsExample {
  /** What this example is showing. Rendered as the row's label. */
  readonly name: string;
  /** The markup, exactly as a consumer would write it. */
  readonly html: string;
}

export const breadcrumbsFixtureNote =
  "A trail of links; the last step is `aria-current`, not a link. The separator is content, not a component.";

export const BREADCRUMBS_CLASSES: readonly ClassDoc[] = [
  {
    name: ".breadcrumbs",
    kind: "Component",
    description: "The trail: its type and spacing, and every rule about what sits in it",
  },
  {
    name: ".breadcrumbs-list",
    kind: "Part",
    description: "The list: the steps in a row, wrapping when the trail is long",
  },
  {
    name: ".breadcrumbs-box",
    kind: "Part",
    description: "The boxed trail: the trail itself as an object — a raised surface with an edge",
  },
  {
    name: ".breadcrumbs-arrow",
    kind: "Part",
    description: "The arrow trail: a chevron instead of a slash, reading as direction",
  },
];

const trail = (
  indent: string,
  ...steps: readonly string[]
): string =>
  `${indent}<nav class="${breadcrumbs().root}" aria-label="Breadcrumb">
${indent}  <ol class="${breadcrumbs().list}">
${steps.map((step) => `${indent}    <li>${step}</li>`).join("\n")}
${indent}  </ol>
${indent}</nav>`;

const link = (href: string, label: string): string =>
  `<a href="${href}" class="${ui({ color: tokens.color.link, textDecorationLine: "underline", textDecorationThickness: tokens.link.underline, textUnderlineOffset: tokens.link.offset })}">${label}</a>`;

const current = (label: string): string =>
  `<span aria-current="page">${label}</span>`;

export const BREADCRUMBS_EXAMPLES: readonly BreadcrumbsExample[] = [
  {
    name: "Boxed",
    html: `<nav class="${cx(breadcrumbs().root, breadcrumbs({ box: "true" }).root)}" aria-label="Breadcrumb">
  <ol class="${breadcrumbs().list}">
    <li><a href="#" class="${ui({ color: tokens.color.link, textDecorationLine: "underline", textDecorationThickness: tokens.link.underline, textUnderlineOffset: tokens.link.offset })}">Lodestar</a></li>
    <li><a href="#" class="${ui({ color: tokens.color.link, textDecorationLine: "underline", textDecorationThickness: tokens.link.underline, textUnderlineOffset: tokens.link.offset })}">checkout-api</a></li>
    <li><a href="#" aria-current="page" class="${ui({ color: tokens.color.link, textDecorationLine: "underline", textDecorationThickness: tokens.link.underline, textUnderlineOffset: tokens.link.offset })}">Deploy #4821</a></li>
  </ol>
</nav>`,
  },
  {
    name: "Arrows",
    html: `<nav class="${cx(breadcrumbs().root, breadcrumbs({ arrow: "true" }).root)}" aria-label="Breadcrumb">
  <ol class="${breadcrumbs().list}">
    <li><a href="#" class="${ui({ color: tokens.color.link, textDecorationLine: "underline", textDecorationThickness: tokens.link.underline, textUnderlineOffset: tokens.link.offset })}">Lodestar</a></li>
    <li><a href="#" class="${ui({ color: tokens.color.link, textDecorationLine: "underline", textDecorationThickness: tokens.link.underline, textUnderlineOffset: tokens.link.offset })}">checkout-api</a></li>
    <li><a href="#" aria-current="page" class="${ui({ color: tokens.color.link, textDecorationLine: "underline", textDecorationThickness: tokens.link.underline, textUnderlineOffset: tokens.link.offset })}">Deploy #4821</a></li>
  </ol>
</nav>`,
  },
  {
    name: "Breadcrumbs · three steps",
    html: trail(
      "",
      link("/", "Lodestar"),
      link("/services/checkout-api", "checkout-api"),
      current("Deploy #4821"),
    ),
  },
  {
    name: "Breadcrumbs · a trail that wraps",
    html: trail(
      "",
      link("/", "Lodestar"),
      link("/services", "Services"),
      link("/services/checkout-api", "checkout-api"),
      link("/services/checkout-api/deploys", "Deployments"),
      link("/services/checkout-api/deploys/4821", "4821"),
      link("/services/checkout-api/deploys/4821/logs", "Runtime logs"),
      current("Build output"),
    ),
  },
  {
    name: "Breadcrumbs · in a page header",
    html: `<header>
${trail(
  "  ",
  link("/", "Lodestar"),
  link("/services/checkout-api", "checkout-api"),
  current("Rollout settings"),
)}
  <h2 class="${ui({ textStyle: "title" })}">Rollout settings</h2>
</header>`,
  },
];
