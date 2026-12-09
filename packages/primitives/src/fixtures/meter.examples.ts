import { label, meter } from "@spinjs/primitives";
import { ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";
/**
 * Meter examples — the markup a consumer writes, beside the rule that
 * styles it.
 *
 * A bare `<meter>>` carries the base; the tag is the opt-in, and there is
 * no `meter` class. The bands are the platform's: `low` and `high` divide
 * the range and `optimum` points at the good side, so which of the three
 * fills a gauge shows is decided by the attributes, never by the author
 * picking a colour.
 */

import type { ClassDoc } from "./example.ts";

export const METER_CLASSES: readonly ClassDoc[] = [
  {
    name: "meter({})",
    kind: "Base",
    description: "Native gauge over a known range; the platform classifies the value via low, high, and optimum",
  },
];

export interface MeterExample {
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

export const meterFixtureNote =
  "A gauge over a known range: the platform classifies the value against `low`, `high` and `optimum`; the fills are the theme's semantic colors.";

export const METER_EXAMPLES: readonly MeterExample[] = [
  {
    name: "Bands · optimum, suboptimum, even less good",
    html: `<div class="${ui({ display: "flex", width: "full", flexDirection: "column", gap: tokens.spacing[2] })}"><meter value="90" min="0" max="100" low="40" high="70" optimum="90" class="${meter({})}"></meter>
        <meter value="55" min="0" max="100" low="40" high="70" optimum="90" class="${meter({})}"></meter>
        <meter value="10" min="0" max="100" low="40" high="70" optimum="90" class="${meter({})}"></meter></div>`,
    source: `<div class={ui({ display: "flex", width: "full", flexDirection: "column", gap: tokens.spacing[2] })}><meter value="90" min="0" max="100" low="40" high="70" optimum="90" class={meter({})}></meter>
        <meter value="55" min="0" max="100" low="40" high="70" optimum="90" class={meter({})}></meter>
        <meter value="10" min="0" max="100" low="40" high="70" optimum="90" class={meter({})}></meter></div>`,
  },
  {
    name: "Default range · value only",
    html: `<meter value="0.75" class="${meter({})}"></meter>`,
    source: `<meter value="0.75" class={meter({})}></meter>`,
  },
  {
    name: "Labeled capacity",
    html: `<div class="${ui({ width: "full" })}"><label class="${label({})}"><span>Storage used (75%)</span><meter value="75" min="0" max="100" low="60" high="85" optimum="20" class="${meter({})}"></meter></label></div>`,
    source: `<div class={ui({ width: "full" })}><label class={label({})}><span>Storage used (75%)</span><meter value="75" min="0" max="100" low="60" high="85" optimum="20" class={meter({})}></meter></label></div>`,
  },
];
