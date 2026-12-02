/**
 * Using primitives: variants, discovery, theme ownership, and layout.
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
        lede="Write the tag, choose a variant, and let the theme own the design."
      />

      <Section id="tags" title="Pick the tag that matches the meaning">
        <p class="max-w-prose">
          Use <code>&lt;button&gt;</code> for an action, <code>&lt;input&gt;</code>{" "}
          for a field, and <code>&lt;table&gt;</code> for tabular data. The browser
          supplies behavior and accessibility semantics; the primitive supplies the
          visual baseline. A bare tag with no class is already the default
          treatment — variants only change how it looks.
        </p>
        <div class="my-4">
          <Specimen
            title="Treatments are classes on the tag, not components"
            code={`<button type="button" class="primary">Save change</button>
<button type="button" class="secondary">Cancel</button>
<button type="button" class="danger">Delete service</button>
<button type="button" class="ghost s-sm">Dismiss</button>`}
            preview={
              <div class="flex flex-wrap items-center gap-3">
                <button type="button" class="primary">Save change</button>
                <button type="button" class="secondary">Cancel</button>
                <button type="button" class="danger">Delete service</button>
                <button type="button" class="ghost s-sm">Dismiss</button>
              </div>
            }
          />
        </div>
        <p class="max-w-prose">
          Fields follow the same rule: <code>&lt;input&gt;</code>,{" "}
          <code>&lt;select&gt;</code>, and <code>&lt;textarea&gt;</code> carry the
          box, with <code>s-sm</code> and <code>s-lg</code> for size and{" "}
          <code>bare</code> to strip the chrome. Validity is an attribute, not a
          class — <code>aria-invalid="true"</code> marks a failed field.
        </p>
        <div class="my-3">
          <Code code={SNIPS.validity} lang="html" title="Validity is a state, not a variant" />
        </div>
      </Section>

      <Section id="variants" title="Variants are a fixed set of classes">
        <p class="max-w-prose">
          Each primitive declares the treatments it supports. Buttons accept
          tones such as <code>primary</code>, <code>secondary</code>,{" "}
          <code>contrast</code>, <code>danger</code>, <code>outline</code>,{" "}
          <code>ghost</code>, and <code>subtle</code>; sizes <code>s-xs</code>,{" "}
          <code>s-sm</code>, and <code>s-lg</code>; and modifiers like{" "}
          <code>icon</code> for square icon-only buttons and <code>bare</code>{" "}
          for a full reset. Add one when you need a different look; leave it
          off for the default.
        </p>
        <p class="max-w-prose">
          These names are ordinary classes in markup and a fixed set in
          tooling. Editors can suggest them, and the build reports classes it
          cannot resolve. To see which variants an element supports, check
          the catalog, the CLI list, or editor suggestions — all three read the
          same contract.
        </p>
      </Section>

      <Section id="discovery" title="Find the variants that exist">
        <p class="max-w-prose">
          Discover a primitive's contract three ways: browse the live specimens in{" "}
          <A href="/components?kind=primitives">the component catalog</A>, list
          the shipped set from the command line, or lean on editor suggestions
          backed by the same contract the build enforces.
        </p>
        <div class="my-3">
          <Code code={SNIPS.listCmd} lang="bash" title="List the shipped primitives" />
        </div>
        <p class="max-w-prose">
          The catalog shows every variant with example markup you can copy; the
          CLI names every primitive you can import, copy, or diff. Guessing a
          class name is the slowest path — look it up first.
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
          The primitive keeps reading the same token, so every instance follows.
          Studio is the visual way to make that change; the JSON file is the same
          contract in code. Reach for a per-instance utility when one placement
          differs — reach for the theme when the design itself differs.
        </p>
      </Section>

      <Section id="layout" title="Primitives style the element; utilities position it">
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
        <p class="max-w-prose">
          Theme tokens carry the shared design, utilities on the markup handle
          instance layout, and only a genuinely new visual design needs its own
          stylesheet. If the primitive itself needs
          to change,{" "}
          <A href="/docs/primitives/custom-css">copy or replace its stylesheet</A>.
        </p>
      </Section>
    </main>
  );
}
