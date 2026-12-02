/**
 * Primitives: semantic HTML with a designed baseline.
 */
import type { JSX } from "solid-js";
import { A } from "@solidjs/router";
import { PRIMITIVE_SHEETS } from "@spinjs/preset";
import { Code, PageHeader, Section, Specimen } from "../../../ui/index.ts";
import { PRIMITIVES_SNIPPETS as SNIPS } from "./primitives.snippets.ts";

const SHEET_COUNT = Object.keys(PRIMITIVE_SHEETS).length;

export default function PrimitivesOverview(): JSX.Element {
  return (
    <main class="flex flex-col">
      <PageHeader
        title="Primitives"
        lede="Semantic HTML with a designed baseline."
      />

      <Section id="model" title="Spin styles the element for you">
        <p class="max-w-prose">
          A primitive is Spin&apos;s CSS for one HTML element. The{" "}
          <code>button</code> primitive styles <code>&lt;button&gt;</code> with
          the theme&apos;s height, padding, rounded corners, focus ring, and
          colors; the <code>field</code> primitive gives{" "}
          <code>&lt;input&gt;</code>, <code>&lt;select&gt;</code>, and{" "}
          <code>&lt;textarea&gt;</code> their box, typography, and validity
          states. The browser keeps its native behavior and accessibility; Spin
          only decides how the element looks.
        </p>
        <p class="max-w-prose">
          There is no client runtime and no component API to learn. Write the
          tag, and the styles apply because <code>spin/styles.css</code>{" "}
          imports the primitive stylesheets. Utilities such as{" "}
          <code>flex</code> and <code>gap</code> handle layout around the
          element; tokens in the brand handle colors, type, and spacing.
        </p>
        <div class="my-4">
          <Specimen
            title="A default button and a primary button"
            code={`<button type="button" class="primary">Save change</button>
<button type="button">Cancel</button>`}
            preview={
              <div class="flex flex-wrap items-center gap-3">
                <button type="button" class="primary">Save change</button>
                <button type="button">Cancel</button>
              </div>
            }
          />
        </div>
      </Section>

      <Section id="form" title="A form built from plain tags">
        <p class="max-w-prose">
          Each label wraps its control, so clicking the text focuses the field.
          Fields render their own box and show validity through{" "}
          <code>aria-invalid</code>; buttons submit the form. The form stacks
          its rows with <code>flex flex-col gap-4</code>, and the inner{" "}
          <code>div</code> lines the buttons up with{" "}
          <code>flex flex-wrap gap-2</code>.
        </p>
        <div class="my-4">
          <Specimen
            title="Labels wrap each field; flex and gap stack the rows"
            code={SNIPS.form}
            preview={
              <form class="flex max-w-prose flex-col gap-4">
                <label><span>Service name</span><input type="text" value="checkout-api" /></label>
                <label><span>Target</span><select aria-label="Target"><option>production</option><option>staging</option></select></label>
                <label><span>Reason</span><textarea rows={2} placeholder="Why are you rolling back?" /></label>
                <div class="flex flex-wrap gap-2">
                  <button type="submit" class="primary">Deploy</button>
                  <button type="button" class="secondary">Save draft</button>
                </div>
              </form>
            }
          />
        </div>
        <p class="max-w-prose text-muted">
          <A href="/docs/primitives/using">Using primitives</A> shows how to
          pick variants, mark validity, and keep element styles separate from
          page layout.
        </p>
      </Section>

      <Section id="ship" title={`${SHEET_COUNT} stylesheets, one import manifest`}>
        <p class="max-w-prose">
          Spin ships {SHEET_COUNT} primitive stylesheets for controls, surfaces,
          tables, dialogs, badges, alerts, and document typography.{" "}
          <code>spin/styles.css</code> is the manifest: each{" "}
          <code>@import</code> line decides which layer the build includes, so
          what your app builds is exactly what that file imports.
        </p>
        <div class="my-3 grid min-w-0 gap-3">
          <Code code={SNIPS.appImport} lang="ts" title="Your app entry" />
          <Code code={SNIPS.entry} lang="css" title="spin/styles.css" />
        </div>
        <p class="max-w-prose">
          Delete an import and that stylesheet stays out. Add one and the element
          joins the build. There is no hidden registry to keep in sync.
        </p>
      </Section>

      <Section id="adoption" title="Adopt primitives without taking over the app">
        <p class="max-w-prose">
          A new project styles every tag. An existing product picks its pace:
          utilities only while old CSS still rules, class mode to opt elements in
          by hand, or one stylesheet at a time as old CSS retires.
        </p>
        <div class="my-3 grid min-w-0 gap-3">
          <Code code={SNIPS.allOff} lang="css" title="Theme and utilities only" />
          <Code code={SNIPS.classMode} lang="css" title="Class-based opt-in" />
          <Code code={SNIPS.staged} lang="css" title="One primitive at a time" />
        </div>
        <p class="max-w-prose">
          Utilities-only keeps every native tag unstyled until you are ready.
          Class mode styles only elements carrying the opt-in class, so a page
          migrates tag by tag. Staged imports retire old CSS one primitive at a
          time. All three read the same theme, so migrated and unmigrated pages
          still share colors, type, and spacing.
        </p>
        <p class="max-w-prose text-muted">
          Scope build checks and lints to migrated folders with <code>include</code>{" "}
          in <code>spin.ts</code>. The{" "}
          <A href="/docs/getting-started/paths">Adopting Spin</A> guide walks
          through the sequence.
        </p>
      </Section>

      <Section id="next" title="Use, vary, or replace">
        <p class="max-w-prose">
          Primitives read their values from the shared theme instead of defining separate colors or sizes.
          Start with <A href="/docs/getting-started/design-systems">Design systems</A>{" "}
          for the model. <A href="/docs/primitives/using">Using primitives</A>{" "}
          covers variants, discovery, and layout.{" "}
          <A href="/docs/primitives/custom-css">Custom primitives</A> covers
          copying or authoring a stylesheet.{" "}
          <A href="/docs/theme/long-form">Long-form content</A> covers readable
          document typography. The generated primitive list lives in{" "}
          <A href="/components?kind=primitives">the component catalog</A>.
        </p>
      </Section>
    </main>
  );
}
