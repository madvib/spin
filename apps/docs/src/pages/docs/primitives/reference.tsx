/**
 * Primitives reference, read from the derived manifest so it cannot drift.
 */
import type { JSX } from "solid-js";
import { For } from "solid-js";
import { primitiveComponents } from "@spinjs/preset";
import { PageHeader, Section } from "../../../ui/index.ts";

const ROWS = Object.values(primitiveComponents)
  .filter((component) => component.category !== undefined)
  .sort((a, b) => a.name.localeCompare(b.name));

const CELL = "min-w-0 p-2 break-words type-code text-muted";

export default function PrimitivesReference(): JSX.Element {
  return (
    <main class="flex flex-col">
      <PageHeader
        title="Primitives reference"
        lede="Every primitive, the tags it claims, the variants it declares, and the theme tokens it asks you to decide. Generated from the same manifest as Studio and the agent skill."
      />

      <Section id="catalog" title="The catalog">
        <p class="max-w-prose">
          The tag list is what the primitive paints. The variants are the closed
          class names it supports. The token column lists decisions a brand file
          must make when the primitive needs one.
        </p>
        <div class="min-w-0" role="table" aria-label="Primitive catalog">
          <div class="flex border-b" role="row">
            <div class="w-24 shrink-0 p-2 type-label">Primitive</div>
            <div class="w-1/4 shrink-0 p-2 type-label">Tags</div>
            <div class="w-1/2 shrink-0 p-2 type-label">Variants</div>
            <div class="min-w-0 flex-1 p-2 type-label">Brand tokens</div>
          </div>
          <For each={ROWS}>
            {(component) => (
              <div class="flex border-b" role="row">
                <div class="w-24 shrink-0 p-2 type-code text-primary" role="cell">
                  {component.name}
                </div>
                <div class={`${CELL} w-1/4 shrink-0`} role="cell">
                  {component.tags.map((tag) => `<${tag}>`).join(" ")}
                </div>
                <div class={`${CELL} w-1/2 shrink-0`} role="cell">
                  {component.variants.join(" ")}
                </div>
                <div class={CELL} role="cell">
                  {component.component.map((token) => token.path).join(" ")}
                </div>
              </div>
            )}
          </For>
        </div>
      </Section>
    </main>
  );
}
