/**
 * Using primitives: variants, theme ownership, and layout.
 */
import type { JSX } from "solid-js";
import { A } from "@solidjs/router";
import { PageHeader, Section, Specimen } from "../../../ui/index.ts";
import { PRIMITIVES_SNIPPETS as SNIPS } from "./primitives.snippets.ts";

export default function PrimitivesUsing(): JSX.Element {
  return (
    <main class="flex flex-col">
      <PageHeader
        title="Using primitives"
        lede="Write the tag, choose a variant, and let the theme own the design."
      />

      <Section id="tags" title="Start with native semantics">
        <p class="max-w-prose">
          Use <code>&lt;button&gt;</code> for an action, <code>&lt;input&gt;</code>{" "}
          for a field, and <code>&lt;table&gt;</code> for tabular data. The browser
          supplies behavior and accessibility semantics; the primitive supplies the
          visual baseline.
        </p>
        <div class="my-4">
          <Specimen
            title="Three treatments, one button stylesheet"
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

      <Section id="variants" title="Variants are a closed class vocabulary">
        <p class="max-w-prose">
          Each primitive declares the treatments it supports. Buttons accept{" "}
          <code>primary</code>, <code>secondary</code>, <code>ghost</code>, and
          size steps such as <code>s-sm</code>. Add one when you need a different
          posture; leave it off for the default.
        </p>
        <p class="max-w-prose">
          These names are ordinary classes in markup and a closed vocabulary in
          tooling. Editors can suggest them, and the build catches a name that does
          not belong to the element.
        </p>
      </Section>

      <Section id="theme" title="Change the design once, not on every tag">
        <p class="max-w-prose">
          If every primary button should change color, change{" "}
          <code>color.primary</code> in the brand. If controls should be rounder,
          change <code>radius.control</code>. If labels need a different voice,
          change <code>font.style.label</code>.
        </p>
        <p class="max-w-prose">
          The primitive keeps spending the same token, so every instance follows.
          Studio is the visual way to make that change; the JSON file is the same
          contract in code.
        </p>
      </Section>

      <Section id="layout" title="The primitive owns appearance; utilities own placement">
        <p class="max-w-prose">
          Padding inside a control, its border, focus ring, and typography belong to
          the primitive. Margin, grid placement, width, and position belong to the
          layout. Compose those with atomic utilities instead of reopening the
          primitive's visual decisions.
        </p>
        <div class="my-4">
          <Specimen
            title="The control keeps its design; mt-4 changes only placement"
            code={SNIPS.overrides}
            preview={<button type="button" class="primary mt-4">Save change</button>}
          />
        </div>
        <p class="max-w-prose text-muted">
          If the primitive itself needs to change,{" "}
          <A href="/docs/primitives/custom-css">copy or replace its stylesheet</A>.
        </p>
      </Section>
    </main>
  );
}
