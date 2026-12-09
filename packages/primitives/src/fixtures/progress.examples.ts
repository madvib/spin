import { label, progress } from "@spinjs/primitives";
import { ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";
/**
 * Progress examples — the markup a consumer writes, beside the rule that
 * styles it.
 *
 * A bare `<progress>>` carries the base; the tag is the opt-in.
 * There is no `progress` class and never was one. Every class used here
 * resolves against the preset's own catalog; the self-resolution test fails
 * the suite if an example demonstrates what the package cannot do.
 */

import type { ClassDoc } from "./example.ts";

export const PROGRESS_CLASSES: readonly ClassDoc[] = [
  {
    name: "progress({})",
    kind: "Base",
    description: "Native bar for work with a known end",
  },
  {
    name: 'indeterminate: "true"',
    kind: "Variant",
    description: "Sweeping bar for work with no measurable end",
  },
];

export interface ProgressExample {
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

export const progressFixtureNote =
  "A native bar with a real value and a real indeterminate state. An indeterminate bar sweeps, because a static empty bar reads as a failure to load.";

export const PROGRESS_EXAMPLES: readonly ProgressExample[] = [
  {
    name: "Values",
    html: `<div class="${ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[2] })}">
          <label class="${label({})}"><span>Fetched 12 of 12 images</span><progress value="100" max="100" class="${progress({})}"></progress></label>
          <label class="${label({})}"><span>Rolled out to 6 of 12 regions</span><progress value="50" max="100" class="${progress({})}"></progress></label>
          <label class="${label({})}"><span>Waiting for the canary verdict</span><progress class="${progress({})}"></progress></label>
        </div>`,
    source: `<div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[2] })}>
          <label class={label({})}><span>Fetched 12 of 12 images</span><progress value="100" max="100" class={progress({})}></progress></label>
          <label class={label({})}><span>Rolled out to 6 of 12 regions</span><progress value="50" max="100" class={progress({})}></progress></label>
          <label class={label({})}><span>Waiting for the canary verdict</span><progress class={progress({})}></progress></label>
        </div>`,
  },
  {
    name: "Indeterminate · the class",
    html: `<div class="${ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[2] })}">
          <label class="${label({})}"><span>Rebalancing shard replicas</span><progress class="${progress({ indeterminate: "true" })}"></progress></label>
        </div>`,
    source: `<div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[2] })}>
          <label class={label({})}><span>Rebalancing shard replicas</span><progress class={progress({ indeterminate: "true" })}></progress></label>
        </div>`,
  },
];
