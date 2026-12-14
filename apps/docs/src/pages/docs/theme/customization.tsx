/**
 * Theme Files: author the design contract directly in code.
 */
import { A } from "@solidjs/router";
import type { JSX } from "solid-js";
import { Code } from "@docs/ui/code-frame.tsx";
import { PageHeader, Section } from "@docs/ui/page-header.tsx";
import { PropList, type PropEntry } from "@docs/ui/prop-list.tsx";
import { THEMES_SNIPPETS } from "./themes.snippets.ts";
import { ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "minimal-ui/tokens";

const MAPPING_ITEMS: readonly PropEntry[] = [
  {
    name: "color.primary → --color-primary",
    badge: "bg-primary / text-primary / border-primary",
    description:
      "A color role becomes a CSS variable and the utilities that spend it. Markup names the role; the theme supplies the value.",
  },
  {
    name: "spacing.4 → --spacing-4",
    badge: "p-4 / m-4 / gap-4",
    description:
      "A spatial step becomes the shared value for padding, margin, gap, sizing, and inset utilities.",
  },
  {
    name: "radius.md → --radius-md",
    badge: "rounded-md",
    description: "A shape step becomes the value spent by rounded-* utilities and element rules.",
  },
  {
    name: "shadow.md → --shadow-md",
    badge: "shadow-md",
    description:
      "An elevation step becomes the value spent by shadow-* utilities and floating surfaces.",
  },
];

export default function ThemesCustomization(): JSX.Element {
  return (
    <main class={ui({ display: "flex", flexDirection: "column" })}>
      <PageHeader
        title="Theme Files"
        lede="Edit the design contract directly; Spin compiles it into CSS."
      />

      <Section id="layout" title="One brand directory, focused layers">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          A brand starts with <code class={ui({ textStyle: "code" })}>tokens.json</code>. Add palette, density, and element files only
          when those concerns need their own source. The generated manifest keeps the layers
          aligned.
        </p>
        <div class={ui({ marginBlock: tokens.spacing[3] })}>
          <Code code={THEMES_SNIPPETS.brandLayers} lang="bash" title="Brand directory layout" />
        </div>
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          The root <code class={ui({ textStyle: "code" })}>spin.ts</code> selects the design system and brand. The bundler config
          remains tool wiring; it does not hold design decisions.
        </p>
        <div class={ui({ marginBlock: tokens.spacing[3] })}>
          <Code code={THEMES_SNIPPETS.studioConfig} lang="ts" title="spin.ts" />
        </div>
      </Section>

      <Section id="overrides" title="Override only what changes">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Name the design language with <code class={ui({ textStyle: "code" })}>$extends</code>, then state the decisions that make
          the brand distinct. Everything else continues to resolve from the language.
        </p>
        <div class={ui({ marginBlock: tokens.spacing[3] })}>
          <Code code={THEMES_SNIPPETS.sparseExtends} lang="json" title="spin/acme/tokens.json" />
        </div>
        <p class={ui({ maxWidth: tokens.prose.measure, color: tokens.color.text_muted })}>
          A full vendored snapshot is available through <code class={ui({ textStyle: "code" })}>--vendor</code>, but it gives up the
          automatic benefit of language improvements.
        </p>
      </Section>

      <Section id="mapping" title="Tokens become variables and utilities">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          The token path is the contract. Its segments become the CSS custom property name, and the
          closed utility vocabulary spends that property. Learn these four patterns and the rest of
          the theme reads the same way.
        </p>
        <div class={ui({ marginBlock: tokens.spacing[3] })}>
          <PropList items={MAPPING_ITEMS} />
        </div>
      </Section>

      <Section id="elements" title="Change an element without changing the scale">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Global scales keep the product coherent. Per-element tokens handle the exceptions: a card
          that needs more padding, a badge with a sharper edge, or a checkbox with a different
          depth.
        </p>
        <div class={ui({ marginBlock: tokens.spacing[3] })}>
          <Code code={THEMES_SNIPPETS.elementOverride} lang="json" title="Per-element overrides" />
        </div>
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Typography follows the same rule. Re-point an element's <code class={ui({ textStyle: "code" })}>.type</code> alias when you
          want it to use another named style instead of forking the global type scale.
        </p>
        <div class={ui({ marginBlock: tokens.spacing[3] })}>
          <Code code={THEMES_SNIPPETS.typeAlias} lang="json" title="Type aliases" />
        </div>
      </Section>

      <Section id="facets" title="Keep variations in their own files">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Palette facets live in <code class={ui({ textStyle: "code" })}>spin/&lt;brand&gt;/themes/*.palette.json</code>. Density
          facets live in <code class={ui({ textStyle: "code" })}>spin/&lt;brand&gt;/themes/*.spacing.json</code>. They change one axis
          and inherit everything else, so a new colorway never becomes a second brand to maintain.
        </p>
        <p class={ui({ maxWidth: tokens.prose.measure, color: tokens.color.text_muted })}>
          See <A href="/docs/theme/facets">Alternate Palettes</A> and{" "}
          <A href="/docs/theme/density">Density</A>. The complete token and per-element catalog
          lives in <A href="/docs/theme/reference">Token Reference</A>.
        </p>
      </Section>
    </main>
  );
}
