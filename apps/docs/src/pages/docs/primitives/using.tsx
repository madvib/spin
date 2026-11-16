/**
 * Using primitives: tags, variants, theme dials, and the boundary between
 * theme-owned paint and author-owned layout.
 */
import type { JSX } from "solid-js";
import { A } from "@solidjs/router";
import { Code, PageHeader, Section, Specimen } from "../../../ui/index.ts";
import { PRIMITIVES_SNIPPETS as SNIPS } from "./primitives.snippets.ts";

export default function PrimitivesUsing(): JSX.Element {
  return (
    <main class="flex flex-col">
      <PageHeader
        title="Using primitives"
        lede="Write the element you mean, choose a variant when you need one, and spend utilities only on layout the primitive does not own."
      />

      <Section id="tags" title="Start with the tag">
        <p class="max-w-prose">
          The tag is the component. A bare <code>&lt;button&gt;</code> is already
          a complete control; <code>&lt;input&gt;</code>,{" "}
          <code>&lt;table&gt;</code>, and <code>&lt;h1&gt;</code> arrive with
          their own theme-backed typography and surface. The primitive owns
          paint, type, spacing inside the control, corners, edge, and elevation.
        </p>
        <div class="my-4">
          <Specimen
            title="Buttons, with and without variants"
            code={SNIPS.markup}
            preview={
              <div class="flex flex-wrap items-center gap-3">
                <button type="button" class="primary s-sm">Save change</button>
                <button type="button" class="secondary">Cancel</button>
                <button type="button" class="ghost icon s-sm" aria-label="Refresh">
                  <span class="i-lucide-refresh-cw" aria-hidden="true" />
                </button>
              </div>
            }
          />
        </div>
      </Section>

      <Section id="variants" title="Variants">
        <p class="max-w-prose">
          A variant is a closed class name declared by the primitive, such as{" "}
          <code>primary</code>, <code>secondary</code>, <code>ghost</code>, or the
          size step <code>s-sm</code>. It is a selector branch in the same sheet
          as the base element — not a separate rule that has to be installed.
          The derived variant list is what the lints allow and what Studio
          displays.
        </p>
        <div class="my-3">
          <Code code={SNIPS.variantAttribute} lang="html" title="The equivalent variant attribute" />
        </div>
        <p class="max-w-prose">
          Both spellings are legal: <code>class="primary"</code> and{" "}
          <code>variant="primary"</code> wear the same tone. Use the attribute
          when the variant is data; use the class when it is authoring detail.
        </p>
      </Section>

      <Section id="layout" title="What you still own">
        <p class="max-w-prose">
          Positioning and surrounding rhythm are utilities. Add{" "}
          <code>mt-4</code>, <code>flex</code>, or <code>w-full</code> freely —
          those properties are not claimed by the button primitive. Change how
          the button itself looks by changing its theme tokens (
          <code>color.primary</code>, <code>radius.control</code>,{" "}
          <code>font.style.label</code>) in your brand file, not by restating
          paint classes on the element.
        </p>
        <div class="my-4">
          <Specimen
            title="Primitive paint plus author layout"
            code={SNIPS.overrides}
            preview={
              <button type="button" class="primary mt-4">Save change</button>
            }
          />
        </div>
        <p class="max-w-prose">
          When the primitive cannot express what you need at all, write a{" "}
          <A href="/docs/primitives/custom-css">custom CSS primitive</A> or
          replace the shipped one.
        </p>
      </Section>
    </main>
  );
}
