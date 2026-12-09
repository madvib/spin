import { label, range } from "@spinjs/primitives";
import { ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";
/**
 * Range examples — the markup a consumer writes, beside the rule that
 * styles it.
 *
 * A bare `<input type="range">>` carries the base: no class and no custom
 * tag. The platform owns the value, the steps and the disabled state; the
 * only wiring a row needs is the line that copies the value into
 * `--range-progress` so the filled part of the track can be painted.
 */
import type { ClassDoc } from "./example.ts";

export interface RangeExample {
  /** What this example is showing. Rendered as the row's label. */
  readonly name: string;
  /** The markup, exactly as a consumer would write it. */
  readonly html: string;
  /**
   * The authored recipe, as the code view shows it: the same markup with
   * typed calls instead of their compiled class strings, as a consumer
   * writes them, before compilation. `html` is the built output the
   * Preview renders; `source` is what a reader copies.
   */
  readonly source?: string;
}

export const RANGE_CLASSES: readonly ClassDoc[] = [
  {
    name: "range({})",
    kind: "Base",
    description: "Native slider whose filled track is painted from --range-progress",
  },
  {
    name: "disabled",
    kind: "Element",
    description: "Dead posture on track and thumb, with a not-allowed cursor",
  },
];

export const rangeFixtureNote =
  'A continuous or stepped slider on native `<input type="range" class="${range({})}">`. Sets `--range-progress` to paint the filled track segment.';

/**
 * The markup names the rows that need wiring; the script turns the
 * platform's value into the custom property the track paints from. Keeping
 * the selector on `data-range-live` means an author can copy a row and know
 * exactly which attribute makes it live.
 */
export const rangeOnLoad =
  "document.querySelectorAll('input[type=\"range\"][data-range-live]').forEach((el) => { const sync = () => { const min = Number(el.min || 0); const max = Number(el.max || 100); const val = Number(el.value || 0); const pct = max > min ? ((val - min) / (max - min)) * 100 : 0; el.style.setProperty('--range-progress', pct + '%'); }; sync(); el.addEventListener('input', sync); });";

export const RANGE_EXAMPLES: readonly RangeExample[] = [
  {
    name: "Default range",
    html: `<input type="range" min="0" max="100" value="40" aria-label="Volume" data-range-live class="${range({})}">`,
    source: `<input type="range" min="0" max="100" value="40" aria-label="Volume" data-range-live class={range({})}>`,
  },
  {
    name: "Stepped with label",
    html: `<div class="${ui({ width: "full", maxWidth: tokens.breakpoint.sm })}"><label class="${label({})}"><span>Canary traffic (%)</span><input type="range" min="0" max="100" step="25" value="50" data-range-live class="${range({})}"></label></div>`,
    source: `<div class={ui({ width: "full", maxWidth: tokens.breakpoint.sm })}><label class={label({})}><span>Canary traffic (%)</span><input type="range" min="0" max="100" step="25" value="50" data-range-live class={range({})}></label></div>`,
  },
  {
    name: "Disabled",
    html: `<div class="${ui({ width: "full", maxWidth: tokens.breakpoint.sm })}"><label class="${label({})}"><span>Traffic cap</span><input type="range" min="0" max="100" value="30" disabled data-range-live class="${range({})}"></label></div>`,
    source: `<div class={ui({ width: "full", maxWidth: tokens.breakpoint.sm })}><label class={label({})}><span>Traffic cap</span><input type="range" min="0" max="100" value="30" disabled data-range-live class={range({})}></label></div>`,
  },
];
