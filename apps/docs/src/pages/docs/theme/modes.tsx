/**
 * Light & Dark Modes: one design resolved for different appearances.
 */
import { A } from "@solidjs/router";
import type { JSX } from "solid-js";
import { mode, theme } from "@spinjs/kit";
import { Code } from "@docs/ui/code-frame.tsx";
import { PageHeader, Section } from "@docs/ui/page-header.tsx";
import { SplitExample } from "@docs/ui/split-example.tsx";
import { THEMES_SNIPPETS } from "./themes.snippets.ts";
import { ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "spin/tokens";
import { badge, button } from "spin/primitives";

export default function ThemesModes(): JSX.Element {
  const oppositeMode = () => (mode() === "dark" ? "light" : "dark");
  const demoTheme = () => theme();

  return (
    <main class={ui({ display: "flex", flexDirection: "column" })}>
      <PageHeader
        title="Light & Dark Modes"
        lede="A new resolution of the same design, not a second theme."
      />

      <Section id="model" title="Markup names roles; the mode supplies values">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          A dark theme is not a pile of <code class={ui({ textStyle: "code" })}>dark:</code> overrides. It is the same semantic design
          resolved with different color, shadow, and focus values.
        </p>
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Markup keeps using <code class={ui({ textStyle: "code" })}>bg-surface</code>, <code class={ui({ textStyle: "code" })}>text-muted</code>, and{" "}
          <code class={ui({ textStyle: "code" })}>border</code>. Set <code class={ui({ textStyle: "code" })}>data-mode="dark"</code> on the document or a container and
          the CSS custom properties update in place. Everything inside that subtree repaints without
          changing the markup.
        </p>
        <div class={ui({ marginBlock: tokens.spacing[4] })}>
          <SplitExample
            title={`Live subtree scoping — page is ${mode()}, inner card is ${oppositeMode()}`}
            code={THEMES_SNIPPETS.subtreeMode}
            lang="html"
            playgroundExample="themes-dual-mode"
          >
            <div
              class={ui({
                display: "grid",
                width: "full",
                gap: tokens.spacing[3],
                gridTemplateColumns: { sm: 2 },
              })}
            >
              <div
                data-theme={demoTheme()}
                data-mode={mode()}
                class={ui({
                  display: "flex",
                  flexDirection: "column",
                  gap: tokens.spacing[2],
                  borderRadius: tokens.radius.md,
                  borderWidth: tokens.border.width,
                  borderStyle: "solid",
                  borderColor: tokens.color.border,
                  backgroundColor: tokens.color.surface_raised,
                  padding: tokens.spacing[4],
                })}
              >
                <span class={ui({ textStyle: "code", color: tokens.color.text_muted })}>
                  data-mode="{mode()}" (page)
                </span>
                <p class={ui({ color: tokens.color.text_muted })}>
                  Inherits the page's current mode.
                </p>
                <div
                  class={ui({
                    display: "flex",
                    alignItems: "center",
                    gap: tokens.spacing[2],
                    paddingTop: tokens.spacing[1],
                  })}
                >
                  <button type="button" class={button({ tone: "primary" })}>
                    Primary
                  </button>
                  <span class={badge({})}>Badge</span>
                </div>
              </div>
              <div
                data-theme={demoTheme()}
                data-mode={oppositeMode()}
                class={ui({
                  display: "flex",
                  flexDirection: "column",
                  gap: tokens.spacing[2],
                  borderRadius: tokens.radius.md,
                  borderWidth: tokens.border.width,
                  borderStyle: "solid",
                  borderColor: tokens.color.border,
                  backgroundColor: tokens.color.surface_raised,
                  padding: tokens.spacing[4],
                })}
              >
                <span class={ui({ textStyle: "code", color: tokens.color.text_muted })}>
                  data-mode="{oppositeMode()}" (subtree)
                </span>
                <p class={ui({ color: tokens.color.text_muted })}>
                  Scoped to the opposite mode on this container.
                </p>
                <div
                  class={ui({
                    display: "flex",
                    alignItems: "center",
                    gap: tokens.spacing[2],
                    paddingTop: tokens.spacing[1],
                  })}
                >
                  <button type="button" class={button({ tone: "primary" })}>
                    Primary
                  </button>
                  <span class={badge({})}>Badge</span>
                </div>
              </div>
            </div>
          </SplitExample>
        </div>
      </Section>

      <Section id="overrides" title="Override only the tokens that change">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          A token's <code class={ui({ textStyle: "code" })}>$value</code> is its base. Add <code class={ui({ textStyle: "code" })}>$modes.dark</code> when that token
          needs a different value in dark mode. Tokens that do not change inherit the base value,
          and aliases resolve inside the active mode.
        </p>
        <div class={ui({ marginBlock: tokens.spacing[3] })}>
          <Code code={THEMES_SNIPPETS.modeToken} lang="json" title="spin/acme/tokens.json" />
        </div>
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Studio writes these overrides when you edit a role in the dark preview. The JSON is the
          same document you can edit and review by hand.
        </p>
      </Section>

      <Section id="invariance" title="Mode changes must not move the layout">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Switching appearance should never reflow a paragraph or resize a control. Spin therefore
          allows mode overrides only for roles that can change appearance without changing
          structure: color, shadow, and focus geometry.
        </p>
        <ul class={ui({ maxWidth: tokens.prose.measure })}>
          <li>
            <strong>May vary:</strong> <code class={ui({ textStyle: "code" })}>color.*</code>, <code class={ui({ textStyle: "code" })}>shadow.*</code>, per-element
            color and shadow tokens, and focus ring geometry.
          </li>
          <li>
            <strong>Stay constant:</strong> spacing, typography, radius, border width, motion,
            breakpoints, icon sizes, and stacking.
          </li>
        </ul>
        <p class={ui({ maxWidth: tokens.prose.measure, color: tokens.color.text_muted })}>
          The invariance check rejects a <code class={ui({ textStyle: "code" })}>$modes</code> override on a token that would move the
          layout.
        </p>
      </Section>

      <Section id="switching" title="Switch modes from your UI">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Copy the mode picker when you want a ready-made control, or set the dataset directly. Spin
          reads <code class={ui({ textStyle: "code" })}>data-mode</code> from the document, so one assignment changes the whole page.
        </p>
        <div class={ui({ marginBlock: tokens.spacing[3] })}>
          <Code code={THEMES_SNIPPETS.pickers} lang="ts" title="Switching modes" />
        </div>
      </Section>

      <p class={ui({ maxWidth: tokens.prose.measure, color: tokens.color.text_muted })}>
        Palette and density facets compose with mode. See{" "}
        <A href="/docs/theme/facets">Alternate Palettes</A> and{" "}
        <A href="/docs/theme/density">Density</A>.
      </p>
    </main>
  );
}
