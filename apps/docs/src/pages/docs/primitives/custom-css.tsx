/**
 * Custom CSS primitives, explained without internal tooling vocabulary.
 */
import type { JSX } from "solid-js";
import { A } from "@solidjs/router";
import { Code, PageHeader, Section } from "../../../ui/index.ts";
import { PRIMITIVES_SNIPPETS as SNIPS } from "./primitives.snippets.ts";

export default function PrimitivesCustomCss(): JSX.Element {
  return (
    <main class="flex flex-col">
      <PageHeader
        title="Your own CSS"
        lede="Put a CSS file in your project and Spin will apply it. Use it to replace one of the stylesheets we ship, or to style something of your own."
      />

      <Section id="where" title="Where the file goes">
        <p class="max-w-prose">
          Create a file in <code>spin/primitives/</code>. The name of the file
          decides what it styles: <code>button.css</code> changes buttons,{" "}
          <code>callout.css</code> creates a new <code>.callout</code> style.
          You can point Spin at a different folder in{" "}
          <code>spin/config.json</code>:
        </p>
        <div class="my-3">
          <Code code={SNIPS.configDir} lang="json" title="spin/config.json" />
        </div>
      </Section>

      <Section id="writing" title="Writing the stylesheet">
        <p class="max-w-prose">
          It's ordinary CSS, with one addition. <code>@apply</code> lets you ask
          for a value your theme already defines — padding, typography, corners,
          colors — without typing a number. The rest of the file is the CSS you
          already know.
        </p>
        <div class="my-3">
          <Code code={SNIPS.customSheet} lang="css" title="spin/primitives/button.css" />
        </div>
        <p class="max-w-prose">
          Numbers and colors come from the theme on purpose. If you hardcode
          them, your theme can no longer change the look of your app, and dark
          mode stops working. Spin checks this as you write and points at the
          exact line:
        </p>
        <div class="my-3">
          <Code code={SNIPS.rejected} lang="css" title="These lines get flagged" />
        </div>
        <p class="max-w-prose">
          The check runs in your editor and when your project builds. Each
          message tells you which value to replace and where.
        </p>
      </Section>

      <Section id="replace" title="Replacing one of ours">
        <p class="max-w-prose">
          Give your file the same name as one we ship and yours wins. We drop
          our stylesheet for that tag completely rather than layering CSS on
          top, so there is no guessing which rule won.
        </p>
        <p class="max-w-prose">
          From then on your file is the one that matters. Theme values still
          flow through it, but later improvements to our version won't reach
          your copy automatically. Start from our stylesheet if you want a
          complete example to edit.
        </p>
      </Section>

      <Section id="new" title="Adding something new">
        <p class="max-w-prose">
          Any other filename creates a new style of your own. Use the class
          somewhere in your app so Spin knows to build it:
        </p>
        <div class="my-3">
          <Code code={SNIPS.customSheetNewRoot} lang="css" title="spin/primitives/callout.css" />
        </div>
        <p class="max-w-prose">
          That's the same mechanism our 26 stylesheets use. You're not working
          around the system here — you're using it the way we do.
        </p>
      </Section>

      <Section id="more" title="More detail">
        <p class="max-w-prose">
          For the exact rules a stylesheet has to follow, see{" "}
          <A href="/docs/tooling/lints">the lint guide</A>. For what the shipped
          stylesheets cover, see <A href="/docs/styling/elements">HTML Elements</A>.
        </p>
      </Section>
    </main>
  );
}
