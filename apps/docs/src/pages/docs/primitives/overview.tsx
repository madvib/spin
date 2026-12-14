/**
 * Primitives: semantic HTML with a designed baseline.
 */
import type { JSX } from "solid-js";
import { A } from "@solidjs/router";
import { primitiveContracts } from "@spinjs/primitives/contracts";
import { Code } from "@docs/ui/code-frame.tsx";
import { PageHeader, Section } from "@docs/ui/page-header.tsx";
import { Specimen } from "@docs/ui/specimen.tsx";
import { PRIMITIVES_SNIPPETS as SNIPS } from "./primitives.snippets.ts";
import { ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "minimal-ui/tokens";
import { button, field } from "minimal-ui/primitives";

const PRIMITIVE_COUNT = Object.keys(primitiveContracts).length;

export default function PrimitivesOverview(): JSX.Element {
  return (
    <main class={ui({ display: "flex", flexDirection: "column" })}>
      <PageHeader title="Primitives" lede="Semantic HTML with a designed baseline." />

      <Section id="model" title="Spin styles the element for you">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          A primitive is Spin&apos;s CSS for one HTML element. The <code class={ui({ textStyle: "code" })}>button</code> primitive
          styles <code class={ui({ textStyle: "code" })}>&lt;button&gt;</code> with the theme&apos;s height, padding, rounded corners,
          focus ring, and colors; the <code class={ui({ textStyle: "code" })}>field</code> primitive gives <code class={ui({ textStyle: "code" })}>&lt;input&gt;</code>,{" "}
          <code class={ui({ textStyle: "code" })}>&lt;select&gt;</code>, and <code class={ui({ textStyle: "code" })}>&lt;textarea&gt;</code> their box, typography, and
          validity states. The browser keeps its native behavior and accessibility; Spin only
          decides how the element looks.
        </p>
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          A primitive is a typed call that returns its classes:{" "}
          <code class={ui({ textStyle: "code" })}>button({"{"} tone: "primary" {"}"})</code>. The build compiles the definitions
          behind the calls you make — nothing is imported as a stylesheet, and an unused primitive
          costs nothing. Utilities such as <code class={ui({ textStyle: "code" })}>ui({"{"} display: "flex" {"}"})</code> handle layout
          around the element; tokens in the brand handle colors, type, and spacing.
        </p>
        <div class={ui({ marginBlock: tokens.spacing[4] })}>
          <Specimen
            title="A default button and a primary button"
            code={`<button type="button" class={button({ tone: "primary" })}>Save change</button>
<button type="button" class={button({})}>Cancel</button>`}
            preview={
              <div
                class={ui({
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  gap: tokens.spacing[3],
                })}
              >
                <button type="button" class={button({ tone: "primary" })}>
                  Save change
                </button>
                <button type="button" class={button({})}>Cancel</button>
              </div>
            }
          />
        </div>
      </Section>

      <Section id="form" title="A form built from plain tags">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Each label wraps its control, so clicking the text focuses the field. Fields render their
          own box and show validity through <code class={ui({ textStyle: "code" })}>aria-invalid</code>; buttons submit the form. The
          form stacks its rows with <code class={ui({ textStyle: "code" })}>flex flex-col gap-4</code>, and the inner <code class={ui({ textStyle: "code" })}>div</code>{" "}
          lines the buttons up with <code class={ui({ textStyle: "code" })}>flex flex-wrap gap-2</code>.
        </p>
        <div class={ui({ marginBlock: tokens.spacing[4] })}>
          <Specimen
            title="Labels wrap each field; flex and gap stack the rows"
            code={SNIPS.form}
            preview={
              <form
                class={ui({
                  display: "flex",
                  maxWidth: tokens.prose.measure,
                  flexDirection: "column",
                  gap: tokens.spacing[4],
                })}
              >
                <label class={ui({ textStyle: "label" })}>
                  <span>Service name</span>
                  <input type="text" value="checkout-api" class={field({})} />
                </label>
                <label class={ui({ textStyle: "label" })}>
                  <span>Target</span>
                  <select aria-label="Target" class={field({})}>
                    <option>production</option>
                    <option>staging</option>
                  </select>
                </label>
                <label class={ui({ textStyle: "label" })}>
                  <span>Reason</span>
                  <textarea rows={2} placeholder="Why are you rolling back?" />
                </label>
                <div class={ui({ display: "flex", flexWrap: "wrap", gap: tokens.spacing[2] })}>
                  <button type="submit" class={button({ tone: "primary" })}>
                    Deploy
                  </button>
                  <button type="button" class={button({ tone: "secondary" })}>
                    Save draft
                  </button>
                </div>
              </form>
            }
          />
        </div>
        <p class={ui({ maxWidth: tokens.prose.measure, color: tokens.color.text_muted })}>
          <A href="/docs/primitives/using">Using primitives</A> shows how to pick variants, mark
          validity, and keep element styles separate from page layout.
        </p>
      </Section>

      <Section id="ship" title={`${PRIMITIVE_COUNT} recipes, compiled from your calls`}>
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Spin ships {PRIMITIVE_COUNT} primitive recipes for controls, surfaces, tables, dialogs,
          badges, alerts, and document typography. Import the calls you use; the plugin compiles
          the definitions behind them against your brand's tokens. No stylesheet manifest to edit,
          and no hidden registry to keep in sync.
        </p>
        <div
          class={ui({
            marginBlock: tokens.spacing[3],
            display: "grid",
            minWidth: 0,
            gap: tokens.spacing[3],
          })}
        >
          <Code code={SNIPS.appImport} lang="ts" title="Your app entry" />
          <Code code={SNIPS.typed} lang="ts" title="Calling a primitive" />
        </div>
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Stop calling a primitive and its styles leave the build. The design system decides which
          recipes exist; your app decides which ones it uses.
        </p>
      </Section>

      <Section id="adoption" title="Adopt primitives without taking over the app">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          A new project calls primitives everywhere. An existing product picks its pace: utilities
          only while old CSS still rules, then call primitives element by element as old CSS
          retires.
        </p>
        <div
          class={ui({
            marginBlock: tokens.spacing[3],
            display: "grid",
            minWidth: 0,
            gap: tokens.spacing[3],
          })}
        >
          <Code code={SNIPS.typed} lang="ts" title="Call a primitive" />
          <Code code={SNIPS.vendor} lang="bash" title="Vendor when it must differ" />
        </div>
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Utilities-only keeps every native tag unstyled until you are ready. Calling a primitive
          adopts that element everywhere you call it, so a page migrates tag by tag. When a
          shipped recipe must differ, vendor it: the copy lands in your primitives directory and
          overrides the shipped definition by name, tracked against upstream. All of it reads the
          same theme, so migrated and unmigrated pages still share colors, type, and spacing.
        </p>
        <p class={ui({ maxWidth: tokens.prose.measure, color: tokens.color.text_muted })}>
          Scope build checks and lints to migrated folders with <code class={ui({ textStyle: "code" })}>include</code> in{" "}
          <code class={ui({ textStyle: "code" })}>spin.ts</code>. The <A href="/docs/getting-started/paths">Adopting Spin</A> guide
          walks through the sequence.
        </p>
      </Section>

      <Section id="next" title="Use, vary, or replace">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Primitives read their values from the shared theme instead of defining separate colors or
          sizes. Start with <A href="/docs/getting-started/design-systems">Design systems</A> for
          the model. <A href="/docs/primitives/using">Using primitives</A> covers variants,
          discovery, and layout. <A href="/docs/primitives/custom-css">Custom primitives</A> covers
          copying or authoring a definition. <A href="/docs/theme/long-form">Long-form content</A>{" "}
          covers readable document typography. The generated primitive list lives in{" "}
          <A href="/components?kind=primitives">the component catalog</A>.
        </p>
      </Section>
    </main>
  );
}
