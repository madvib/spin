/**
 * Alternate Palettes: change one axis without forking the theme.
 */
import { A } from "@solidjs/router";
import type { JSX } from "solid-js";
import { mode } from "@spinjs/kit";
import { Code } from "@docs/ui/code-frame.tsx";
import { PageHeader, Section } from "@docs/ui/page-header.tsx";
import { Specimen } from "@docs/ui/specimen.tsx";
import { THEMES_SNIPPETS } from "./themes.snippets.ts";
import { ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "minimal-ui/tokens";
import { button } from "minimal-ui/primitives";

const PALETTE_SUBTREE_MARKUP = `<article data-palette="terracotta" class={card().root}>
  <div>
    <h3>Featured callout</h3>
    <p>
      Applies the terracotta palette while keeping the page's fonts, spacing, and corner radii.
    </p>
  </div>
  <div>
    <button type="button" class={button({ tone: "primary" })}>Explore collection</button>
  </div>
</article>`;

export default function ThemesFacets(): JSX.Element {
  const oppositeMode = () => (mode() === "dark" ? "light" : "dark");

  return (
    <main class={ui({ display: "flex", flexDirection: "column" })}>
      <PageHeader
        title="Alternate Palettes"
        lede="Change the colorway without duplicating the design."
      />

      <Section id="model" title="One brand, many colorways">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          A palette facet overrides color roles and inherits everything else from the brand:
          typography, spacing, shape, motion, and component behavior. That makes seasonal themes,
          workspace branding, and high-contrast sections variations of one design instead of
          separate themes to maintain.
        </p>
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Set <code class={ui({ textStyle: "code" })}>data-palette="&lt;name&gt;"</code> on the document to switch the whole product,
          or on a container to recolor one part of the page. Mode still composes with it.
        </p>
        <div class={ui({ marginBlock: tokens.spacing[4] })}>
          <Specimen
            title="Scoped palette + inverted mode on a single card"
            code={PALETTE_SUBTREE_MARKUP}
            preview={
              <div
                data-palette="terracotta"
                data-mode={oppositeMode()}
                class={ui({
                  display: "flex",
                  minWidth: 0,
                  flexDirection: "column",
                  gap: tokens.spacing[3],
                  borderRadius: tokens.radius.lg,
                  borderWidth: tokens.border.width,
                  borderStyle: "solid",
                  borderColor: tokens.color.border,
                  backgroundColor: tokens.color.surface,
                  padding: tokens.spacing[5],
                })}
              >
                <div class={ui({ textStyle: "heading" })}>Featured callout</div>
                <p class={ui({ color: tokens.color.text_muted })}>
                  Applies the Terracotta palette in {oppositeMode()} mode while keeping the active
                  design language's typography and geometry.
                </p>
                <div
                  class={ui({
                    display: "flex",
                    flexWrap: "wrap",
                    alignItems: "center",
                    gap: tokens.spacing[2],
                  })}
                >
                  <button type="button" class={button({ tone: "primary" })}>
                    Explore collection
                  </button>
                  <button type="button" class={button({ tone: "secondary" })}>
                    Learn more
                  </button>
                </div>
              </div>
            }
          />
        </div>
      </Section>

      <Section id="authoring" title="Author the colorway as a focused file">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Add <code class={ui({ textStyle: "code" })}>&lt;name&gt;.palette.json</code> inside <code class={ui({ textStyle: "code" })}>spin/&lt;brand&gt;/themes/</code>.
          Declare only the color roles that change. Spin validates every fill-and-ink pair in light
          and dark mode before the palette is served.
        </p>
        <div class={ui({ marginBlock: tokens.spacing[3] })}>
          <Code
            code={THEMES_SNIPPETS.paletteFacet}
            lang="json"
            title="spin/acme/themes/terracotta.palette.json"
          />
        </div>
      </Section>

      <p class={ui({ maxWidth: tokens.prose.measure, color: tokens.color.text_muted })}>
        Need a tighter layout instead of a new colorway? See{" "}
        <A href="/docs/theme/density">Density</A>. For the base palette roles, see{" "}
        <A href="/docs/theme/palettes">Colors</A>.
      </p>
    </main>
  );
}
