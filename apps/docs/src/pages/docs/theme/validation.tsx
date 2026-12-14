/**
 * Theme Validation: catch broken design decisions before the browser.
 */
import { A } from "@solidjs/router";
import type { JSX } from "solid-js";
import { Code } from "@docs/ui/code-frame.tsx";
import { PageHeader, Section } from "@docs/ui/page-header.tsx";
import { PropList, type PropEntry } from "@docs/ui/prop-list.tsx";
import { THEMES_SNIPPETS } from "./themes.snippets.ts";
import { ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "minimal-ui/tokens";

const CHECK_ITEMS: readonly PropEntry[] = [
  {
    name: "Completeness",
    badge: "valid contract",
    description:
      "The document parses as DTCG, aliases resolve, token types are closed, and every required design role is present.",
  },
  {
    name: "Legibility",
    badge: "contrast floors",
    description:
      "Every required foreground-and-background pair clears its WCAG floor in every declared mode.",
  },
  {
    name: "Scales",
    badge: "ordered ramps",
    description:
      "Spacing and type-size steps increase in order, so the scale behaves predictably when markup composes it.",
  },
  {
    name: "Motion",
    badge: "safe timing",
    description:
      "Durations are ordered, easing curves are valid, and looping motion stays below the strobe threshold.",
  },
  {
    name: "Modes",
    badge: "declared appearances",
    description:
      "Mode overrides name modes the theme declares and do not repeat the base value without a reason.",
  },
  {
    name: "Invariance",
    badge: "zero layout shift",
    description:
      "Only appearance roles vary by mode; spacing, typography, radius, and motion stay structurally constant.",
  },
];

export default function ThemesValidation(): JSX.Element {
  return (
    <main class={ui({ display: "flex", flexDirection: "column" })}>
      <PageHeader
        title="Theme Validation"
        lede="Catch broken design decisions before they reach the browser."
      />

      <Section id="workflow" title="The same checks, wherever you work">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Studio checks edits while you make them. The linter brings the same findings into your
          editor and CI. The CLI gives you a direct view of a brand and its issues.
        </p>
        <div class={ui({ marginBlock: tokens.spacing[3] })}>
          <Code code={THEMES_SNIPPETS.cliAnalyze} lang="bash" title="Lint and theme commands" />
        </div>
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          All three surfaces run the same theme validation pipeline, so a finding does not change
          meaning depending on where you see it.
        </p>
      </Section>

      <Section id="checks" title="What the validator protects">
        <div class={ui({ marginBlock: tokens.spacing[3] })}>
          <PropList items={CHECK_ITEMS} />
        </div>
        <p class={ui({ maxWidth: tokens.prose.measure, color: tokens.color.text_muted })}>
          Exact contrast floors, required roles, and token paths live in{" "}
          <A href="/docs/theme/reference">Token Reference</A>. This page explains what each check is
          for; the reference is the lookup table.
        </p>
      </Section>

      <Section id="programmatic" title="Validate agent-authored or user-supplied themes">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Import <code class={ui({ textStyle: "code" })}>validateTheme</code> from <code class={ui({ textStyle: "code" })}>@spinjs/dev/theme</code> when your own tests,
          build scripts, or agent workflows need to validate a theme document before saving it.
        </p>
        <div class={ui({ marginBlock: tokens.spacing[3] })}>
          <Code code={THEMES_SNIPPETS.validateTheme} lang="ts" title="Programmatic validation" />
        </div>
      </Section>

      <Section id="runtime" title="Read resolved values when CSS is not enough">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Markup, CSS, and components consume custom properties. Use <code class={ui({ textStyle: "code" })}>resolveTheme</code> when
          JavaScript needs the concrete value for a canvas, chart, document metadata, or another
          runtime API.
        </p>
        <div class={ui({ marginBlock: tokens.spacing[3] })}>
          <Code
            code={THEMES_SNIPPETS.resolveTheme}
            lang="ts"
            title="Reading resolved token values"
          />
        </div>
      </Section>
    </main>
  );
}
