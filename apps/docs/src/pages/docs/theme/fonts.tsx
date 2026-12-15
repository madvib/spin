/**
 * Typography: named styles, font loading, and hierarchy.
 */
import { A } from "@solidjs/router";
import { For } from "solid-js";
import type { JSX } from "solid-js";
import { Code } from "@docs/ui/code-frame.tsx";
import { PageHeader, Section, languageDoc } from "@docs/ui/page-header.tsx";
import { THEMES_SNIPPETS } from "./themes.snippets.ts";
import { ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "minimal-ui/tokens";

const TEXT_UTILITY_EXAMPLE = `<header class={ui({
  display: "flex",
  flexDirection: "column",
  gap: tokens.spacing[1],
})}>
  <span class={ui({
    textStyle: "overline",
    color: tokens.color.primary,
  })}>Release 2.4</span>
  <h1 class={ui({ textStyle: "display" })}>Faster regional edge builds</h1>
  <p class={ui({
    textStyle: "lead",
    color: tokens.color.text_muted,
  })}>
    Zero-downtime rollouts across all twelve regions.
  </p>
</header>`;

/** Named type styles declared by the active language, in document order. */
function styleNames(): readonly string[] {
  const font: unknown = languageDoc()["font"];
  if (typeof font !== "object" || font === null) return [];
  const style: unknown = Reflect.get(font, "style");
  if (typeof style !== "object" || style === null) return [];
  return Object.keys(style).filter((key) => !key.startsWith("$"));
}

export default function ThemesFonts(): JSX.Element {
  const styleList = styleNames();
  return (
    <main class={ui({ display: "flex", flexDirection: "column" })}>
      <PageHeader
        title="Typography"
        lede="Choose styles for headings, body text and labels, and load your own fonts."
      />

      <Section id="styles" title="Apply a complete type style">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          A heading needs a font family, weight, size, letter spacing and line height that work
          together. A named style sets all five. Try <code>{'ui({ textStyle: "heading" })'}</code>.
        </p>
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Choose your heading level for the structure of the document. You can change how large
          a heading looks without changing its place in that structure.
        </p>
        <div class={ui({ marginBlock: tokens.spacing[3] })}>
          <Code code={TEXT_UTILITY_EXAMPLE} lang="ts" title="Using named type styles" />
        </div>
        <p class={ui({ maxWidth: tokens.prose.measure, color: tokens.color.text_muted })}>
          Named styles include{" "}
          <For each={styleList}>
            {(name, index) => (
              <>
                {index() > 0 ? ", " : ""}
                <code class={ui({ textStyle: "code" })}>{name}</code>
              </>
            )}
          </For>
          . See live specimens in <A href="/docs/theme/long-form">Long-form content</A>.
        </p>
      </Section>

      <Section id="loading" title="Load fonts through the theme">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Studio can preview Fontsource faces and write their declarations for you. In code, declare
          self-hosted or remote <code class={ui({ textStyle: "code" })}>.woff2</code> sources under{" "}
          <code class={ui({ textStyle: "code" })}>$extensions.spin.fonts</code>, then map them to semantic family roles.
        </p>
        <div class={ui({ marginBlock: tokens.spacing[3] })}>
          <Code code={THEMES_SNIPPETS.webFonts} lang="json" title="spin/acme/tokens.json" />
        </div>
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Roles such as <code class={ui({ textStyle: "code" })}>sans</code>, <code class={ui({ textStyle: "code" })}>heading</code>, <code class={ui({ textStyle: "code" })}>mono</code>,{" "}
          <code class={ui({ textStyle: "code" })}>serif</code>, and <code class={ui({ textStyle: "code" })}>brand</code> keep the rest of the theme independent from a
          particular font file.
        </p>
      </Section>

      <Section id="customizing" title="Change the hierarchy, not every element">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Adjust a named style when the whole product should change. Re-point an element's{" "}
          <code class={ui({ textStyle: "code" })}>.type</code> alias when only one semantic element should use another style.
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

      <p class={ui({ maxWidth: tokens.prose.measure, color: tokens.color.text_muted })}>
        The complete list of named styles and token paths lives in{" "}
        <A href="/docs/theme/reference">Token Reference</A>.
      </p>
    </main>
  );
}
