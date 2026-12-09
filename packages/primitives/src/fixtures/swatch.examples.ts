import { swatch } from "@spinjs/primitives";
import { ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";
import type { ClassDoc } from "./example.ts";

export interface SwatchExample {
  readonly name: string;
  readonly html: string;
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
  },
  {
    name: "Sized variants",
    html: row(
      `          <swatch style="--swatch: #ef4444" class="${swatch({ size: "sm" })}" aria-label="small"></swatch>
          <swatch style="--swatch: #22c55e" class="${swatch({ size: "md" })}" aria-label="medium"></swatch>
          <swatch style="--swatch: #eab308" class="${swatch({ size: "lg" })}" aria-label="large"></swatch>`,
    ),
  },
];
