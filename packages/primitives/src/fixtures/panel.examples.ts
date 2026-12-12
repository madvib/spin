import { badge, button, hr, kbd, panel } from "@spinjs/primitives";
import { cx, icon, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";
/**
 * Panel examples — the markup a consumer writes, beside the rule that
 * styles it.
 *
 * A `.panel` carries the floating surface; `.panel-list` is the option
 * column inside it. Every class used here resolves against the preset's
 * own catalog; the self-resolution test fails the suite if an example
 * demonstrates what the package cannot do.
 */
import type { ClassDoc, FixtureExample } from "./example.ts";

export const PANEL_CLASSES: readonly ClassDoc[] = [
  {
    name: "panel({}).root",
    kind: "Base",
    description: "Floating surface: rounded, bordered, raised, elevated, padded",
  },
  {
    name: "panel().list",
    kind: "Slot",
    description: "Option column: vertical stack with gaps between rows",
  },
];

export type PanelExample = FixtureExample;

export const panelFixtureNote =
  "The surface every dropdown, menu, and popover shares: one rounded bordered raised panel, one spaced option column — not six hand-rolled copies.";

export const PANEL_EXAMPLES: readonly PanelExample[] = [
  {
    name: "Panel · options",
    html: `<div class="${cx(panel().root, ui({ width: tokens.spacing[64] }))}">
      <div class="${panel().list}" role="listbox" aria-label="Region">
        <button type="button" class="${cx(button({ tone: "bare" }), ui({ display: "flex", width: "full", alignItems: "center", justifyContent: "between", borderRadius: tokens.radius.sm, paddingInline: tokens.spacing[2], paddingBlock: tokens.spacing[1], textAlign: "left" }))}" data-highlighted>
          <span>Europe (Frankfurt)</span>
          <kbd class="${kbd({})}">1</kbd>
        </button>
        <button type="button" class="${cx(button({ tone: "bare" }), ui({ display: "flex", width: "full", alignItems: "center", justifyContent: "between", borderRadius: tokens.radius.sm, paddingInline: tokens.spacing[2], paddingBlock: tokens.spacing[1], textAlign: "left" }))}" aria-selected="true">
          <span>US East (Virginia)</span>
          <span class="${cx(icon("check", { size: "sm" }), ui({ color: tokens.color.primary }))}" aria-hidden="true"></span>
        </button>
        <hr class="${hr({})}">
        <button type="button" class="${cx(button({ tone: "bare" }), ui({ display: "flex", width: "full", alignItems: "center", justifyContent: "between", borderRadius: tokens.radius.sm, paddingInline: tokens.spacing[2], paddingBlock: tokens.spacing[1], textAlign: "left" }))}" disabled data-disabled>
          <span>Asia Pacific (Tokyo)</span>
          <badge class="${cx(badge({ tone: "neutral" }), badge({ size: "sm" }))}">Full</badge>
        </button>
      </div>
    </div>`,
    source: `<div class={cx(panel().root, ui({ width: tokens.spacing[64] }))}>
      <div class={panel().list} role="listbox" aria-label="Region">
        <button type="button" class={cx(button({ tone: "bare" }), ui({ display: "flex", width: "full", alignItems: "center", justifyContent: "between", borderRadius: tokens.radius.sm, paddingInline: tokens.spacing[2], paddingBlock: tokens.spacing[1], textAlign: "left" }))} data-highlighted>
          <span>Europe (Frankfurt)</span>
          <kbd class={kbd({})}>1</kbd>
        </button>
        <button type="button" class={cx(button({ tone: "bare" }), ui({ display: "flex", width: "full", alignItems: "center", justifyContent: "between", borderRadius: tokens.radius.sm, paddingInline: tokens.spacing[2], paddingBlock: tokens.spacing[1], textAlign: "left" }))} aria-selected="true">
          <span>US East (Virginia)</span>
          <span class={cx(icon("check", { size: "sm" }), ui({ color: tokens.color.primary }))} aria-hidden="true"></span>
        </button>
        <hr class={hr({})}>
        <button type="button" class={cx(button({ tone: "bare" }), ui({ display: "flex", width: "full", alignItems: "center", justifyContent: "between", borderRadius: tokens.radius.sm, paddingInline: tokens.spacing[2], paddingBlock: tokens.spacing[1], textAlign: "left" }))} disabled data-disabled>
          <span>Asia Pacific (Tokyo)</span>
          <badge class={cx(badge({ tone: "neutral" }), badge({ size: "sm" }))}>Full</badge>
        </button>
      </div>
    </div>`,
  },
];
