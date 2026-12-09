import { swatch } from "@spinjs/primitives";
import { ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";
import type { ClassDoc } from "./example.ts";

export interface SwatchExample {
  readonly name: string;
  readonly html: string;
  /**
   * The authored snippet shown in the Code tab: the typed calls as a
   * consumer writes them, before compilation. `html` is the built output
   * the Preview renders; `source` is what a reader copies. The fill
   * itself is data, so it stays the `--swatch` custom property it is on
   * main: a theme token would repaint the labelled palette per theme.
   */
  readonly source?: string;
}

const row = (inner: string): string =>
  `<div class="${ui({ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: tokens.spacing[2] })}">
${inner}
        </div>`;

export const swatchFixtureNote =
  "A bordered dot painted from --swatch; size via s-sm/s-md/s-lg.";

export const SWATCH_CLASSES: readonly ClassDoc[] = [
  {
    name: "swatch({})",
    kind: "Base",
    description: "Color dot; bordered shape painted from the --swatch variable",
  },
  {
    name: 'size: "sm"',
    kind: "Variant",
    description: "Small dot for inline rows and legends",
  },
  {
    name: 'size: "md"',
    kind: "Variant",
    description: "Default dot size",
  },
  {
    name: 'size: "lg"',
    kind: "Variant",
    description: "Large dot for palettes and pickers",
  },
];

export const SWATCH_EXAMPLES: readonly SwatchExample[] = [
  {
    name: "Dot in a list row",
    html: row(
      `          <swatch style="--swatch: #3b82f6" class="${swatch({ size: "md" })}" aria-label="blue"></swatch>
          <span>Primary</span>`,
    ),
    source: `<div class={ui({ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: tokens.spacing[2] })}>
          <swatch style="--swatch: #3b82f6" class={swatch({ size: "md" })} aria-label="blue"></swatch>
          <span>Primary</span>
        </div>`,
  },
  {
    name: "Palette",
    html: row(
      `          <swatch style="--swatch: #3b82f6" class="${swatch({ size: "lg" })}" aria-label="blue"></swatch>
          <swatch style="--swatch: #22c55e" class="${swatch({ size: "lg" })}" aria-label="green"></swatch>
          <swatch style="--swatch: #eab308" class="${swatch({ size: "lg" })}" aria-label="yellow"></swatch>
          <swatch style="--swatch: #ef4444" class="${swatch({ size: "lg" })}" aria-label="red"></swatch>
          <swatch style="--swatch: #a855f7" class="${swatch({ size: "lg" })}" aria-label="purple"></swatch>`,
    ),
    source: `<div class={ui({ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: tokens.spacing[2] })}>
          <swatch style="--swatch: #3b82f6" class={swatch({ size: "lg" })} aria-label="blue"></swatch>
          <swatch style="--swatch: #22c55e" class={swatch({ size: "lg" })} aria-label="green"></swatch>
          <swatch style="--swatch: #eab308" class={swatch({ size: "lg" })} aria-label="yellow"></swatch>
          <swatch style="--swatch: #ef4444" class={swatch({ size: "lg" })} aria-label="red"></swatch>
          <swatch style="--swatch: #a855f7" class={swatch({ size: "lg" })} aria-label="purple"></swatch>
        </div>`,
  },
  {
    name: "Sized variants",
    html: row(
      `          <swatch style="--swatch: #ef4444" class="${swatch({ size: "sm" })}" aria-label="small"></swatch>
          <swatch style="--swatch: #22c55e" class="${swatch({ size: "md" })}" aria-label="medium"></swatch>
          <swatch style="--swatch: #eab308" class="${swatch({ size: "lg" })}" aria-label="large"></swatch>`,
    ),
    source: `<div class={ui({ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: tokens.spacing[2] })}>
          <swatch style="--swatch: #ef4444" class={swatch({ size: "sm" })} aria-label="small"></swatch>
          <swatch style="--swatch: #22c55e" class={swatch({ size: "md" })} aria-label="medium"></swatch>
          <swatch style="--swatch: #eab308" class={swatch({ size: "lg" })} aria-label="large"></swatch>
        </div>`,
  },
];
