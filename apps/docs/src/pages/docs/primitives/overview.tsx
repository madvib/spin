/**
 * Primitives overview, written for someone using Spin for the first time.
 */
import type { JSX } from "solid-js";
import { A } from "@solidjs/router";
import { Code, PageHeader, Section, Specimen } from "../../../ui/index.ts";
import { PRIMITIVES_SNIPPETS as SNIPS } from "./primitives.snippets.ts";

export default function PrimitivesOverview(): JSX.Element {
  return (
    <main class="flex flex-col">
      <PageHeader
        title="Primitives"
        lede="Spin ships 26 small stylesheets that make ordinary HTML tags look finished. Every color, size, and corner comes from your theme."
      />

      <Section id="what" title="What you get">
        <p class="max-w-prose">
          A bare <code>&lt;button&gt;</code> is already a button: it has a
          comfortable height, padding, rounded corners, a focus ring, and colors
          that work in light and dark mode. You don't write a class to get that.
          Spin supplies the stylesheets and applies them to the tags you already
          use.
        </p>
        <p class="max-w-prose">
          There are 26 of them, covering the things every interface needs —
          buttons, inputs, labels, dialogs, tables, alerts, badges, and the tags
          that make prose readable. You can style one differently with a class
          name, or leave it alone.
        </p>
        <div class="my-4">
          <Specimen
            title="No styling classes here"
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

      <Section id="setup" title="Getting them into your app">
        <p class="max-w-prose">
          Run <code>npx spin init</code>. It adds the Spin plugin to whichever
          bundler your project uses. Then import the stylesheet Spin generates
          once, in your app's entry file:
        </p>
        <div class="my-3">
          <Code code={SNIPS.entry} lang="ts" title="Your app entry" />
        </div>
        <p class="max-w-prose">
          That one import carries the stylesheet for the tags you use, your
          theme, and your own CSS. If you're wiring things up by hand, the{" "}
          <A href="/docs/getting-started/install">install guide</A> has the
          snippet for your bundler.
        </p>
      </Section>

      <Section id="adoption" title="Adding Spin to an existing app">
        <p class="max-w-prose">
          The element styles are on by default. If your app already has its own
          CSS, turn them off at first and switch them on one tag at a time.
          With Vite, for example:
        </p>
        <div class="my-3 grid min-w-0 gap-3">
          <Code code={SNIPS.allOff} lang="ts" title="Start with none" />
          <Code code={SNIPS.staged} lang="ts" title="Switch on a few" />
        </div>
        <p class="max-w-prose">
          You can also keep the lint rules scoped to the folders you've
          converted, so the rest of the app stays as it is. The{" "}
          <A href="/docs/getting-started/paths">adoption guide</A> walks through
          that sequence.
        </p>
      </Section>

      <Section id="next" title="Where to go from here">
        <p class="max-w-prose">
          <A href="/docs/primitives/using">Using primitives</A> covers the class
          names you can put on a tag and what you should change in your theme
          instead. <A href="/docs/primitives/custom-css">Custom CSS</A> is for
          replacing one of our stylesheets or writing your own. For the full
          list of tags, see <A href="/docs/styling/elements">HTML Elements</A>.
        </p>
      </Section>
    </main>
  );
}
