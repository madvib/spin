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
          Run <code>npx spin init</code>. It writes <code>spin/styles.css</code>
          {" "}and wires the Spin plugin for your bundler. Import that stylesheet
          once in your app's entry file:
        </p>
        <div class="my-3 grid min-w-0 gap-3">
          <Code code={SNIPS.appImport} lang="ts" title="Your app entry" />
          <Code code={SNIPS.entry} lang="css" title="spin/styles.css" />
        </div>
        <p class="max-w-prose">
          What ships in your app is literally what <code>spin/styles.css</code>
          {" "}imports. No hidden config lists — if a primitive is imported, it
          builds; if you delete its line, it stays out. If you're wiring things
          by hand, the <A href="/docs/getting-started/install">install guide</A>
          {" "}has the snippet for your bundler.
        </p>
      </Section>

      <Section id="adoption" title="Adding Spin to an existing app">
        <p class="max-w-prose">
          By default <code>spin/styles.css</code> imports all 26 tag styles.
          If your app already has its own CSS, leave out{" "}
          <code>primitives.css</code>, switch to class opt-in (
          <code>&lt;button class="button"&gt;</code>), or expand the imports with{" "}
          <code>npx spin primitive expand</code> and keep only the lines you want:
        </p>
        <div class="my-3 grid min-w-0 gap-3">
          <Code code={SNIPS.allOff} lang="css" title="Start with utilities only" />
          <Code code={SNIPS.classMode} lang="css" title="Class-based opt-in" />
          <Code code={SNIPS.staged} lang="css" title="Import one primitive at a time" />
        </div>
        <p class="max-w-prose">
          You can also scope the lint rules to migrated folders via{" "}
          <code>include</code> in <code>spin.ts</code> while older routes finish
          converting. The{" "}
          <A href="/docs/getting-started/paths">adoption guide</A> walks through
          that sequence.
        </p>
      </Section>
      <Section id="next" title="Where to go from here">
        <p class="max-w-prose">
          <A href="/docs/primitives/using">Using primitives</A> covers the class
          names you can put on a tag and what you should change in your theme
          instead. <A href="/docs/primitives/custom-css">Custom CSS</A> is for
          replacing one of our stylesheets or writing your own. For readable
          articles and docs, see <A href="/docs/primitives/prose">Prose</A>. For
          the full list of tags, see{" "}
          <A href="/components?kind=primitives">the components catalog</A>.
        </p>
      </Section>
    </main>
  );
}
