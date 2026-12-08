/**
 * Typography: named styles, font loading, and hierarchy.
 */
import { A } from "@solidjs/router";
import type { JSX } from "solid-js";
import { Code, PageHeader, Section } from "../../../ui/index.ts";
import { THEMES_SNIPPETS } from "./themes.snippets.ts";
import { ch, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";

const TEXT_UTILITY_EXAMPLE = `<header class="flex flex-col gap-1">
  <span class="type-overline text-primary">Release 2.4</span>
  <h1>Faster regional edge builds</h1>
  <p class="type-lead text-muted">
    Zero-downtime rollouts across all twelve regions.
  </p>
</header>`;

export default function ThemesFonts(): JSX.Element {
  return (
    <main class={ui({ display: "flex", flexDirection: "column" })}>
      <PageHeader
        title="Typography"
        lede="A hierarchy of named styles, not a collection of one-off utilities."
      />

      <Section id="styles" title="Spend a complete type style at once">
        <p class={ui({ maxWidth: ch(65) })}>
          A heading is more than a font size. It is a family, weight, size, tracking, and line
          height that work together. Spin declares that tuple as a named style and exposes it as one{" "}
          <code>type-*</code> utility.
        </p>
        <p class={ui({ maxWidth: ch(65) })}>
          Native elements already read their default style. Use a named class when a component needs
          a different level of hierarchy.
        </p>
        <div class={ui({ marginBlock: tokens.spacing[3] })}>
          <Code code={TEXT_UTILITY_EXAMPLE} lang="html" title="Using named type styles" />
        </div>
        <p class={ui({ maxWidth: ch(65), color: tokens.color.text_muted })}>
          Common styles include <code>type-display</code>, <code>type-title</code>,{" "}
          <code>type-heading</code>, <code>type-subtitle</code>, <code>type-lead</code>,{" "}
          <code>type-body</code>, <code>type-body-emphasized</code>, <code>type-label</code>,{" "}
          <code>type-caption</code>, <code>type-overline</code>, and <code>type-code</code>. See
          live specimens in <A href="/docs/theme/long-form">Long-form content</A>.
        </p>
      </Section>

      <Section id="loading" title="Load fonts through the theme">
        <p class={ui({ maxWidth: ch(65) })}>
          Studio can preview Fontsource faces and write their declarations for you. In code, declare
          self-hosted or remote <code>.woff2</code> sources under{" "}
          <code>$extensions.spin.fonts</code>, then map them to semantic family roles.
        </p>
        <div class={ui({ marginBlock: tokens.spacing[3] })}>
          <Code code={THEMES_SNIPPETS.webFonts} lang="json" title="spin/acme/tokens.json" />
        </div>
        <p class={ui({ maxWidth: ch(65) })}>
          Roles such as <code>sans</code>, <code>heading</code>, <code>mono</code>,{" "}
          <code>serif</code>, and <code>brand</code> keep the rest of the theme independent from a
          particular font file.
        </p>
      </Section>

      <Section id="customizing" title="Change the hierarchy, not every element">
        <p class={ui({ maxWidth: ch(65) })}>
          Adjust a named style when the whole product should change. Re-point an element's{" "}
          <code>.type</code> alias when only one semantic element should use another style.
        </p>
        <div class={ui({ marginBlock: tokens.spacing[3] })}>
          <Code
            code={THEMES_SNIPPETS.compositeStyle}
            lang="json"
            title="Customizing a named type style"
          />
        </div>
        <div class={ui({ marginBlock: tokens.spacing[3] })}>
          <Code code={THEMES_SNIPPETS.typeAlias} lang="json" title="Assigning styles to elements" />
        </div>
      </Section>

      <p class={ui({ maxWidth: ch(65), color: tokens.color.text_muted })}>
        The complete list of named styles and token paths lives in{" "}
        <A href="/docs/theme/reference">Token Reference</A>.
      </p>
    </main>
  );
}
