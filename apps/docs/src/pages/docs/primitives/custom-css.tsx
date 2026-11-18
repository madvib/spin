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

      <Section id="where" title="Copy one or write your own">
        <p class="max-w-prose">
          Run <code>npx spin primitive copy button</code> to copy our button
          stylesheet into <code>spin/primitives/button.css</code> and swap its{" "}
          <code>@import</code> line in <code>spin/styles.css</code>. From that
          moment on, your copy is ordinary project CSS — Spin tracks the upstream
          version in <code>spin/primitives.json</code> so Studio and{" "}
          <code>spin primitive diff</code> can offer updates later without ever
          overwriting your edits.
        </p>
        <div class="my-3">
          <Code code={SNIPS.copyCmd} lang="bash" title="Copy a shipped primitive" />
        </div>
      </Section>

      <Section id="writing" title="Writing the stylesheet">
        <p class="max-w-prose">
          It is standard CSS (including CSS nesting) plus <code>@apply</code>{" "}
          for theme-backed utilities and <code>type-*</code> styles. Every color,
          size, radius, and shadow comes from your theme — either through{" "}
          <code>@apply</code> or directly via <code>var(--*)</code>.
        </p>
        <div class="my-3">
          <Code code={SNIPS.customSheet} lang="css" title="spin/primitives/button.css" />
        </div>
        <p class="max-w-prose">
          Hardcoded colors, fixed pixel sizes, and <code>!important</code> break
          theme switching and dark mode, so the build stops and points at the
          exact line:
        </p>
        <div class="my-3">
          <Code code={SNIPS.rejected} lang="css" title="These lines fail the build" />
        </div>
      </Section>

      <Section id="new" title="Adding something new">
        <p class="max-w-prose">
          To add a custom primitive, create a CSS file anywhere under{" "}
          <code>spin/primitives/</code> and import it in{" "}
          <code>spin/styles.css</code>. The filename is just for you and Studio —
          the selectors inside decide what it styles, and the build stops if two
          active files claim the same element or class.
        </p>
        <div class="my-3 grid min-w-0 gap-3">
          <Code code={SNIPS.customSheetNewRoot} lang="css" title="spin/primitives/callout.css" />
        </div>
        <p class="max-w-prose">
          Direct CSS imports outside <code>spin/styles.css</code> are blocked in
          governed folders so raw unthemed stylesheets cannot sneak past the
          theme.
        </p>
      </Section>

      <Section id="more" title="More detail">
        <p class="max-w-prose">
          For the exact rules a stylesheet has to follow, see{" "}
          <A href="/docs/tooling/lints">the lint guide</A>. For what the shipped
          stylesheets cover, see{" "}
          <A href="/components?kind=primitives">the components catalog</A>.
        </p>
      </Section>
    </main>
  );
}
