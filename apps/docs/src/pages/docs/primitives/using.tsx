/**
 * Using primitives: variants, discovery, theme ownership, and layout.
 */
import type { JSX } from "solid-js";
import { A } from "@solidjs/router";
import { Code } from "@docs/ui/code-frame.tsx";
import { PageHeader, Section } from "@docs/ui/page-header.tsx";
import { Specimen } from "@docs/ui/specimen.tsx";
import { PRIMITIVES_SNIPPETS as SNIPS } from "./primitives.snippets.ts";
import { cx, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "minimal-ui/tokens";
import { button } from "minimal-ui/primitives";

export default function PrimitivesUsing(): JSX.Element {
  return (
    <main class={ui({ display: "flex", flexDirection: "column" })}>
      <PageHeader
        title="Using primitives"
        lede="Write the tag, choose a variant, and let the theme own the design."
      />

      <Section id="tags" title="Pick the tag that matches the meaning">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Use <code class={ui({ textStyle: "code" })}>&lt;button&gt;</code> for an action, <code class={ui({ textStyle: "code" })}>&lt;input&gt;</code> for a field, and{" "}
          <code class={ui({ textStyle: "code" })}>&lt;table&gt;</code> for tabular data. The browser supplies behavior and
          accessibility semantics. Call <code>button()</code> on a button to get its default Spin
          styles. Pass options when you want a different look.
        </p>
        <div class={ui({ marginBlock: tokens.spacing[4] })}>
          <Specimen
            title="Choose the tone and size for each action"
            code={`<button type="button" class={button({ tone: "primary" })}>Save change</button>
<button type="button" class={button({ tone: "secondary" })}>Cancel</button>
<button type="button" class={button({ tone: "danger" })}>Delete service</button>
<button type="button" class={button({ tone: "ghost", size: "sm" })}>Dismiss</button>`}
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
                <button type="button" class={button({ tone: "secondary" })}>
                  Cancel
                </button>
                <button type="button" class={button({ tone: "danger" })}>
                  Delete service
                </button>
                <button type="button" class={button({ tone: "ghost", size: "sm" })}>
                  Dismiss
                </button>
              </div>
            }
          />
        </div>
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Fields follow the same rule: <code class={ui({ textStyle: "code" })}>&lt;input&gt;</code>, <code class={ui({ textStyle: "code" })}>&lt;select&gt;</code>, and{" "}
          <code class={ui({ textStyle: "code" })}>&lt;textarea&gt;</code> carry the box, with{" "}
          <code class={ui({ textStyle: "code" })}>
            field({"{"} size: "sm" {"}"})
          </code>{" "}
          and{" "}
          <code class={ui({ textStyle: "code" })}>
            field({"{"} size: "lg" {"}"})
          </code>{" "}
          for size and{" "}
          <code class={ui({ textStyle: "code" })}>
            field({"{"} bare: "true" {"}"})
          </code>{" "}
          to strip the chrome. Validity is an attribute, not a class —{" "}
          <code class={ui({ textStyle: "code" })}>aria-invalid="true"</code> marks a failed field.
        </p>
        <div class={ui({ marginBlock: tokens.spacing[3] })}>
          <Code code={SNIPS.validity} lang="html" title="Validity is a state, not a variant" />
        </div>
      </Section>

      <Section id="variants" title="Choose a tone or size">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Each primitive declares the treatments it supports. Buttons accept tones such as{" "}
          <code class={ui({ textStyle: "code" })}>primary</code>, <code class={ui({ textStyle: "code" })}>secondary</code>, <code class={ui({ textStyle: "code" })}>contrast</code>, <code class={ui({ textStyle: "code" })}>danger</code>,{" "}
          <code class={ui({ textStyle: "code" })}>outline</code>, <code class={ui({ textStyle: "code" })}>ghost</code>, and <code class={ui({ textStyle: "code" })}>subtle</code>; sizes <code class={ui({ textStyle: "code" })}>sm</code>,{" "}
          <code class={ui({ textStyle: "code" })}>lg</code>, and <code class={ui({ textStyle: "code" })}>icon</code> for square icon-only buttons; and the{" "}
          <code class={ui({ textStyle: "code" })}>bare</code> tone for a full reset. Select one when you need a different look; leave
          it off for the default.
        </p>
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Your editor can suggest the available options. The build reports a typo if the
          primitive doesn’t support the tone or size you chose.
        </p>
      </Section>

      <Section id="discovery" title="Find the variants that exist">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Browse the examples in <A href="/components?kind=primitives">the component catalog</A>
          or list the available names from the command line.
        </p>
        <div class={ui({ marginBlock: tokens.spacing[3] })}>
          <Code code={SNIPS.listCmd} lang="bash" title="List the shipped primitives" />
        </div>
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Import the name you need from your brand. For example, the quickstart project uses
          <code> acme-ui/primitives</code>.
        </p>
      </Section>

      <Section id="theme" title="Change the design once, not on every tag">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          If every primary button should change color, change <code class={ui({ textStyle: "code" })}>color.primary</code> in the
          brand. If controls should be rounder, change <code class={ui({ textStyle: "code" })}>radius.control</code>. If labels need a
          different voice, change <code class={ui({ textStyle: "code" })}>font.style.label</code>.
        </p>
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          The primitive keeps reading the same token, so every instance follows. Studio is the
          visual way to make that change; the JSON file is the same contract in code. Reach for a
          per-instance utility when one placement differs — reach for the theme when the design
          itself differs.
        </p>
      </Section>

      <Section id="layout" title="Primitives style the element; utilities position it">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Padding inside a control, its border, focus ring, and typography belong to the primitive.
          Margin, grid placement, width, and position belong to the layout. Compose those with
          atomic utilities instead of reopening the primitive's visual decisions.
        </p>
        <div class={ui({ marginBlock: tokens.spacing[4] })}>
          <Specimen
            title="Use marginTop to move the button without changing its appearance"
            code={SNIPS.overrides}
            preview={
              <button
                type="button"
                class={cx(button({ tone: "primary" }), ui({ marginTop: tokens.spacing[4] }))}
              >
                Save change
              </button>
            }
          />
        </div>
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          If you need a new button variant, <A href="/docs/primitives/custom-css">customize its definition</A>.
        </p>
      </Section>
    </main>
  );
}
