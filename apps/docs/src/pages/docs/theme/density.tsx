/**
 * Density: a spacing scale for compact and spacious interfaces.
 */
import type { JSX } from "solid-js";
import { Code, PageHeader, Section, Specimen } from "../../../ui/index.ts";
import { THEMES_SNIPPETS } from "./themes.snippets.ts";
import { ch, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "spin/tokens";
import { button, card } from "spin/primitives";

const DENSITY_MARKUP = `<div class={ui({ display: "grid", gap: tokens.spacing[4], gridTemplateColumns: { base: 1, sm: 2 } })}>
  <card class={card().root}>
    <card-header>
      <card-title>Default density</card-title>
      <card-description>Uses your brand's standard spacing scale.</card-description>
    </card-header>
    <card-footer>
      <button type="button" class={button({ tone: "primary" })}>Save changes</button>
    </card-footer>
  </card>

  <card data-spacing="compact" class={card().root}>
    <card-header>
      <card-title>Compact density</card-title>
      <card-description>Tighter padding and gaps for dense toolbars and tables.</card-description>
    </card-header>
    <card-footer>
      <button type="button" class={button({ tone: "primary" })}>Save changes</button>
    </card-footer>
  </card>
</div>`;

export default function ThemesDensity(): JSX.Element {
  return (
    <main class={ui({ display: "flex", flexDirection: "column" })}>
      <PageHeader title="Density" lede="A spacing scale for compact tools and spacious pages." />

      <Section id="model" title="Density changes rhythm, not identity">
        <p class={ui({ maxWidth: ch(65) })}>
          Data-heavy dashboards, inspector rails, and admin tables often need tighter spacing than
          marketing pages or forms. A density facet swaps the spacing scale while keeping the
          brand's color, type, shape, and motion intact.
        </p>
        <p class={ui({ maxWidth: ch(65) })}>
          Set <code class={ui({ textStyle: "code" })}>data-spacing="compact"</code> or <code class={ui({ textStyle: "code" })}>data-spacing="spacious"</code> on the
          document for a user preference, or on a single container for a dense tool.
        </p>
        <div class={ui({ marginBlock: tokens.spacing[4] })}>
          <Specimen
            title="Default vs. compact density"
            code={DENSITY_MARKUP}
            preview={
              <div
                class={ui({
                  display: "grid",
                  minWidth: 0,
                  gap: tokens.spacing[4],
                  gridTemplateColumns: { sm: 2 },
                })}
              >
                <card class={card().root}>
                  <card-header>
                    <card-title>Default density</card-title>
                    <card-description>Uses your brand's standard spacing scale.</card-description>
                  </card-header>
                  <card-footer>
                    <button type="button" class={button({ tone: "primary" })}>
                      Save changes
                    </button>
                  </card-footer>
                </card>
                <card data-spacing="compact" class={card().root}>
                  <card-header>
                    <card-title>Compact density</card-title>
                    <card-description>Tighter padding and gaps for dense tools.</card-description>
                  </card-header>
                  <card-footer>
                    <button type="button" class={button({ tone: "primary" })}>
                      Save changes
                    </button>
                  </card-footer>
                </card>
              </div>
            }
          />
        </div>
      </Section>

      <Section id="authoring" title="Define the scale as a focused file">
        <p class={ui({ maxWidth: ch(65) })}>
          Create <code class={ui({ textStyle: "code" })}>*.spacing.json</code> inside <code class={ui({ textStyle: "code" })}>spin/&lt;brand&gt;/themes/</code>.
          Override only the steps that change; every <code class={ui({ textStyle: "code" })}>p-*</code>, <code class={ui({ textStyle: "code" })}>gap-*</code>, and
          component padding token that reads those steps follows.
        </p>
        <div class={ui({ marginBlock: tokens.spacing[3] })}>
          <Code
            code={THEMES_SNIPPETS.spacingFacet}
            lang="json"
            title="spin/acme/themes/compact.spacing.json"
          />
        </div>
      </Section>

      <p class={ui({ maxWidth: ch(65), color: tokens.color.text_muted })}>
        Density composes with palettes and modes. A compact dark panel can set all three attributes
        on the same container without adding component-specific variants.
      </p>
    </main>
  );
}
