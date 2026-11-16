/**
 * Using primitives: what to write in markup and where to change the design.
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
        lede="Write the tag you mean, add a class when you want a different look, and leave the design decisions to your theme."
      />

      <Section id="tags" title="Start with the tag">
        <p class="max-w-prose">
          Use <code>&lt;button&gt;</code> for a button,{" "}
          <code>&lt;input&gt;</code> for a field, <code>&lt;table&gt;</code> for
          a table. Spin has already styled them. What you write in your markup
          is the thing you actually mean, not a stack of classes that suggest it.
        </p>
        <div class="my-4">
          <Specimen
            title="Three buttons, one stylesheet"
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

      <Section id="looks" title="Choosing a different look">
        <p class="max-w-prose">
          Each stylesheet understands a small set of class names. For buttons
          that includes <code>primary</code>, <code>secondary</code>,{" "}
          <code>ghost</code>, and size steps like <code>s-sm</code>. Add one to
          get a different treatment; leave it off to get the default.
        </p>
        <p class="max-w-prose">
          We call these variants in our tooling because we keep a list of them
          so editors can suggest the right names and typos get caught. In your
          markup they are ordinary classes. If your data already carries a
          variant name, you can use the equivalent attribute instead:
        </p>
        <div class="my-3">
          <Code code={SNIPS.variantAttribute} lang="html" title="Same result" />
        </div>
      </Section>

      <Section id="theme" title="Changing the look everywhere">
        <p class="max-w-prose">
          If every primary button should become a different color, change{" "}
          <code>color.primary</code> in your brand theme, not the class on every
          button. The same goes for corner softness (
          <code>radius.control</code>) and label typography (
          <code>font.style.label</code>). Change it once, and every tag that
          spends that value follows. Studio is a convenient way to do this if
          you'd rather see the result as you edit.
        </p>
      </Section>

      <Section id="layout" title="Layout is still yours">
        <p class="max-w-prose">
          The stylesheets take care of how a control looks on the inside.
          Spacing around it, positioning, and grid placement are yours. Use your
          usual classes for those:
        </p>
        <div class="my-4">
          <Specimen
            title="Theme-owned control, author-owned spacing"
            code={SNIPS.overrides}
            preview={
              <button type="button" class="primary mt-4">Save change</button>
            }
          />
        </div>
        <p class="max-w-prose">
          If a stylesheet genuinely gets in your way, you can{" "}
          <A href="/docs/primitives/custom-css">replace it with your own</A>.
        </p>
      </Section>
    </main>
  );
}
