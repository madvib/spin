import { hide } from "@spinjs/primitives";
import { ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";
/**
 * Hide examples — the markup a consumer writes, beside the rule that
 * styles it.
 *
 * `hide()` is visually-hidden content that reveals on any focus: skip
 * links and screen-reader-only labels that sighted keyboard users should
 * also see when they land. Mouse focus reveals it bare; only
 * `:focus-visible` draws the ring.
 */
import type { ClassDoc } from "./example.ts";

export interface HideExample {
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

export const HIDE_CLASSES: readonly ClassDoc[] = [
  {
    name: "hide({})",
    kind: "Base",
    description: "Visually hidden until focused; reveals inline on focus, ring on focus-visible",
  },
];

export const hideFixtureNote =
  "Content hidden from sight but not from keyboards: focus reveals it inline, and the focus ring appears only for keyboard focus.";

export const HIDE_EXAMPLES: readonly HideExample[] = [
  {
    name: "Skip link",
    html: `<div class="${ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[3], position: "relative" })}\">
  <span class="${ui({ display: "block", height: tokens.spacing[1] })}"><a href="#main" class="${hide({})}">Skip to content</a></span>
  <p class="${ui({ textStyle: "body" })}">Tab to the link above: it is visually hidden until focused, then reveals inline where it sits.</p>
</div>`,
    source: `<div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[3], position: "relative" })}>
  <span class={ui({ display: "block", height: tokens.spacing[1] })}><a href="#main" class={hide({})}>Skip to content</a></span>
  <p class={ui({ textStyle: "body" })}>Tab to the link above: it is visually hidden until focused, then reveals inline where it sits.</p>
</div>`,
  },
  {
    name: "Screen-reader label",
    html: `<div class="${ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[3], position: "relative" })}\">
  <p class="${ui({ textStyle: "body" })}">An icon-only control carries its name in hidden text, revealed on focus so sighted keyboard users see why it is focused.</p>
  <span class="${ui({ display: "block", height: tokens.spacing[1] })}"><button type="button" class="${hide({})}">Close dialog</button></span>
</div>`,
    source: `<div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[3], position: "relative" })}>
  <p class={ui({ textStyle: "body" })}>An icon-only control carries its name in hidden text, revealed on focus so sighted keyboard users see why it is focused.</p>
  <span class={ui({ display: "block", height: tokens.spacing[1] })}><button type="button" class={hide({})}>Close dialog</button></span>
</div>`,
  },
];
