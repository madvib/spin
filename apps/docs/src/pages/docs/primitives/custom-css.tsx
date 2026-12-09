/**
 * Custom primitives: copy, replace, or author a theme-bound stylesheet.
 */
import type { JSX } from "solid-js";
import { A } from "@solidjs/router";
import { Code, PageHeader, Section } from "../../../ui/index.ts";
import { PRIMITIVES_SNIPPETS as SNIPS } from "./primitives.snippets.ts";
import { ch, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";

export default function PrimitivesCustomCss(): JSX.Element {
  return (
    <main class={ui({ display: "flex", flexDirection: "column" })}>
      <PageHeader
        title="Custom primitives"
        lede="Copy or write a stylesheet that still reads its values from the theme."
      />

      <Section id="decide" title="Theme first, copy second, author last">
        <p class={ui({ maxWidth: ch(65) })}>
          Most changes never touch CSS. A token change in the brand repaints every instance; a
          utility on the markup moves one instance. Only reach for a stylesheet when the primitive's
          own visual contract must differ — a new tone, a new shape, a new element entirely.
        </p>
        <p class={ui({ maxWidth: ch(65), color: tokens.color.text_muted })}>
          <A href="/docs/primitives/using">Using primitives</A> walks through the three layers. What
          follows is the third one.
        </p>
      </Section>

      <Section id="copy" title="Copy a shipped primitive when it is close">
        <p class={ui({ maxWidth: ch(65) })}>
          Run <code class={ui({ textStyle: "code" })}>npx spin primitive copy button</code> to copy the button stylesheet into{" "}
          <code class={ui({ textStyle: "code" })}>spin/primitives/button.css</code> and replace its import. The copy is yours to edit.
        </p>
        <p class={ui({ maxWidth: ch(65) })}>
          Spin tracks the upstream version in <code class={ui({ textStyle: "code" })}>spin/primitives.json</code>, so{" "}
          <code class={ui({ textStyle: "code" })}>spin primitive diff</code> and update remain available without overwriting your
          changes.
        </p>
        <div class={ui({ marginBlock: tokens.spacing[3] })}>
          <Code code={SNIPS.copyCmd} lang="bash" title="Copy a shipped primitive" />
        </div>
      </Section>

      <Section id="write" title="Write standard CSS that reads theme values">
        <p class={ui({ maxWidth: ch(65) })}>
          A custom primitive is standard CSS, including nesting, plus <code class={ui({ textStyle: "code" })}>@apply</code> for
          theme-backed utilities and named type styles. Colors, sizes, radii, and shadows still come
          from the theme.
        </p>
        <div class={ui({ marginBlock: tokens.spacing[3] })}>
          <Code code={SNIPS.customSheet} lang="css" title="spin/primitives/button.css" />
        </div>
        <p class={ui({ maxWidth: ch(65) })}>
          A raw color, fixed pixel size, or <code class={ui({ textStyle: "code" })}>!important</code> breaks the contract. The build
          points at the exact line instead of letting the stylesheet silently escape the theme.
        </p>
        <div class={ui({ marginBlock: tokens.spacing[3] })}>
          <Code code={SNIPS.rejected} lang="css" title="Values the build refuses" />
        </div>
      </Section>

      <Section id="new" title="Add a new primitive as a focused file">
        <p class={ui({ maxWidth: ch(65) })}>
          Create a CSS file under <code class={ui({ textStyle: "code" })}>spin/primitives/</code> and import it from{" "}
          <code class={ui({ textStyle: "code" })}>spin/styles.css</code>. The filename is the primitive&apos;s root:{" "}
          <code class={ui({ textStyle: "code" })}>callout.css</code> owns <code class={ui({ textStyle: "code" })}>callout</code> or <code class={ui({ textStyle: "code" })}>.callout</code>. Selected
          roots emit even when a framework adds the class at runtime.
        </p>
        <div class={ui({ marginBlock: tokens.spacing[3] })}>
          <Code code={SNIPS.customSheetNewRoot} lang="css" title="spin/primitives/callout.css" />
        </div>
        <p class={ui({ maxWidth: ch(65) })}>
          Every selector must stay within the primitive it owns, even when a selector list,{" "}
          <code class={ui({ textStyle: "code" })}>:is()</code>, or <code class={ui({ textStyle: "code" })}>:where()</code> offers multiple matches. Wrap the content in
          the primitive to style its children. Use layout utilities on the surrounding markup.
        </p>
        <p class={ui({ maxWidth: ch(65) })}>
          Set site-wide colors and typography in the theme. Selection, scrollbars, native control
          resets, and color-scheme defaults ship in the reset and theme layers. Hide a scrollbar
          with <code class={ui({ textStyle: "code" })}>scrollbar-none</code>.
        </p>
      </Section>

      <Section id="boundary" title="Keep the import manifest as the only entry">
        <p class={ui({ maxWidth: ch(65) })}>
          Import a local primitive as <code class={ui({ textStyle: "code" })}>./primitives/&lt;name&gt;.css</code> in{" "}
          <code class={ui({ textStyle: "code" })}>spin/styles.css</code>. Keep the stylesheet itself in that directory. The manifest
          gives the build, lints, and Studio the same active set.
        </p>
        <p class={ui({ maxWidth: ch(65), color: tokens.color.text_muted })}>
          The exact stylesheet rules live in{" "}
          <A href="/docs/tooling/lints">Lints &amp; Guardrails</A>. The shipped set lives in{" "}
          <A href="/components?kind=primitives">the component catalog</A>.
        </p>
      </Section>
    </main>
  );
}
