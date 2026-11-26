/**
 * How Spin Works: one design language from tokens to interactive UI.
 */
import { A } from "@solidjs/router";
import type { JSX } from "solid-js";
import { Code, PageHeader, Section } from "../../../ui/index.ts";
import { GETTING_STARTED_SNIPPETS } from "./getting-started.snippets.ts";

export default function Architecture(): JSX.Element {
  return (
    <main class="flex flex-col">
      <PageHeader
        title="How Spin Works"
        lede="One design language, from universal tokens to verified interactive UI."
      />

      <Section id="contract" title="Design becomes an executable contract">
        <p class="max-w-prose">
          Spin is built around a simple contract: design decisions become code,
          and that code stays inside the design.
        </p>
        <p class="max-w-prose">
          Most stacks split the work across a theme file, a utility framework, a
          component library, and a set of checks that only see part of the
          picture. Spin connects those layers into one design system:
        </p>
        <p class="max-w-prose text-muted">
          That system is the foundation of the whole product. The{" "}
          <A href="/docs/getting-started/design-systems">Design systems guide</A>{" "}
          explains what Spin creates and how apps consume it;{" "}
          <A href="/studio">Studio</A> is its visual workbench for humans.
        </p>
        <div class="my-4">
          <Code
            code={GETTING_STARTED_SNIPPETS.systemFlow}
            lang="md"
            title="The Spin stack"
          />
        </div>
        <p class="max-w-prose">
          Humans set the creative direction. Coding agents compose inside the
          same boundaries. The build proves that the result still belongs to the
          design system.
        </p>
      </Section>

      <Section id="tokens" title="1. Universal tokens hold the design">
        <p class="max-w-prose">
          Colors, typography, spacing, radii, shadows, motion, and element
          defaults are declared once as tokens. They are portable design data,
          not framework-specific constants.
        </p>
        <p class="max-w-prose">
          The same token feeds a utility class, a primitive stylesheet, a copied
          component, and Studio. Change it at the source and every layer that
          reads it follows. That is what keeps design close to code without
          turning every screen into a separate design decision.
        </p>
      </Section>

      <Section id="utilities" title="2. Atomic utilities make the design composable">
        <p class="max-w-prose">
          Spin uses Tailwind-style utility syntax because it gives coding agents
          a familiar language for composing layouts, spacing, surfaces, and
          responsive behavior.
        </p>
        <p class="max-w-prose">
          The difference from raw CSS is enforcement. A utility only exists if
          the theme can produce it. A typo does not become a dead class that
          ships silently; it becomes a build finding with the file and the
          nearest valid name.
        </p>
      </Section>

      <Section id="primitives" title="3. Primitives provide designed building blocks">
        <p class="max-w-prose">
          Utilities arrange a screen. Primitives give semantic HTML a designed
          starting point: buttons, inputs, tables, dialogs, headings, cards,
          alerts, and the rest of the element vocabulary.
        </p>
        <p class="max-w-prose">
          Those elements already carry deliberate typography, spacing, shape,
          focus, and state styles from the theme. An agent starts from a real
          building block instead of rebuilding the same visual decisions in a
          stack of generic elements.
        </p>
      </Section>

      <Section id="runtime" title="4. The portable runtime carries interaction">
        <p class="max-w-prose">
          The hardest parts of UI are often behavioral: open and closed,
          selected and highlighted, dragging and settling, focus moving between
          elements, keyboard interaction, and ARIA relationships that stay
          correct as the interface changes.
        </p>
        <p class="max-w-prose">
          Spin's portable component runtime carries that behavior with the
          component. It works across frameworks through standard custom
          elements, so interaction is not tied to application logic or a
          particular UI framework.
        </p>
      </Section>

      <Section id="verification" title="5. The build keeps the contract honest">
        <p class="max-w-prose">
          Spin does not rely on agents remembering every token and variant. The
          production build checks the classes your app actually uses and fails
          when the theme cannot produce them. Theme validation catches broken
          design decisions before they reach the browser.
        </p>
        <p class="max-w-prose">
          Editor and CI checks bring the same facts forward earlier, but the
          build remains the release boundary.
        </p>
      </Section>

      <Section id="ownership" title="Design owns the look. Code owns the product.">
        <p class="max-w-prose">
          This separation is the point. The design system owns color,
          typography, spacing, shape, motion, and element defaults. Application
          code owns composition and behavior. A copied component keeps those
          responsibilities explicit: its behavior bag supplies IDs, ARIA,
          events, and focus; its style bag supplies theme-backed utility classes.
        </p>
        <div class="my-4">
          <Code
            code={GETTING_STARTED_SNIPPETS.partBags}
            lang="html"
            title="A component part carries behavior and style"
          />
        </div>
        <p class="max-w-prose">
          The result is UI that is easier to generate, easier to keep
          consistent, and easier to change without rewriting the product.
        </p>
      </Section>

      <p class="max-w-prose text-muted">
        Ready to build? Follow the <A href="/docs/getting-started/quickstart">Quickstart</A>.
        Bringing Spin into an existing product? Read{" "}
        <A href="/docs/getting-started/paths">Adopting Spin</A>.
      </p>
    </main>
  );
}
