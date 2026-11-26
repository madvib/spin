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

      <Section id="model" title="The element is the component">
        <p class="max-w-prose">
          A primitive is a styled contract for an element the browser already
          understands. <code>&lt;button&gt;</code> keeps native behavior and
          semantics; Spin gives it the theme's typography, spacing, shape, color,
          focus, and state styles.
        </p>
        <p class="max-w-prose">
          There is no client runtime and no component API to learn. You write the
          tag you mean. The primitive supplies the visual decisions, and utilities
          handle layout around it.
        </p>
        <div class="my-4">
          <Specimen
            title="One is default. One names a variant. Both are still buttons."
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

      <Section id="ship" title={`${SHEET_COUNT} stylesheets, one import manifest`}>
        <p class="max-w-prose">
          Spin ships {SHEET_COUNT} primitive stylesheets for controls, surfaces,
          tables, dialogs, badges, alerts, and document typography. What your app
          builds is exactly what <code>spin/styles.css</code> imports.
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
          A new project can style every tag. An existing product can start with
          utilities only, opt into class mode, or import individual stylesheets as
          old CSS retires.
        </p>
        <div class="my-3 grid min-w-0 gap-3">
          <Code code={SNIPS.allOff} lang="css" title="Theme and utilities only" />
          <Code code={SNIPS.classMode} lang="css" title="Class-based opt-in" />
          <Code code={SNIPS.staged} lang="css" title="One primitive at a time" />
        </div>
        <p class="max-w-prose text-muted">
          Scope build checks and lints to migrated folders with <code>include</code>{" "}
          in <code>spin.ts</code>. The{" "}
          <A href="/docs/getting-started/paths">Adopting Spin</A> guide walks
          through the sequence.
        </p>
      </Section>

      <Section id="next" title="Use, vary, or replace">
        <p class="max-w-prose">
          Primitives spend the design system rather than owning a separate theme.
          Start with <A href="/docs/getting-started/design-systems">Design systems</A>{" "}
          for the model. <A href="/docs/primitives/using">Using primitives</A>{" "}
          covers variants and layout.{" "}
          <A href="/docs/primitives/custom-css">Custom primitives</A> covers
          copying or authoring a stylesheet.{" "}
          <A href="/docs/primitives/prose">Prose</A> covers readable document
          typography. The generated primitive list lives in{" "}
          <A href="/components?kind=primitives">the component catalog</A>.
        </p>
      </Section>
    </main>
  );
}
