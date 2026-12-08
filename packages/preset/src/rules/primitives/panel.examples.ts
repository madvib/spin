/**
 * Panel examples — the markup a consumer writes, beside the rule that
 * styles it.
 *
 * A `.panel` carries the floating surface; `.panel-list` is the option
 * column inside it. Every class used here resolves against the preset's
 * own catalog; the self-resolution test fails the suite if an example
 * demonstrates what the package cannot do.
 */
import type { ClassDoc } from "./example.ts";

export const PANEL_CLASSES: readonly ClassDoc[] = [
  {
    name: ".panel",
    kind: "Component",
    description: "Floating surface: rounded, bordered, raised, elevated, padded",
  },
  {
    name: ".panel-list",
    kind: "Part",
    description: "Option column: vertical stack with gaps between rows",
  },
];

export interface PanelExample {
  /** What this example is showing. Rendered as the row's label. */
  readonly name: string;
  /** The markup, exactly as a consumer would write it. */
  readonly html: string;
}

export const panelFixtureNote =
  "The surface every dropdown, menu, and popover shares: one rounded bordered raised panel, one spaced option column — not six hand-rolled copies.";

export const PANEL_EXAMPLES: readonly PanelExample[] = [
  {
    name: "Panel · options",
    html: `<div class="panel w-64">
      <div class="panel-list" role="listbox" aria-label="Region">
        <button type="button" class="button-bare flex w-full items-center justify-between rounded-sm px-2 py-1 text-left" data-highlighted>
          <span>Europe (Frankfurt)</span>
          <kbd>1</kbd>
        </button>
        <button type="button" class="button-bare flex w-full items-center justify-between rounded-sm px-2 py-1 text-left" aria-selected="true">
          <span>US East (Virginia)</span>
          <span class="i-lucide-check icon-sm text-primary" aria-hidden="true"></span>
        </button>
        <hr>
        <button type="button" class="button-bare flex w-full items-center justify-between rounded-sm px-2 py-1 text-left" disabled data-disabled>
          <span>Asia Pacific (Tokyo)</span>
          <badge class="badge-sm badge-neutral">Full</badge>
        </button>
      </div>
    </div>`,
  },
];
