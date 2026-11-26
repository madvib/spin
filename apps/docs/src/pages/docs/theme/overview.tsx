/**
 * Themes & Tokens: the design contract from language to resolved theme.
 */
import { A } from "@solidjs/router";
import { createMemo, createSignal, For, Show } from "solid-js";
import type { JSX } from "solid-js";
import { setTheme, theme } from "@spinjs/kit";
import {
  Chip,
  Code,
  PageHeader,
  PropList,
  Section,
  type PropEntry,
} from "../../../ui/index.ts";
import { themeSummaries, type ThemeSummary } from "../../../markdown/theme-docs.ts";
import { THEMES_SNIPPETS } from "./themes.snippets.ts";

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
  { label: "surface", bgClass: "bg-surface", path: "color.surface" },
  {
    label: "raised",
    bgClass: "bg-surface-raised",
    path: "color.surface-raised",
  },
  { label: "text", bgClass: "bg-text", path: "color.text" },
  { label: "primary", bgClass: "bg-primary", path: "color.primary" },
  {
    label: "secondary",
    bgClass: "bg-secondary",
    path: "color.secondary",
  },
  { label: "accent", bgClass: "bg-accent", path: "color.accent" },
];

export default function ThemesOverview(): JSX.Element {
  const languages = themeSummaries();
  const [selectedName, setSelectedName] = createSignal<string>(
    languages[0]?.name ?? "minimal",
  );
  const selected = createMemo<ThemeSummary>(
    () =>
      languages.find((item) => item.name === selectedName()) ?? languages[0]!,
  );

  return (
    <main class="flex flex-col">
      <PageHeader
        title="Themes & Tokens"
        lede="One source of truth for everything the browser paints."
      />

      <Section id="contract" title="The theme is the design contract">
        <p class="max-w-prose">
          A Spin theme is not a stylesheet. It is the set of decisions that every
          stylesheet, utility, primitive, and copied component reads.
        </p>
        <p class="max-w-prose text-muted">
          This is the design system the rest of Spin spends. Start with the{" "}
          <A href="/docs/getting-started/design-systems">Design systems guide</A>{" "}
          for the model, or use <A href="/studio">Studio</A> to shape it visually.
        </p>
        <p class="max-w-prose">
          Colors, typography, spacing, radii, shadows, motion, and element
          defaults are declared once as universal tokens. Change a token at the
          source and every layer that spends it follows. That is how design stays
          close to code without turning each screen into a new design exercise.
        </p>
        <div class="my-4">
          <PropList items={MODEL_ITEMS} />
        </div>
      </Section>

      <Section id="languages" title="Start from a complete design language">
        <p class="max-w-prose">
          Spin ships six design languages. Each one is a working design system,
          not a palette preset: it includes type, spacing, shape, motion, and
          element defaults that work together.
        </p>
        <p class="max-w-prose">
          Select one to inspect its character. Your brand names the language it
          extends and stores only its own overrides, so improvements to the
          language can flow through without maintaining a full copy.
        </p>

        <div class="my-4 flex flex-col gap-4 rounded-lg border bg-surface-raised p-4">
          <div class="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
            <div class="flex flex-wrap items-center gap-1">
              <For each={languages}>
                {(item) => {
                  const isSelected = () => selected().name === item.name;
                  return (
                    <button
                      type="button"
                      onClick={() => setSelectedName(item.name)}
                      class={`bare cursor-pointer rounded-md border px-3 py-1 transition-colors duration-fast ${
                        isSelected()
                          ? "border-primary bg-primary text-on-primary type-body-emphasized"
                          : "border bg-surface text-muted hover:border-strong type-code"
                      }`}
                    >
                      {item.name}
                    </button>
                  );
                }}
              </For>
            </div>
            <button
              type="button"
              class="secondary"
              onClick={() => setTheme(selected().name)}
            >
              {theme() === selected().name
                ? `Active on site (${selected().name})`
                : `Apply ${selected().name} to site`}
            </button>
          </div>

          <div class="flex flex-col gap-3">
            <div class="flex flex-wrap items-baseline justify-between gap-2">
              <span class="type-body-emphasized">{selected().name}</span>
              <div class="flex flex-wrap items-center gap-1">
                <For each={selected().modes}>
                  {(item) => <Chip>{item}</Chip>}
                </For>
              </div>
            </div>
            <Show when={selected().thesis}>
              <p class="max-w-prose text-muted">{selected().thesis}</p>
            </Show>
            <div
              data-theme={selected().name}
              data-mode={selected().modes[0] ?? "light"}
              class="grid grid-cols-2 gap-2 rounded-md border bg-surface p-3 sm:grid-cols-3 md:grid-cols-6"
            >
              <For each={SWATCH_ROLES}>
                {(role) => {
                  const swatch = () =>
                    selected().palette.find((item) => item.path === role.path);
                  return (
                    <div class="flex flex-col gap-1">
                      <div
                        class={`h-8 w-full rounded-sm border ${role.bgClass}`}
                      />
                      <span class="type-caption-emphasized">{role.label}</span>
                      <span class="truncate type-code text-muted">
                        {swatch()?.value ?? "—"}
                      </span>
                    </div>
                  );
                }}
              </For>
            </div>
            <div class="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <For each={selected().signature}>
                {(entry) => (
                  <div class="flex flex-col gap-1 rounded-sm border bg-surface p-2">
                    <span class="type-code text-muted">{entry.path}</span>
                    <span class="truncate type-caption-emphasized">
                      {entry.value}
                    </span>
                  </div>
                )}
              </For>
            </div>
          </div>
        </div>

        <p class="max-w-prose">
          A brand stays small because it inherits the language. State the language
          and the decisions that change:
        </p>
        <div class="my-3">
          <Code
            code={THEMES_SNIPPETS.sparseExtends}
            lang="json"
            title="spin/acme/tokens.json"
          />
        </div>
        <p class="max-w-prose text-muted">
          Use <code>--vendor</code> only when you need a standalone snapshot of the
          full language. Most brands should keep the sparse <code>$extends</code>{" "}
          relationship.
        </p>
      </Section>

      <Section id="axes" title="Four axes compose without collision">
        <p class="max-w-prose">
          A page can change its theme, palette, density, and mode independently.
          Each axis owns a different part of the resolved design, so they layer
          instead of overwriting one another:
        </p>
        <div class="my-3">
          <Code
            code={THEMES_SNIPPETS.composedAxes}
            lang="html"
            title="Composing theme, palette, density, and mode"
          />
        </div>
        <p class="max-w-prose">
          The same attributes work on a nested section. A compact sidebar can keep
          the page's color and type while tightening its spacing; a callout can
          use another palette without duplicating the brand.
        </p>
        <div class="my-3">
          <Code
            code={THEMES_SNIPPETS.nestedFacets}
            lang="html"
            title="Scoped composition"
          />
        </div>
      </Section>

      <Section id="authoring" title="Choose the authoring surface">
        <p class="max-w-prose">
          Use <A href="/studio">Studio</A> when you want visual feedback while
          changing the design. It previews edits in memory, checks contrast and
          scale invariants, and saves the same token files you would edit by hand.
        </p>
        <p class="max-w-prose">
          Use your editor when you want direct control over the JSON, reviews, and
          merges. Both paths write the same contract; neither creates a separate
          runtime theme system.
        </p>
        <div class="my-3">
          <Code
            code={THEMES_SNIPPETS.studioConfig}
            lang="ts"
            title="spin.ts"
          />
        </div>
      </Section>

      <p class="max-w-prose text-muted">
        Continue with <A href="/docs/theme/customization">Theme Files</A>, then
        use <A href="/docs/theme/palettes">Colors</A>,{" "}
        <A href="/docs/theme/fonts">Typography</A>, and{" "}
        <A href="/docs/theme/modes">Light &amp; Dark Modes</A> to shape the
        individual axes. The complete token list lives in{" "}
        <A href="/docs/theme/reference">Token Reference</A>.
      </p>
    </main>
  );
}
