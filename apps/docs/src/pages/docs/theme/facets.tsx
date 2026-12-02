/**
 * Alternate Palettes: change one axis without forking the theme.
 */
import { A } from "@solidjs/router";
import type { JSX } from "solid-js";
import { mode } from "@spinjs/kit";
import { Code, PageHeader, Section, Specimen } from "../../../ui/index.ts";
import { THEMES_SNIPPETS } from "./themes.snippets.ts";

const PALETTE_SUBTREE_MARKUP = `<card data-palette="terracotta">
  <card-header>
    <card-title>Featured callout</card-title>
    <card-description>
      Applies the terracotta palette while keeping the page's fonts, spacing, and corner radii.
    </card-description>
  </card-header>
  <card-footer>
    <button type="button" class="primary">Explore collection</button>
  </card-footer>
</card>`;

export default function ThemesFacets(): JSX.Element {
  const oppositeMode = () => (mode() === "dark" ? "light" : "dark");

  return (
    <main class="flex flex-col">
      <PageHeader
        title="Alternate Palettes"
        lede="Change the colorway without duplicating the design."
      />

      <Section id="model" title="One brand, many colorways">
        <p class="max-w-prose">
          A palette facet overrides color roles and inherits everything else from
          the brand: typography, spacing, shape, motion, and component behavior.
          That makes seasonal themes, workspace branding, and high-contrast
          sections variations of one design instead of separate themes to
          maintain.
        </p>
        <p class="max-w-prose">
          Set <code>data-palette="&lt;name&gt;"</code> on the document to switch
          the whole product, or on a container to recolor one part of the page.
          Mode still composes with it.
        </p>
        <div class="my-4">
          <Specimen
            title="Scoped palette + inverted mode on a single card"
            code={PALETTE_SUBTREE_MARKUP}
            preview={
              <div
                data-palette="terracotta"
                data-mode={oppositeMode()}
                class="flex min-w-0 flex-col gap-3 rounded-lg border bg-surface p-5"
              >
                <div class="type-heading">Featured callout</div>
                <p class="text-muted">
                  Applies the Terracotta palette in {oppositeMode()} mode while
                  keeping the active design language's typography and geometry.
                </p>
                <div class="flex flex-wrap items-center gap-2">
                  <button type="button" class="primary">
                    Explore collection
                  </button>
                  <button type="button" class="secondary">
                    Learn more
                  </button>
                </div>
              </div>
            }
          />
        </div>
      </Section>

      <Section id="authoring" title="Author the colorway as a focused file">
        <p class="max-w-prose">
          Add <code>&lt;name&gt;.palette.json</code> inside{" "}
          <code>spin/&lt;brand&gt;/themes/</code>. Declare only the color roles that
          change. Spin validates every fill-and-ink pair in light and dark mode
          before the palette is served.
        </p>
        <div class="my-3">
          <Code
            code={THEMES_SNIPPETS.paletteFacet}
            lang="json"
            title="spin/acme/themes/terracotta.palette.json"
          />
        </div>
      </Section>

      <p class="max-w-prose text-muted">
        Need a tighter layout instead of a new colorway? See{" "}
        <A href="/docs/theme/density">Density</A>. For the base palette roles, see{" "}
        <A href="/docs/theme/palettes">Colors</A>.
      </p>
    </main>
  );
}
