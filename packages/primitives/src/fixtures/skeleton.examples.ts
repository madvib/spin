import { skeleton } from "@spinjs/primitives";
import { cx, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";
/**
 * Skeleton examples — the markup a consumer writes, beside the rule that
 * styles it.
 *
 * A skeleton is class-entry and element-agnostic: any element carrying
 * `skeleton` is a placeholder block, and it keeps that meaning wherever it is
 * put. The variants shape the block into the thing it waits for — a line of
 * copy, a face — and the size itself is the consumer's, because only the
 * consumer knows how big the content will be. Every class used here resolves
 * against the preset's own catalog; the self-resolution test fails the suite
 * if an example demonstrates what the package cannot do.
 */

import type { ClassDoc } from "./example.ts";

export const SKELETON_CLASSES: readonly ClassDoc[] = [
  {
    name: "skeleton({})",
    kind: "Base",
    description: "Pulsing placeholder block; the size is the consumer's",
  },
  {
    name: 'shape: "text"',
    kind: "Variant",
    description: "Line-height block that stands in for a line of copy",
  },
  {
    name: 'shape: "circle"',
    kind: "Variant",
    description: "Face-sized circle for avatar slots",
  },
];

export interface SkeletonExample {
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

export const skeletonFixtureNote =
  "A placeholder block that pulses — no JavaScript. `skeleton-text` takes a line's height, `skeleton-circle` is face-sized.";

export const SKELETON_EXAMPLES: readonly SkeletonExample[] = [
  {
    name: "Skeleton · a card waiting for its release",
    html: `        <div class="${ui({ display: "flex", width: "full", maxWidth: tokens.breakpoint.sm, flexDirection: "column", gap: tokens.spacing[2] })}">
          <div class="${cx(skeleton({}), ui({ height: tokens.spacing[36], width: "full" }))}"></div>
          <div class="${cx(skeleton({}), skeleton({ shape: "text" }), ui({ width: "3/4" }))}"></div>
          <div class="${cx(skeleton({}), skeleton({ shape: "text" }))}"></div>
          <div class="${cx(skeleton({}), skeleton({ shape: "text" }))}"></div>
        </div>`,
    source: `        <div class={ui({ display: "flex", width: "full", maxWidth: tokens.breakpoint.sm, flexDirection: "column", gap: tokens.spacing[2] })}>
          <div class={cx(skeleton({}), ui({ height: tokens.spacing[36], width: "full" }))}></div>
          <div class={cx(skeleton({}), skeleton({ shape: "text" }), ui({ width: "3/4" }))}></div>
          <div class={cx(skeleton({}), skeleton({ shape: "text" }))}></div>
          <div class={cx(skeleton({}), skeleton({ shape: "text" }))}></div>
        </div>`,
  },
  {
    name: "Skeleton · text lines and their spacing",
    html: `        <div class="${ui({ width: "full" })}">
          <div class="${cx(skeleton({}), skeleton({ shape: "text" }))}"></div>
          <div class="${cx(skeleton({}), skeleton({ shape: "text" }))}"></div>
          <div class="${cx(skeleton({}), skeleton({ shape: "text" }))}"></div>
        </div>`,
    source: `        <div class={ui({ width: "full" })}>
          <div class={cx(skeleton({}), skeleton({ shape: "text" }))}></div>
          <div class={cx(skeleton({}), skeleton({ shape: "text" }))}></div>
          <div class={cx(skeleton({}), skeleton({ shape: "text" }))}></div>
        </div>`,
  },
  {
    name: "Skeleton · a circle beside two lines",
    html: `        <div class="${ui({ display: "flex", width: "full", alignItems: "center", gap: tokens.spacing[2] })}">
          <div class="${cx(skeleton({}), skeleton({ shape: "circle" }))}"></div>
          <div class="${ui({ display: "flex", flexGrow: 1, flexDirection: "column" })}">
            <div class="${cx(skeleton({}), skeleton({ shape: "text" }))}"></div>
            <div class="${cx(skeleton({}), skeleton({ shape: "text" }))}"></div>
          </div>
        </div>`,
    source: `        <div class={ui({ display: "flex", width: "full", alignItems: "center", gap: tokens.spacing[2] })}>
          <div class={cx(skeleton({}), skeleton({ shape: "circle" }))}></div>
          <div class={ui({ display: "flex", flexGrow: 1, flexDirection: "column" })}>
            <div class={cx(skeleton({}), skeleton({ shape: "text" }))}></div>
            <div class={cx(skeleton({}), skeleton({ shape: "text" }))}></div>
          </div>
        </div>`,
  },
];
