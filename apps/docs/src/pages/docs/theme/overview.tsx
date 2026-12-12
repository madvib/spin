/**
 * Themes & Tokens: the design contract from language to resolved theme.
 */
import { A } from "@solidjs/router";
import { createMemo, createSignal, For, Show } from "solid-js";
import type { JSX } from "solid-js";
import { setTheme, theme } from "@spinjs/kit";
import { Code } from "@docs/ui/code-frame.tsx";
import { Chip, PageHeader, Section } from "@docs/ui/page-header.tsx";
import { PropList, type PropEntry } from "@docs/ui/prop-list.tsx";
import { themeSummaries, type ThemeSummary } from "../../../markdown/theme-docs.ts";
import { THEMES_SNIPPETS } from "./themes.snippets.ts";
import { ch, cx, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "spin/tokens";
import { button } from "spin/primitives";

const MODEL_ITEMS: readonly PropEntry[] = [
  {
    name: "Design language",
    badge: "starting point",
    description:
      "A complete shipped design: color roles, type, spacing, shape, motion, and element defaults. Your brand builds on it without copying it.",
  },
  {
    name: "Brand",
    badge: "spin/<brand>/",
    description:
      "The decisions your product owns. A sparse tokens.json names its design language and states only the overrides that make the design yours.",
  },
  {
    name: "Facet",
    badge: "optional overlay",
    description:
      "A palette or spacing scale that changes one axis while inheriting the rest of the brand. Use it for seasonal colorways, compact tools, or scoped sections.",
  },
  {
    name: "Resolved theme",
    badge: "what the browser wears",
    description:
      "The brand plus the active palette, density, and mode, resolved into CSS custom properties. Markup reads roles; the browser receives concrete values.",
  },
];

const SWATCH_ROLES: readonly {
  readonly label: string;
  readonly bgClass: string;
  readonly path: string;
}[] = [
  { label: "surface", bgClass: ui({ backgroundColor: tokens.color.surface }), path: "color.surface" },
  {
    label: "raised",
    bgClass: ui({ backgroundColor: tokens.color.surface_raised }),
    path: "color.surface-raised",
  },
  { label: "text", bgClass: ui({ backgroundColor: tokens.color.text }), path: "color.text" },
  { label: "primary", bgClass: ui({ backgroundColor: tokens.color.primary }), path: "color.primary" },
  {
    label: "secondary",
    bgClass: ui({ backgroundColor: tokens.color.secondary }),
    path: "color.secondary",
  },
  { label: "accent", bgClass: ui({ backgroundColor: tokens.color.accent }), path: "color.accent" },
];

export default function ThemesOverview(): JSX.Element {
  const languages = themeSummaries();
  const [selectedName, setSelectedName] = createSignal<string>(languages[0]?.name ?? "minimal");
  const selected = createMemo<ThemeSummary>(
    () => languages.find((item) => item.name === selectedName()) ?? languages[0]!,
  );

  return (
    <main class={ui({ display: "flex", flexDirection: "column" })}>
      <PageHeader
        title="Themes & Tokens"
        lede="One source of truth for everything the browser paints."
      />

      <Section id="contract" title="The theme is the design contract">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          A Spin theme is not a stylesheet. It is the set of decisions that every stylesheet,
          utility, primitive, and copied component reads.
        </p>
        <p class={ui({ maxWidth: tokens.prose.measure, color: tokens.color.text_muted })}>
          This is the design system the rest of Spin spends. Start with the{" "}
          <A href="/docs/getting-started/design-systems">Design systems guide</A> for the model, or
          use <A href="/studio">Studio</A> to shape it visually.
        </p>
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Colors, typography, spacing, radii, shadows, motion, and element defaults are declared
          once as universal tokens. Change a token at the source and every layer that spends it
          follows. That is how design stays close to code without turning each screen into a new
          design exercise.
        </p>
        <div class={ui({ marginBlock: tokens.spacing[4] })}>
          <PropList items={MODEL_ITEMS} />
        </div>
      </Section>

      <Section id="languages" title="Start from a complete design language">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Spin ships six design languages. Each one is a working design system, not a palette
          preset: it includes type, spacing, shape, motion, and element defaults that work together.
        </p>
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Select one to inspect its character. Your brand names the language it extends and stores
          only its own overrides, so improvements to the language can flow through without
          maintaining a full copy.
        </p>

        <div
          class={ui({
            marginBlock: tokens.spacing[4],
            display: "flex",
            flexDirection: "column",
            gap: tokens.spacing[4],
            borderRadius: tokens.radius.lg,
            borderWidth: tokens.border.width,
            borderStyle: "solid",
            borderColor: tokens.color.border,
            backgroundColor: tokens.color.surface_raised,
            padding: tokens.spacing[4],
          })}
        >
          <div
            class={ui({
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "between",
              gap: tokens.spacing[2],
              borderBottomWidth: tokens.border.width,
              borderStyle: "solid",
              borderColor: tokens.color.border,
              paddingBottom: tokens.spacing[3],
            })}
          >
            <div
              class={ui({
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                gap: tokens.spacing[1],
              })}
            >
              <For each={languages}>
                {(item) => {
                  const isSelected = () => selected().name === item.name;
                  return (
                    <button
                      type="button"
                      onClick={() => setSelectedName(item.name)}
                      class={
                        isSelected()
                          ? cx(
                              button({ tone: "bare" }),
                              ui({
                                cursor: "pointer",
                                borderRadius: tokens.radius.md,
                                borderWidth: tokens.border.width,
                                borderStyle: "solid",
                                borderColor: tokens.color.primary,
                                backgroundColor: tokens.color.primary,
                                color: tokens.color.on_primary,
                                paddingInline: tokens.spacing[3],
                                paddingBlock: tokens.spacing[1],
                                textStyle: "body-emphasized",
                                transitionProperty: "colors",
                                transitionDuration: tokens.motion.duration.fast,
                              }),
                            )
                          : cx(
                              button({ tone: "bare" }),
                              ui({
                                cursor: "pointer",
                                borderRadius: tokens.radius.md,
                                borderWidth: tokens.border.width,
                                borderStyle: "solid",
                                borderColor: tokens.color.border,
                                backgroundColor: tokens.color.surface,
                                color: tokens.color.text_muted,
                                paddingInline: tokens.spacing[3],
                                paddingBlock: tokens.spacing[1],
                                textStyle: "code",
                                transitionProperty: "colors",
                                transitionDuration: tokens.motion.duration.fast,
                                states: { hover: { borderColor: tokens.color.border_strong } },
                              }),
                            )
                      }
                    >
                      {item.name}
                    </button>
                  );
                }}
              </For>
            </div>
            <button
              type="button"
              class={button({ tone: "secondary" })}
              onClick={() => setTheme(selected().name)}
            >
              {theme() === selected().name
                ? `Active on site (${selected().name})`
                : `Apply ${selected().name} to site`}
            </button>
          </div>

          <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[3] })}>
            <div
              class={ui({
                display: "flex",
                flexWrap: "wrap",
                alignItems: "baseline",
                justifyContent: "between",
                gap: tokens.spacing[2],
              })}
            >
              <span class={ui({ textStyle: "body-emphasized" })}>{selected().name}</span>
              <div
                class={ui({
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  gap: tokens.spacing[1],
                })}
              >
                <For each={selected().modes}>{(item) => <Chip>{item}</Chip>}</For>
              </div>
            </div>
            <Show when={selected().thesis}>
              <p class={ui({ maxWidth: tokens.prose.measure, color: tokens.color.text_muted })}>
                {selected().thesis}
              </p>
            </Show>
            <div
              data-theme={selected().name}
              data-mode={selected().modes[0] ?? "light"}
              class={ui({
                display: "grid",
                gridTemplateColumns: { base: 2, sm: 3, md: 6 },
                gap: tokens.spacing[2],
                borderRadius: tokens.radius.md,
                borderWidth: tokens.border.width,
                borderStyle: "solid",
                borderColor: tokens.color.border,
                backgroundColor: tokens.color.surface,
                padding: tokens.spacing[3],
              })}
            >
              <For each={SWATCH_ROLES}>
                {(role) => {
                  const swatch = () => selected().palette.find((item) => item.path === role.path);
                  return (
                    <div
                      class={ui({
                        display: "flex",
                        flexDirection: "column",
                        gap: tokens.spacing[1],
                      })}
                    >
                      <div
                        class={cx(
                          ui({
                            height: tokens.spacing[8],
                            width: "full",
                            borderRadius: tokens.radius.sm,
                            borderWidth: tokens.border.width,
                            borderStyle: "solid",
                            borderColor: tokens.color.border,
                          }),
                          role.bgClass,
                        )}
                      />
                      <span class={ui({ textStyle: "caption-emphasized" })}>{role.label}</span>
                      <span
                        class={ui({
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                          textStyle: "code",
                          color: tokens.color.text_muted,
                        })}
                      >
                        {swatch()?.value ?? "—"}
                      </span>
                    </div>
                  );
                }}
              </For>
            </div>
            <div
              class={ui({
                display: "grid",
                gridTemplateColumns: { base: 2, sm: 4 },
                gap: tokens.spacing[2],
              })}
            >
              <For each={selected().signature}>
                {(entry) => (
                  <div
                    class={ui({
                      display: "flex",
                      flexDirection: "column",
                      gap: tokens.spacing[1],
                      borderRadius: tokens.radius.sm,
                      borderWidth: tokens.border.width,
                      borderStyle: "solid",
                      borderColor: tokens.color.border,
                      backgroundColor: tokens.color.surface,
                      padding: tokens.spacing[2],
                    })}
                  >
                    <span class={ui({ textStyle: "code", color: tokens.color.text_muted })}>
                      {entry.path}
                    </span>
                    <span
                      class={ui({
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                        textStyle: "caption-emphasized",
                      })}
                    >
                      {entry.value}
                    </span>
                  </div>
                )}
              </For>
            </div>
          </div>
        </div>

        <p class={ui({ maxWidth: tokens.prose.measure })}>
          A brand stays small because it inherits the language. State the language and the decisions
          that change:
        </p>
        <div class={ui({ marginBlock: tokens.spacing[3] })}>
          <Code code={THEMES_SNIPPETS.sparseExtends} lang="json" title="spin/acme/tokens.json" />
        </div>
        <p class={ui({ maxWidth: tokens.prose.measure, color: tokens.color.text_muted })}>
          Use <code class={ui({ textStyle: "code" })}>--vendor</code> only when you need a standalone snapshot of the full language.
          Most brands should keep the sparse <code class={ui({ textStyle: "code" })}>$extends</code> relationship.
        </p>
      </Section>

      <Section id="axes" title="Four axes compose without collision">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          A page can change its theme, palette, density, and mode independently. Each axis owns a
          different part of the resolved design, so they layer instead of overwriting one another:
        </p>
        <div class={ui({ marginBlock: tokens.spacing[3] })}>
          <Code
            code={THEMES_SNIPPETS.composedAxes}
            lang="html"
            title="Composing theme, palette, density, and mode"
          />
        </div>
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          The same attributes work on a nested section. A compact sidebar can keep the page's color
          and type while tightening its spacing; a callout can use another palette without
          duplicating the brand.
        </p>
        <div class={ui({ marginBlock: tokens.spacing[3] })}>
          <Code code={THEMES_SNIPPETS.nestedFacets} lang="html" title="Scoped composition" />
        </div>
      </Section>

      <Section id="authoring" title="Choose the authoring surface">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Use <A href="/studio">Studio</A> when you want visual feedback while changing the design.
          It previews edits in memory, checks contrast and scale invariants, and saves the same
          token files you would edit by hand.
        </p>
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Use your editor when you want direct control over the JSON, reviews, and merges. Both
          paths write the same contract; neither creates a separate runtime theme system.
        </p>
        <div class={ui({ marginBlock: tokens.spacing[3] })}>
          <Code code={THEMES_SNIPPETS.studioConfig} lang="ts" title="spin.ts" />
        </div>
      </Section>

      <p class={ui({ maxWidth: tokens.prose.measure, color: tokens.color.text_muted })}>
        Continue with <A href="/docs/theme/customization">Theme Files</A>, then use{" "}
        <A href="/docs/theme/palettes">Colors</A>, <A href="/docs/theme/fonts">Typography</A>, and{" "}
        <A href="/docs/theme/modes">Light &amp; Dark Modes</A> to shape the individual axes. The
        complete token list lives in <A href="/docs/theme/reference">Token Reference</A>.
      </p>
    </main>
  );
}
