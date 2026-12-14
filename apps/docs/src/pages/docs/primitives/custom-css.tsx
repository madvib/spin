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
        lede="Copy or write a typed recipe that still reads its values from the theme."
      />

      <Section id="decide" title="Theme first, copy second, author last">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Most changes never touch a definition. A token change in the brand repaints every
          instance; a utility on the markup moves one instance. Only change a definition when the
          primitive's own visual contract must differ — a new tone, a new shape, a new element
          entirely.
        </p>
        <p class={ui({ maxWidth: tokens.prose.measure, color: tokens.color.text_muted })}>
          <A href="/docs/primitives/using">Using primitives</A> walks through the three layers. What
          follows is the third one.
        </p>
      </Section>

      <Section id="copy" title="Copy a shipped primitive when it is close">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Run <code class={ui({ textStyle: "code" })}>npx spin primitive copy button</code> to copy the shipped definition into{" "}
          <code class={ui({ textStyle: "code" })}>spin/primitives/button.primitive.ts</code>. The copy is yours to edit, and it
          overrides the shipped definition by name.
        </p>
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          The copy is plain owned source — no registry, no tracking. Re-copying overwrites it
          explicitly; git is your diff.
        </p>
        <div class={ui({ marginBlock: tokens.spacing[3] })}>
          <Code code={SNIPS.copyCmd} lang="bash" title="Copy a shipped primitive" />
        </div>
      </Section>

      <Section id="write" title="Author a primitive as a typed recipe">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          A primitive is a <code class={ui({ textStyle: "code" })}>definePrimitive</code> call in a{" "}
          <code class={ui({ textStyle: "code" })}>.primitive.ts</code> file under{" "}
          <code class={ui({ textStyle: "code" })}>spin/primitives/</code>. Base styles and variants spend theme tokens for every
          value the theme owns; structural CSS (display, position) is spelled directly.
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

      <Section id="boundary" title="The primitives directory is the registry">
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
