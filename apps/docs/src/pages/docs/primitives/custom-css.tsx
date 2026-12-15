/**
 * Custom primitives: copy, replace, or author a typed recipe.
 */
import type { JSX } from "solid-js";
import { A } from "@solidjs/router";
import { Code } from "@docs/ui/code-frame.tsx";
import { PageHeader, Section } from "@docs/ui/page-header.tsx";
import { PRIMITIVES_SNIPPETS as SNIPS } from "./primitives.snippets.ts";
import { ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "minimal-ui/tokens";

export default function PrimitivesCustomCss(): JSX.Element {
  return (
    <main class={ui({ display: "flex", flexDirection: "column" })}>
      <PageHeader
        title="Custom primitives"
        lede="Give every button a new option or create a reusable style for another element."
      />

      <Section id="decide" title="Do I need a custom primitive?">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          For a new primary color, change the theme. For extra space around one button,
          <A href="/docs/primitives/using"> use a layout style</A>. Copy the button definition
          when you need a new option on the button itself, such as another tone.
        </p>
      </Section>

      <Section id="copy" title="Copy a shipped primitive when it is close">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Run <code class={ui({ textStyle: "code" })}>npx spin primitive copy button</code> to copy the shipped definition into{" "}
          <code class={ui({ textStyle: "code" })}>spin/primitives/button.primitive.ts</code>. The copy is yours to edit, and it
          overrides the shipped definition by name.
        </p>
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Commit your copy alongside your app. When you upgrade Spin, review any changes you want
          from the built-in version before replacing your edits.
        </p>
        <div class={ui({ marginBlock: tokens.spacing[3] })}>
          <Code code={SNIPS.copyCmd} lang="bash" title="Copy a shipped primitive" />
        </div>
      </Section>

      <Section id="write" title="Write a callout from scratch">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          A primitive is a <code class={ui({ textStyle: "code" })}>definePrimitive</code> call in a{" "}
          <code class={ui({ textStyle: "code" })}>.primitive.ts</code> file under{" "}
          <code class={ui({ textStyle: "code" })}>spin/primitives/</code>. Use theme values for colors and
          spacing. For layout properties like display and position, use CSS keywords.
        </p>
        <div class={ui({ marginBlock: tokens.spacing[3] })}>
          <Code code={SNIPS.customTyped} lang="ts" title="spin/primitives/callout.primitive.ts" />
        </div>
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Definitions are static object literals — the compiler reads them without running your
          code, so a computed or cross-file value is an error at build time, not a silent escape.
          Unknown token paths fail the same way, in the editor's type check and again in the build.
        </p>
      </Section>

      <Section id="boundary" title="How Spin finds your definition">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          There is no import manifest to edit. Every{" "}
          <code class={ui({ textStyle: "code" })}>.primitive.ts</code> in the primitives directory is picked up by convention, in
          the design system's directory and then the app's, later definitions overriding earlier
          ones by name. The same set feeds the build, the lints, and Studio.
        </p>
        <p class={ui({ maxWidth: tokens.prose.measure, color: tokens.color.text_muted })}>
          Set site-wide colors and typography in the theme. The shipped set lives in{" "}
          <A href="/components?kind=primitives">the component catalog</A>.
        </p>
      </Section>
    </main>
  );
}
