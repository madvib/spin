import { loader } from "@spinjs/primitives";
import { cx, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";
/**
 * Loader examples — the markup a consumer writes, beside the rule that
 * styles it.
 *
 * A bare `<loader>` element carries the base ring; sizes step the ring
 * and its stroke together. Every class used here resolves against the
 * preset's own catalog; the self-resolution test fails the suite if an
 * example demonstrates what the package cannot do.
 */

import type { ClassDoc, FixtureExample } from "./example.ts";

export const LOADER_CLASSES: readonly ClassDoc[] = [
  {
    name: "loader({})",
    kind: "Base",
    description: "Spinning ring in the primary color on a border track",
  },
  {
    name: 'size: "sm" | "md" | "lg"',
    kind: "Variant",
    description: "Ring and stroke step together",
  },
];

export type LoaderExample = FixtureExample;

export const loaderFixtureNote =
  "A spinner for work with no measurable end and no room for a bar. Pair it with text for screen readers; the ring itself is decorative.";

export const LOADER_EXAMPLES: readonly LoaderExample[] = [
  {
    name: "Sizes",
    html: `<div class="${cx(ui({ display: "flex", alignItems: "center", gap: tokens.spacing[4] }))}">
          <span role="status" aria-label="Loading" class="${loader({ size: "sm" })}"></span>
          <span role="status" aria-label="Loading" class="${loader({})}"></span>
          <span role="status" aria-label="Loading" class="${loader({ size: "lg" })}"></span>
        </div>`,
    source: `<div class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[4] })}>
          <span role="status" aria-label="Loading" class={loader({ size: "sm" })}></span>
          <span role="status" aria-label="Loading" class={loader({})}></span>
          <span role="status" aria-label="Loading" class={loader({ size: "lg" })}></span>
        </div>`,
  },
];
