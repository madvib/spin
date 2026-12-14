/**
 * How Spin Works: how brand tokens turn into styled HTML and checked UI.
 */
import { A } from "@solidjs/router";
import type { JSX } from "solid-js";
import { Code } from "@docs/ui/code-frame.tsx";
import { PageHeader, Section } from "@docs/ui/page-header.tsx";
import { GETTING_STARTED_SNIPPETS } from "./getting-started.snippets.ts";
import { ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "minimal-ui/tokens";

export default function Architecture(): JSX.Element {
  return (
    <main class={ui({ display: "flex", flexDirection: "column" })}>
      <PageHeader
        title="How Spin Works"
        lede="How Spin uses a theme to style HTML and components, and what the build checks."
      />

      <Section id="contract" title="From theme to screen">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Your theme stores values such as <code class={ui({ textStyle: "code" })}>color.primary</code>. Spin turns them into CSS
          variables and utility classes. Its styles for HTML elements and interactive components use
          those values too. For example, changing <code class={ui({ textStyle: "code" })}>color.primary</code> changes primary buttons
          and elements using <code class={ui({ textStyle: "code" })}>bg-primary</code>.
        </p>
        <div class={ui({ marginBlock: tokens.spacing[4] })}>
          <Code
            code={GETTING_STARTED_SNIPPETS.systemFlow}
            lang="md"
            title="From theme values to the page"
          />
        </div>
      </Section>

      <Section id="tokens" title="1. Tokens hold color, type, spacing, and element defaults">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Colors, typography, spacing, radii, shadows, motion, and element defaults are declared
          once as tokens. They are plain design data in JSON, not constants tied to one framework.
        </p>
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          The same token feeds a utility class, a styled tag, a copied component, and Studio. Change
          it once and every layer that reads it updates on the next dev reload or build, so screens
          stay consistent without per-screen decisions.
        </p>
      </Section>

      <Section id="utilities" title="2. Arrange and style elements with utilities">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Use classes such as <code class={ui({ textStyle: "code" })}>flex</code>, <code class={ui({ textStyle: "code" })}>gap-4</code>, and <code class={ui({ textStyle: "code" })}>bg-surface</code> in
          your markup. Spacing and color values come from the active theme. The production build
          reports classes it cannot generate and may suggest a replacement.
        </p>
      </Section>

      <Section id="primitives" title="3. Primitives style plain HTML tags">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Utility classes arrange a screen. Primitives style the HTML itself: buttons, inputs,
          tables, dialogs, headings, cards, and alerts arrive with typography, spacing, shape,
          focus, and state styles from the active brand.
        </p>
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Use the HTML element that fits the job; you do not need a wrapper component just to get
          the theme's default styles.
        </p>
      </Section>

      <Section id="runtime" title="4. Add interactive components">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          The error-prone parts of UI are behavioral: tracking open and closed, selected and
          highlighted, drag position, focus movement, keyboard handling, and the ARIA attributes
          that must stay correct as the interface changes.
        </p>
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          A copied component ships that behavior with its template, and the browser runs it as a
          standard custom element. The same select, combobox, or date picker works in React, Solid,
          Vue, or Svelte without rewriting it per framework.
        </p>
      </Section>

      <Section id="verification" title="5. Check the build">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          The production build checks class names it can find in your source files. It fails when a
          class cannot generate CSS. Theme validation also reports invalid token values. Lints and
          editor tools can report problems earlier; see{" "}
          <A href="/docs/tooling/lints">Build gate &amp; lints</A> for the differences and limits.
        </p>
      </Section>

      <Section id="ownership" title="Style a component">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          A component's behavior functions provide attributes and event handlers for each part. Pass
          utility classes to those functions to change how a part looks. This button uses the
          secondary style and changes its background when the component is open:
        </p>
        <div class={ui({ marginBlock: tokens.spacing[4] })}>
          <Code
            code={GETTING_STARTED_SNIPPETS.partBags}
            lang="html"
            title="An excerpt from a component template"
          />
        </div>
      </Section>

      <p class={ui({ maxWidth: tokens.prose.measure, color: tokens.color.text_muted })}>
        Ready to build? Follow the <A href="/docs/getting-started/quickstart">Quickstart</A>.
        Bringing Spin into an existing product? Read{" "}
        <A href="/docs/getting-started/paths">Adopting Spin</A>.
      </p>
    </main>
  );
}
