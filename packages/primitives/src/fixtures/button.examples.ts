import { button } from "@spinjs/primitives";
import { cx, icon, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";
/**
 * Button examples — the markup a consumer writes, beside the rule that
 * styles it.
 *
 * A bare `<button>>` carries the base; variants and sizes are classes on the
 * tag. There is no `btn` class and never was one — the tag is the opt-in.
 * Every class used here resolves against the preset's own catalog; the
 * self-resolution test fails the suite if an example demonstrates what the
 * package cannot do.
 */

import type { ClassDoc } from "./example.ts";

export interface ButtonExample {
  /** What this example is showing. Rendered as the row's label. */
  readonly name: string;
  /** The markup, exactly as a consumer would write it. */
  readonly html: string;
}

const row = (inner: string): string =>
  `<div class="${ui({ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: tokens.spacing[2] })}">
${inner}
</div>`;

export const buttonFixtureNote =
  "Buttons allow the user to take actions or make choices. The <button> tag carries the base style with no class required.";

export const BUTTON_CLASSES: readonly ClassDoc[] = [
  {
    name: "<button>",
    kind: "Component",
    description:
      "Neutral surface action button (also matches [type=\"button\"], [type=\"submit\"], [type=\"reset\"], [role=\"button\"])",
  },
  {
    name: ".primary",
    kind: "Color",
    description: "Primary brand fill with on-primary foreground ink",
  },
  {
    name: ".secondary",
    kind: "Color",
    description: "Secondary fill with border and on-secondary foreground ink",
  },
  {
    name: ".contrast",
    kind: "Color",
    description: "High-contrast inverted fill (foreground surface with background ink)",
  },
  {
    name: ".danger",
    kind: "Color",
    description: "Destructive action fill using semantic error color",
  },
  {
    name: ".outline",
    kind: "Style",
    description: "Transparent fill with primary border and ink; fills on hover",
  },
  {
    name: ".ghost",
    kind: "Style",
    description: "Transparent chrome with no border or shadow until hovered",
  },
  {
    name: ".subtle",
    kind: "Style",
    description: "Raised surface with the default edge and page ink, no shadow; settles to the page surface on hover",
  },
  {
    name: ".s-xs",
    kind: "Size",
    description: "Extra-small toolbar height with the code style and compact padding",
  },
  {
    name: ".s-sm",
    kind: "Size",
    description: "Small button height and compact text size",
  },
  {
    name: ".s-lg",
    kind: "Size",
    description: "Large button height and roomy padding",
  },
  {
    name: ".icon",
    kind: "Modifier",
    description: "Square 1:1 aspect ratio with zero horizontal padding for icon-only buttons",
  },
  {
    name: ".bare",
    kind: "Modifier",
    description: "Unstyled reset that strips button paint, border, shadow, and min-height for custom chrome",
  },
  {
    name: ".button-icon",
    kind: "Part",
    description: "Child icon slot sized to the button's text step (1em)",
  },
];

export const buttonOnLoad =
  "document.querySelectorAll('[data-toggle-group]').forEach((group) => group.addEventListener('click', (e) => { const btn = e.target.closest('button'); if (!btn) return; group.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === btn))); }));";

export const BUTTON_EXAMPLES: readonly ButtonExample[] = [
  {
    name: "Button",
    html: `<button class="${button({})}">Deploy</button>`,
  },
  {
    name: "Button colors",
    html: row(
      `  <button class="${button({})}">Default</button>
  <button class="${button({ tone: "primary" })}">Primary</button>
  <button class="${button({ tone: "secondary" })}">Secondary</button>
  <button class="${button({ tone: "contrast" })}">Contrast</button>
  <button class="${button({ tone: "danger" })}">Danger</button>`,
    ),
  },
  {
    name: "Outline and ghost buttons",
    html: row(
      `  <button class="${button({ tone: "outline" })}">Outline</button>
  <button class="${button({ tone: "ghost" })}">Ghost</button>
  <button class="${button({ tone: "subtle" })}">Subtle</button>
  <button class="${button({ tone: "bare" })}">Bare reset</button>`,
    ),
  },
  {
    name: "Button sizes",
    html: row(
      `  <button class="${button({ size: "xs" })}">Extra small</button>
  <button class="${button({ size: "sm" })}">Small</button>
  <button class="${button({})}">Default</button>
  <button class="${button({ size: "lg" })}">Large</button>`,
    ),
  },
  {
    name: "Button with icon",
    html: row(
      `  <button class="${button({ tone: "primary" })}"><i class="${icon("plus")}" aria-hidden="true"></i>New service</button>
  <button class="${button({})}">Continue<i class="${icon("arrow-right")}" aria-hidden="true"></i></button>
  <button class="${button({ tone: "outline", size: "sm" })}"><i class="${icon("download")}" aria-hidden="true"></i>Export</button>`,
    ),
  },
  {
    name: "Icon-only button",
    html: row(
      `  <button class="${cx(button({ size: "sm" }), ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1 }))}" aria-label="Edit"><i class="${icon("edit")}" aria-hidden="true"></i></button>
  <button class="${cx(button({}), ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1 }))}" aria-label="Add"><i class="${icon("plus")}" aria-hidden="true"></i></button>
  <button class="${cx(button({ tone: "secondary" }), ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1 }))}" aria-label="Settings"><i class="${icon("settings")}" aria-hidden="true"></i></button>
  <button class="${cx(button({ tone: "ghost" }), ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1 }))}" aria-label="Close"><i class="${icon("close")}" aria-hidden="true"></i></button>`,
    ),
  },
  {
    name: "Disabled and busy states",
    html: row(
      `  <button aria-busy="true" class="${button({})}"><i class="${icon("loader-circle")}" aria-hidden="true"></i>Deploying…</button>
  <button disabled>Disabled</button>
  <button class="${button({ tone: "secondary" })}" disabled>Secondary disabled</button>
  <button class="${button({ tone: "outline" })}" aria-disabled="true">Outline disabled</button>`,
    ),
  },
  {
    name: "Joined button group",
    html: `<span role="group" data-toggle-group>
  <button aria-pressed="true" class="${button({})}">All</button>
  <button class="${button({})}">Running</button>
  <button class="${button({})}">Failed</button>
</span>`,
  },
];
