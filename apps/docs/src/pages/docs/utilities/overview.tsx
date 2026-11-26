/**
 * Utility Classes: a familiar atomic language with a closed vocabulary.
 */
import { A } from "@solidjs/router";
import type { JSX } from "solid-js";
import { theme } from "@spinjs/kit";
import { PageHeader, Section, Specimen } from "../../../ui/index.ts";

const TRANSFERS_SNIPPET = `<div class="rounded-lg border bg-surface p-4">
  <div class="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
    <div>
      <strong>Edge routing</strong>
      <small class="block">3 regions active across 12 pop nodes</small>
    </div>
    <div
      tabindex="0"
      class="inline-flex items-center gap-2 rounded-md border bg-surface px-3 py-2 transition-colors duration-fast hover:bg-surface-raised"
    >
      <strong>Inspect routes</strong>
      <kbd>⌘K</kbd>
    </div>
  </div>
  <div class="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
    <div class="rounded-md border bg-surface-raised p-3">
      <strong>us-east</strong>
      <small class="block">14 ms p95</small>
    </div>
    <div class="rounded-md border bg-surface-raised p-3">
      <strong>eu-central</strong>
      <small class="block">19 ms p95</small>
    </div>
    <div class="rounded-md border bg-surface-raised p-3">
      <strong>ap-northeast</strong>
      <small class="block">27 ms p95</small>
    </div>
  </div>
</div>`;

const BUILD_SNIPPET = `[spin] \`p-13\` in src/App.tsx generates no CSS — it is not in the spin vocabulary. Did you mean \`p-12\`?
[spin] \`bg-blue-500\` in src/App.tsx generates no CSS — it is not in the spin vocabulary. Drop it.`;

const MEASUREMENT_SNIPPET = `<div class="relative w-[13rem] rounded-md border bg-surface/80 p-3">
  <span class="absolute top-[3px] right-2 h-2 w-2 rounded-full bg-primary text-on-primary"></span>
  <strong>Pinned rail</strong>
  <small class="block">w-[13rem] · top-[3px]</small>
</div>`;

export default function StylingUtilities(): JSX.Element {
  return (
    <main class="flex flex-col">
      <PageHeader
        title="Utility Classes"
        lede="A familiar atomic language with a closed vocabulary."
      />

      <Section id="language" title="Familiar to write. Constrained by design.">
        <p class="max-w-prose">
          Spin uses Tailwind-style utility syntax because it is one of the most
          familiar interfaces in coding-agent training data. Humans and agents can
          compose layouts, spacing, surfaces, and responsive behavior without
          learning a new API for every screen.
        </p>
        <p class="max-w-prose">
          The difference from raw CSS is the contract. Every utility resolves
          through the theme, and the production build rejects classes that cannot
          produce CSS. Familiarity stays; unlimited drift does not.
        </p>
        <div class="my-3">
          <Specimen
            title="Atomic classes compose a complete layout"
            code={TRANSFERS_SNIPPET}
            preview={
              <div class="rounded-lg border bg-surface p-4">
                <div class="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                  <div>
                    <strong>Edge routing</strong>
                    <small class="block">3 regions active across 12 pop nodes</small>
                  </div>
                  <div
                    tabindex="0"
                    class="inline-flex items-center gap-2 rounded-md border bg-surface px-3 py-2 transition-colors duration-fast hover:bg-surface-raised"
                  >
                    <strong>Inspect routes</strong>
                    <kbd>⌘K</kbd>
                  </div>
                </div>
                <div class="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
                  {["us-east", "eu-central", "ap-northeast"].map((region) => (
                    <div class="rounded-md border bg-surface-raised p-3">
                      <strong>{region}</strong>
                      <small class="block">Active edge region</small>
                    </div>
                  ))}
                </div>
              </div>
            }
          />
        </div>
      </Section>

      <Section id="contract" title="Every class has to earn its CSS">
        <p class="max-w-prose">
          <code>p-4</code> spends <code>spacing.4</code>.{" "}
          <code>bg-surface-raised</code> spends <code>color.surface-raised</code>.{" "}
          <code>rounded-md</code> spends <code>radius.md</code>. The token is the
          design decision; the class is how markup spends it.
        </p>
        <p class="max-w-prose">
          A typo or an off-theme value does not become dead markup that ships
          silently. The build names the file, the class, and the nearest valid
          replacement.
        </p>
        <div class="my-3">
          <Specimen
            title="The build reports classes the active theme cannot produce"
            code={BUILD_SNIPPET}
            lang="bash"
            preview={
              <div class="flex flex-col gap-3">
                <div class="rounded-md border bg-surface p-4">
                  <div class="flex flex-wrap items-center justify-between gap-2">
                    <strong>Resolved against {theme()}</strong>
                    <badge class="badge-success">Build green</badge>
                  </div>
                  <div class="mt-3 flex flex-wrap items-center gap-2">
                    <code>p-4</code>
                    <code>bg-surface-raised</code>
                    <code>rounded-md</code>
                  </div>
                </div>
                <div class="rounded-md border bg-surface p-3">
                  <div class="flex flex-wrap items-center justify-between gap-2">
                    <strong>Undeclared step or palette class</strong>
                    <badge class="badge-danger">Build error</badge>
                  </div>
                  <div class="mt-2 flex flex-wrap items-center gap-2">
                    <code>p-13</code>
                    <small>→ suggests</small>
                    <code>p-12</code>
                    <code>bg-blue-500</code>
                    <small>→ use a semantic role</small>
                  </div>
                </div>
              </div>
            }
          />
        </div>
      </Section>

      <Section id="measurements" title="Decisions come from tokens. Measurements can be local.">
        <p class="max-w-prose">
          Use the scale first: <code>p-4</code>, <code>gap-6</code>,{" "}
          <code>rounded-lg</code>, <code>bg-surface</code>, and{" "}
          <code>type-body</code>. Bracketed numbers such as{" "}
          <code>w-[13rem]</code> and <code>top-[3px]</code> exist for one-off
          geometry that the theme has no reason to name.
        </p>
        <p class="max-w-prose">
          Bracketed colors and font sizes are different. They make a design
          decision without telling the theme, so they do not resolve. Put the
          value in the theme and spend it through a role or named style.
        </p>
        <div class="my-3">
          <Specimen
            title="Local geometry is allowed; off-theme color and type are not"
            code={MEASUREMENT_SNIPPET}
            preview={
              <div class="relative w-[13rem] rounded-md border bg-surface/80 p-3">
                <span
                  class="absolute top-[3px] right-2 h-2 w-2 rounded-full bg-primary text-on-primary"
                  aria-hidden="true"
                />
                <strong>Pinned rail</strong>
                <small class="block">
                  Measured with <code>w-[13rem]</code> and <code>top-[3px]</code>
                </small>
              </div>
            }
          />
        </div>
      </Section>

      <Section id="guides" title="Use the right guide for the job">
        <p class="max-w-prose">
          <A href="/docs/utilities/layout">Layout</A> covers spacing, sizing,
          responsive breakpoints, positioning, and anchors.{" "}
          <A href="/docs/utilities/surfaces">Surfaces</A> covers color roles,
          borders, text tones, opacity, and scoped modes.{" "}
          <A href="/docs/utilities/motion">Motion</A> covers transitions,
          easing, entrances, and reduced motion.{" "}
          <A href="/docs/utilities/shortcuts">Shortcuts</A> covers the layouts
          your project repeats.
        </p>
        <p class="max-w-prose text-muted">
          Utilities spend the design system rather than defining a second one.
          Start with <A href="/docs/getting-started/design-systems">Design systems</A>{" "}
          for the model. The generated list of every utility lives in the{" "}
          <A href="/docs/utilities/catalog">Utility Catalog</A>.
        </p>
      </Section>
    </main>
  );
}
