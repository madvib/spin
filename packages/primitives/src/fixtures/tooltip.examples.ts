import { button } from "@spinjs/primitives";
import { cx, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";
/**
 * Tooltip examples — the markup a consumer writes, beside the rule that styles it.
 *
 * A bare `<tooltip class="${ui({ visibility: "hidden", position: "absolute", zIndex: tokens.z_index.dropdown, textStyle: "caption", backgroundColor: tokens.color.surface_raised, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, borderRadius: tokens.radius.sm, paddingBlock: tokens.spacing[1], paddingInline: tokens.spacing[2], overflow: "hidden", color: tokens.color.text, width: "max-content", maxWidth: tokens.tooltip.max_width })}">` is a hover chip: hidden at rest, small by construction,
 * floating beside the control it explains. Position comes from the caller
 * (the chip sits beside whatever anchors it) and reveal comes from hover
 * utilities — the examples below hold the chip open with a wrapping row so
 * the gallery can show it, exactly as a consumer would during development.
 */

import type { ClassDoc } from "./example.ts";

export interface TooltipExample {
  /** What this example is showing. Rendered as the row's label. */
  readonly name: string;
  /** The markup, exactly as a consumer would write it. */
  readonly html: string;
}

export const TOOLTIP_CLASSES: readonly ClassDoc[] = [
  {
    name: "<tooltip>",
    kind: "Component",
    description: "Hover chip; hidden at rest, small, floating beside its anchor",
  },
];

export const tooltipFixtureNote =
  "A hover chip for one-line notes — hidden until its anchor is hovered or focused, never body copy.";

export const TOOLTIP_EXAMPLES: readonly TooltipExample[] = [
  {
    name: "Tooltip · the chip",
    html: `<span class="${ui({ position: "relative", display: "inline-flex", alignItems: "center" })}">
  <button type="button" class="${cx(button({ tone: "bare" }), ui({ display: "inline-flex", alignItems: "center" }))}">Deploy</button>
  <tooltip class="${cx(ui({ visibility: "hidden", position: "absolute", zIndex: tokens.z_index.dropdown, textStyle: "caption", backgroundColor: tokens.color.surface_raised, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, borderRadius: tokens.radius.sm, paddingBlock: tokens.spacing[1], paddingInline: tokens.spacing[2], overflow: "hidden", color: tokens.color.text, width: "max-content", maxWidth: tokens.tooltip.max_width }), ui({ visibility: "visible", insetInlineStart: 0, top: "full", whiteSpace: "nowrap" }))}">Ships the canary to one region</tooltip>
</span>`,
  },
  {
    name: "Tooltip · revealed on hover",
    html: `<span class="${cx("group", ui({ position: "relative", display: "inline-flex", alignItems: "center" }))}">
  <button type="button" class="${cx(button({ tone: "bare" }), ui({ display: "inline-flex", alignItems: "center" }))}">Deploy</button>
  <tooltip class="${cx(ui({ visibility: "hidden", position: "absolute", zIndex: tokens.z_index.dropdown, textStyle: "caption", backgroundColor: tokens.color.surface_raised, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, borderRadius: tokens.radius.sm, paddingBlock: tokens.spacing[1], paddingInline: tokens.spacing[2], overflow: "hidden", color: tokens.color.text, width: "max-content", maxWidth: tokens.tooltip.max_width }), ui({ insetInlineStart: 0, top: "full", whiteSpace: "nowrap", states: { groupHover: { visibility: "visible" }, groupFocus: { visibility: "visible" } } }))}">Ships the canary to one region</tooltip>
</span>`,
  },
  {
    name: "Tooltip · a longer note wraps",
    html: `<span class="${cx("group", ui({ position: "relative", display: "inline-flex", alignItems: "center" }))}">
  <button type="button" class="${cx(button({ tone: "bare" }), ui({ display: "inline-flex", alignItems: "center" }))}">Linked</button>
  <tooltip class="${cx(ui({ visibility: "hidden", position: "absolute", zIndex: tokens.z_index.dropdown, textStyle: "caption", backgroundColor: tokens.color.surface_raised, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, borderRadius: tokens.radius.sm, paddingBlock: tokens.spacing[1], paddingInline: tokens.spacing[2], overflow: "hidden", color: tokens.color.text, width: "max-content", maxWidth: tokens.tooltip.max_width }), ui({ insetInlineStart: 0, top: "full", whiteSpace: "normal", states: { groupHover: { visibility: "visible" }, groupFocus: { visibility: "visible" } } }))}">One step moves every step by the same ratio</tooltip>
</span>`,
  },
];
