/**
 * Custom primitives: copy, replace, or author a theme-bound stylesheet.
 */
import type { JSX } from "solid-js";
import { A } from "@solidjs/router";
import { Code, PageHeader, Section } from "../../../ui/index.ts";
import { PRIMITIVES_SNIPPETS as SNIPS } from "./primitives.snippets.ts";

export default function PrimitivesCustomCss(): JSX.Element {
  return (
    <main class="flex flex-col">
      <PageHeader
        title="Custom primitives"
        lede="Own the stylesheet without giving up the theme contract."
      />

      <Section id="copy" title="Copy a shipped primitive when it is close">
        <p class="max-w-prose">
          Run <code>npx spin primitive copy button</code> to copy the button stylesheet into{" "}
          <code>spin/primitives/button.css</code> and replace its import. The copy is yours to edit.
        </p>
        <p class="max-w-prose">
          Spin tracks the upstream version in <code>spin/primitives.json</code>, so{" "}
          <code>spin primitive diff</code> and update remain available without overwriting your
          changes.
        </p>
        <div class="my-3">
          <Code code={SNIPS.copyCmd} lang="bash" title="Copy a shipped primitive" />
        </div>
      </Section>

      <Section id="write" title="Write standard CSS that spends theme values">
        <p class="max-w-prose">
          A custom primitive is standard CSS, including nesting, plus <code>@apply</code> for
          theme-backed utilities and named type styles. Colors, sizes, radii, and shadows still come
          from the theme.
        </p>
        <div class="my-3">
          <Code code={SNIPS.customSheet} lang="css" title="spin/primitives/button.css" />
        </div>
        <p class="max-w-prose">
          A raw color, fixed pixel size, or <code>!important</code> breaks the contract. The build
          points at the exact line instead of letting the stylesheet silently escape the theme.
        </p>
        <div class="my-3">
          <Code code={SNIPS.rejected} lang="css" title="Values the build refuses" />
        </div>
      </Section>

      <Section id="new" title="Add a new primitive as a focused file">
        <p class="max-w-prose">
          Create a CSS file under <code>spin/primitives/</code> and import it from{" "}
          <code>spin/styles.css</code>. The filename is the primitive&apos;s root:
          <code>callout.css</code> owns <code>callout</code> or <code>.callout</code>. Selected
          roots emit even when a framework adds the class at runtime.
        </p>
        <div class="my-3">
          <Code code={SNIPS.customSheetNewRoot} lang="css" title="spin/primitives/callout.css" />
        </div>
        <p class="max-w-prose">
          Spin rejects sheets that claim another root, duplicate an active root, or use global
          document and browser rules. Selection, scrollbars, native control resets, and color-scheme
          defaults ship in the reset/theme layers; hiding scrollbars uses{" "}
          <code>scrollbar-none</code>.
        </p>
      </Section>

      <Section id="boundary" title="Keep the import manifest as the only entry">
        <p class="max-w-prose">
          Direct CSS imports outside <code>spin/styles.css</code> are blocked in governed folders.
          Compose primitives through the manifest so the build, lints, and Studio all see the same
          active set.
        </p>
        <p class="max-w-prose text-muted">
          The exact stylesheet rules live in{" "}
          <A href="/docs/tooling/lints">Lints &amp; Guardrails</A>. The shipped set lives in{" "}
          <A href="/components?kind=css">the component catalog</A>.
        </p>
      </Section>
    </main>
  );
}
