/**
 * Utility Classes: a familiar atomic language with a closed vocabulary.
 */
import { A } from "@solidjs/router";
import type { JSX } from "solid-js";
import { theme } from "@spinjs/kit";
import { PageHeader, Section } from "@docs/ui/page-header.tsx";
import { Specimen } from "@docs/ui/specimen.tsx";
import { mix, rem, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "spin/tokens";
import { badge } from "spin/primitives";

const TRANSFERS_SNIPPET = `<div class={ui({ borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface, padding: tokens.spacing[4] })}>
  <div class={ui({ display: "flex", flexDirection: { base: "column", md: "row" }, gap: tokens.spacing[2], alignItems: { md: "center" }, justifyContent: { md: "between" } })}>
    <div>
      <strong>Edge routing</strong>
      <small class={ui({ display: "block" })}>3 regions active across 12 pop nodes</small>
    </div>
    <div
      tabindex="0"
      class={ui({ display: "inline-flex", alignItems: "center", gap: tokens.spacing[2], borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface, paddingInline: tokens.spacing[3], paddingBlock: tokens.spacing[2], transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, states: { hover: { backgroundColor: tokens.color.surface_raised } } })}
    >
      <strong>Inspect routes</strong>
      <kbd>⌘K</kbd>
    </div>
  </div>
  <div class={ui({ marginTop: tokens.spacing[4], display: "grid", gridTemplateColumns: { base: 1, md: 3 }, gap: tokens.spacing[3] })}>
    <div class={ui({ borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[3] })}>
      <strong>us-east</strong>
      <small class={ui({ display: "block" })}>14 ms p95</small>
    </div>
    <div class={ui({ borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[3] })}>
      <strong>eu-central</strong>
      <small class={ui({ display: "block" })}>19 ms p95</small>
    </div>
    <div class={ui({ borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[3] })}>
      <strong>ap-northeast</strong>
      <small class={ui({ display: "block" })}>27 ms p95</small>
    </div>
  </div>
</div>`;

const BUILD_SNIPPET = `[spin] \`p-13\` in src/App.tsx generates no CSS — it is not in the spin vocabulary. Did you mean \`p-12\`?
[spin] \`bg-blue-500\` in src/App.tsx generates no CSS — it is not in the spin vocabulary. Drop it.`;

const MEASUREMENT_SNIPPET = `<div
  class={ui({
    position: "relative",
    width: rem(13),
    borderRadius: tokens.radius.md,
    borderWidth: tokens.border.width,
    borderStyle: "solid",
    borderColor: tokens.color.border,
    backgroundColor: mix(tokens.color.surface, "transparent", 80),
    padding: tokens.spacing[3],
  })}
>
  <span
    class={ui({
      position: "absolute",
      top: 3,
      right: tokens.spacing[2],
      height: tokens.spacing[2],
      width: tokens.spacing[2],
      borderRadius: tokens.radius.full,
      backgroundColor: tokens.color.primary,
      color: tokens.color.on_primary,
    })}
  />
  <strong>Pinned rail</strong>
  <small class={ui({ display: "block" })}>rem(13) · top: 3</small>
</div>`;

export default function StylingUtilities(): JSX.Element {
  return (
    <main class={ui({ display: "flex", flexDirection: "column" })}>
      <PageHeader
        title="Utility Classes"
        lede="A familiar atomic language with a closed vocabulary."
      />

      <Section id="language" title="Familiar to write. Constrained by design.">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Spin uses Tailwind-style utility syntax because it is one of the most familiar interfaces
          in coding-agent training data. Humans and agents can compose layouts, spacing, surfaces,
          and responsive behavior without learning a new API for every screen.
        </p>
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          The difference from raw CSS is the contract. Every utility resolves through the theme, and
          the production build rejects classes that cannot produce CSS. Familiarity stays; unlimited
          drift does not.
        </p>
        <div class={ui({ marginBlock: tokens.spacing[3] })}>
          <Specimen
            title="Atomic classes compose a complete layout"
            code={TRANSFERS_SNIPPET}
            preview={
              <div
                class={ui({
                  borderRadius: tokens.radius.lg,
                  borderWidth: tokens.border.width,
                  borderStyle: "solid",
                  borderColor: tokens.color.border,
                  backgroundColor: tokens.color.surface,
                  padding: tokens.spacing[4],
                })}
              >
                <div
                  class={ui({
                    display: "flex",
                    flexDirection: { base: "column", md: "row" },
                    gap: tokens.spacing[2],
                    alignItems: { md: "center" },
                    justifyContent: { md: "between" },
                  })}
                >
                  <div>
                    <strong>Edge routing</strong>
                    <small class={ui({ display: "block" })}>
                      3 regions active across 12 pop nodes
                    </small>
                  </div>
                  <div
                    tabindex="0"
                    class={ui({
                      display: "inline-flex",
                      alignItems: "center",
                      gap: tokens.spacing[2],
                      borderRadius: tokens.radius.md,
                      borderWidth: tokens.border.width,
                      borderStyle: "solid",
                      borderColor: tokens.color.border,
                      backgroundColor: tokens.color.surface,
                      paddingInline: tokens.spacing[3],
                      paddingBlock: tokens.spacing[2],
                      transitionProperty: "colors",
                      transitionDuration: tokens.motion.duration.fast,
                      states: { hover: { backgroundColor: tokens.color.surface_raised } },
                    })}
                  >
                    <strong>Inspect routes</strong>
                    <kbd>⌘K</kbd>
                  </div>
                </div>
                <div
                  class={ui({
                    marginTop: tokens.spacing[4],
                    display: "grid",
                    gridTemplateColumns: { base: 1, md: 3 },
                    gap: tokens.spacing[3],
                  })}
                >
                  {["us-east", "eu-central", "ap-northeast"].map((region) => (
                    <div
                      class={ui({
                        borderRadius: tokens.radius.md,
                        borderWidth: tokens.border.width,
                        borderStyle: "solid",
                        borderColor: tokens.color.border,
                        backgroundColor: tokens.color.surface_raised,
                        padding: tokens.spacing[3],
                      })}
                    >
                      <strong>{region}</strong>
                      <small class={ui({ display: "block" })}>Active edge region</small>
                    </div>
                  ))}
                </div>
              </div>
            }
          />
        </div>
      </Section>

      <Section id="contract" title="Every class has to earn its CSS">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          <code class={ui({ textStyle: "code" })}>p-4</code> spends <code class={ui({ textStyle: "code" })}>spacing.4</code>. <code class={ui({ textStyle: "code" })}>bg-surface-raised</code> spends{" "}
          <code class={ui({ textStyle: "code" })}>color.surface-raised</code>. <code class={ui({ textStyle: "code" })}>rounded-md</code> spends <code class={ui({ textStyle: "code" })}>radius.md</code>.
          The token is the design decision; the class is how markup spends it.
        </p>
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          A typo or an off-theme value does not become dead markup that ships silently. The build
          names the file, the class, and the nearest valid replacement.
        </p>
        <div class={ui({ marginBlock: tokens.spacing[3] })}>
          <Specimen
            title="The build reports classes the active theme cannot produce"
            code={BUILD_SNIPPET}
            lang="bash"
            preview={
              <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[3] })}>
                <div
                  class={ui({
                    borderRadius: tokens.radius.md,
                    borderWidth: tokens.border.width,
                    borderStyle: "solid",
                    borderColor: tokens.color.border,
                    backgroundColor: tokens.color.surface,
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
                    })}
                  >
                    <strong>Resolved against {theme()}</strong>
                    <badge class={badge({ tone: "success" })}>Build green</badge>
                  </div>
                  <div
                    class={ui({
                      marginTop: tokens.spacing[3],
                      display: "flex",
                      flexWrap: "wrap",
                      alignItems: "center",
                      gap: tokens.spacing[2],
                    })}
                  >
                    <code class={ui({ textStyle: "code" })}>p-4</code>
                    <code class={ui({ textStyle: "code" })}>bg-surface-raised</code>
                    <code class={ui({ textStyle: "code" })}>rounded-md</code>
                  </div>
                </div>
                <div
                  class={ui({
                    borderRadius: tokens.radius.md,
                    borderWidth: tokens.border.width,
                    borderStyle: "solid",
                    borderColor: tokens.color.border,
                    backgroundColor: tokens.color.surface,
                    padding: tokens.spacing[3],
                  })}
                >
                  <div
                    class={ui({
                      display: "flex",
                      flexWrap: "wrap",
                      alignItems: "center",
                      justifyContent: "between",
                      gap: tokens.spacing[2],
                    })}
                  >
                    <strong>Undeclared step or palette class</strong>
                    <badge class={badge({ tone: "danger" })}>Build error</badge>
                  </div>
                  <div
                    class={ui({
                      marginTop: tokens.spacing[2],
                      display: "flex",
                      flexWrap: "wrap",
                      alignItems: "center",
                      gap: tokens.spacing[2],
                    })}
                  >
                    <code class={ui({ textStyle: "code" })}>p-13</code>
                    <small class={ui({ textStyle: "caption" })}>→ suggests</small>
                    <code class={ui({ textStyle: "code" })}>p-12</code>
                    <code class={ui({ textStyle: "code" })}>bg-blue-500</code>
                    <small class={ui({ textStyle: "caption" })}>→ use a semantic role</small>
                  </div>
                </div>
              </div>
            }
          />
        </div>
      </Section>

      <Section id="measurements" title="Decisions come from tokens. Measurements can be local.">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Use the scale first: <code class={ui({ textStyle: "code" })}>tokens.spacing[4]</code>,{" "}
          <code class={ui({ textStyle: "code" })}>tokens.radius.lg</code>,{" "}
          <code class={ui({ textStyle: "code" })}>tokens.color.surface</code>, and{" "}
          <code class={ui({ textStyle: "code" })}>textStyle: "body"</code>. Plain numbers and{" "}
          <code class={ui({ textStyle: "code" })}>rem()</code> exist for one-off geometry that the
          theme has no reason to name.
        </p>
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Raw colors and font sizes are different. They make a design decision without telling
          the theme, so they do not resolve. Put the value in the theme and spend it through a role
          or named style.
        </p>
        <div class={ui({ marginBlock: tokens.spacing[3] })}>
          <Specimen
            title="Local geometry is allowed; off-theme color and type are not"
            code={MEASUREMENT_SNIPPET}
            preview={
              <div
                class={ui({
                  position: "relative",
                  width: rem(13),
                  borderRadius: tokens.radius.md,
                  borderWidth: tokens.border.width,
                  borderStyle: "solid",
                  borderColor: tokens.color.border,
                  backgroundColor: mix(tokens.color.surface, "transparent", 80),
                  padding: tokens.spacing[3],
                })}
              >
                <span
                  class={ui({
                    position: "absolute",
                    top: 3,
                    right: tokens.spacing[2],
                    height: tokens.spacing[2],
                    width: tokens.spacing[2],
                    borderRadius: tokens.radius.full,
                    backgroundColor: tokens.color.primary,
                    color: tokens.color.on_primary,
                  })}
                  aria-hidden="true"
                />
                <strong>Pinned rail</strong>
                <small class={ui({ display: "block" })}>
                  Measured with <code class={ui({ textStyle: "code" })}>rem(13)</code> and <code class={ui({ textStyle: "code" })}>top: 3</code>
                </small>
              </div>
            }
          />
        </div>
      </Section>

      <Section id="guides" title="Use the right guide for the job">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          <A href="/docs/utilities/layout">Layout</A> covers spacing, sizing, responsive
          breakpoints, positioning, and anchors. <A href="/docs/utilities/surfaces">Surfaces</A>{" "}
          covers color roles, borders, text tones, opacity, and scoped modes.{" "}
          <A href="/docs/utilities/motion">Motion</A> covers transitions, easing, entrances, and
          reduced motion. <A href="/docs/utilities/patterns">Patterns</A> covers the layouts your
          project repeats.
        </p>
        <p class={ui({ maxWidth: tokens.prose.measure, color: tokens.color.text_muted })}>
          Utilities spend the design system rather than defining a second one. Start with{" "}
          <A href="/docs/getting-started/design-systems">Design systems</A> for the model. The
          generated list of every utility lives in the{" "}
          <A href="/docs/utilities/catalog">Utility Catalog</A>.
        </p>
      </Section>
    </main>
  );
}
