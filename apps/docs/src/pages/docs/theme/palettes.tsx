/**
 * Colors: semantic roles, paired inks, and contrast-checked palettes.
 */
import { A } from "@solidjs/router";
import { For } from "solid-js";
import type { JSX } from "solid-js";
import { PageHeader, Section } from "@docs/ui/page-header.tsx";
import { PropList, type PropEntry } from "@docs/ui/prop-list.tsx";
import { cx, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "minimal-ui/tokens";

const COLOR_FAMILIES: readonly PropEntry[] = [
  {
    name: "Surfaces",
    badge: "page · raised · sunken · field",
    description:
      "The neutral layers that hold the interface: page canvas, cards and popovers, recessed wells, and form fields.",
  },
  {
    name: "Actions",
    badge: "primary · secondary · accent",
    description:
      "The colors that carry brand emphasis and interaction. Each fill owns a matching foreground ink.",
  },
  {
    name: "Status",
    badge: "success · warning · error · info",
    description: "Meaningful feedback colors that stay distinct from the brand's action colors.",
  },
  {
    name: "Structure",
    badge: "border · focus · link",
    description:
      "Dividers, control edges, keyboard focus, and links: the quieter roles that make the interface readable and navigable.",
  },
];

const LIVE_PAIRS: readonly {
  readonly title: string;
  readonly subtitle: string;
  readonly classes: string;
}[] = [
  {
    title: "Primary action",
    subtitle: "Main calls to action",
    classes: ui({ backgroundColor: tokens.color.primary, color: tokens.color.on_primary }),
  },
  {
    title: "Secondary control",
    subtitle: "Quiet actions and toolbars",
    classes: ui({
      borderWidth: tokens.border.width,
      borderStyle: "solid",
      borderColor: tokens.color.border,
      backgroundColor: tokens.color.secondary,
      color: tokens.color.on_secondary,
    }),
  },
  {
    title: "Accent highlight",
    subtitle: "Badges and callouts",
    classes: ui({ backgroundColor: tokens.color.accent, color: tokens.color.on_accent }),
  },
  {
    title: "Raised surface",
    subtitle: "Cards, dialogs, and popovers",
    classes: ui({
      borderWidth: tokens.border.width,
      borderStyle: "solid",
      borderColor: tokens.color.border,
      backgroundColor: tokens.color.surface_raised,
      color: tokens.color.text_muted,
    }),
  },
  {
    title: "Success",
    subtitle: "Healthy and completed",
    classes: ui({
      backgroundColor: tokens.color.semantic.success,
      color: tokens.color.on_semantic_success,
    }),
  },
  {
    title: "Warning",
    subtitle: "Needs attention",
    classes: ui({
      backgroundColor: tokens.color.semantic.warning,
      color: tokens.color.on_semantic_warning,
    }),
  },
  {
    title: "Error",
    subtitle: "Failed or destructive",
    classes: ui({
      backgroundColor: tokens.color.semantic.error,
      color: tokens.color.on_semantic_error,
    }),
  },
  {
    title: "Info",
    subtitle: "Neutral guidance",
    classes: ui({
      backgroundColor: tokens.color.semantic.info,
      color: tokens.color.on_semantic_info,
    }),
  },
];

export default function ThemesPalettes(): JSX.Element {
  return (
    <main class={ui({ display: "flex", flexDirection: "column" })}>
      <PageHeader title="Colors" lede="A palette of semantic roles, not a bag of hex values." />

      <Section id="roles" title="Color is organized by job">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Raw swatches make every screen a new design decision. Spin organizes color by the job it
          performs, so markup stays readable and the theme can change without finding every
          hardcoded value.
        </p>
        <div class={ui({ marginBlock: tokens.spacing[3] })}>
          <PropList items={COLOR_FAMILIES} />
        </div>
      </Section>

      <Section id="pairs" title="Every fill carries its foreground">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          A button is only readable when its fill and text work together. Spin pairs every colored
          fill with a foreground role and validates the pair in every mode the theme declares.
        </p>
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Markup spends the pair directly: <code class={ui({ textStyle: "code" })}>bg-primary text-on-primary</code>. Change the
          palette or flip to dark mode and both sides resolve from the same contract.
        </p>
        <div
          class={ui({
            marginBlock: tokens.spacing[4],
            display: "grid",
            gap: tokens.spacing[3],
            gridTemplateColumns: { sm: 2, lg: 4 },
          })}
        >
          <For each={LIVE_PAIRS}>
            {(item) => (
              <div
                class={cx(
                  ui({
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "between",
                    gap: tokens.spacing[2],
                    borderRadius: tokens.radius.md,
                    padding: tokens.spacing[4],
                  }),
                  item.classes,
                )}
              >
                <span class={ui({ textStyle: "body-emphasized" })}>{item.title}</span>
                <span class={ui({ textStyle: "caption", opacity: 0.9 })}>{item.subtitle}</span>
              </div>
            )}
          </For>
        </div>
      </Section>

      <Section id="authoring" title="Shape the palette visually or in code">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          In <A href="/studio">Studio</A>, seed a complete light and dark palette from one primary
          color, then tune individual roles against real UI. Every pair shows its contrast ratio
          while you edit, and an unsafe value is refused before it reaches the document.
        </p>
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          In code, change the role in <code class={ui({ textStyle: "code" })}>spin/&lt;brand&gt;/tokens.json</code>. The same
          validation runs in the linter, CLI, and production build path.
        </p>
        <div class={ui({ marginBlock: tokens.spacing[3] })}>
          <PropList
            items={[
              {
                name: "Base palette",
                badge: "tokens.json",
                description:
                  "Define surfaces, action fills, status colors, borders, focus, and their paired inks. Add $modes.dark only where the value changes.",
              },
              {
                name: "Alternate colorway",
                badge: "*.palette.json",
                description:
                  "Override color roles without copying typography, spacing, shape, or motion. Apply it with data-palette.",
              },
            ]}
          />
        </div>
      </Section>

      <p class={ui({ maxWidth: tokens.prose.measure, color: tokens.color.text_muted })}>
        Apply the roles with <A href="/docs/utilities/surfaces">Surfaces &amp; Opacity</A>. For
        exact contrast floors and validation commands, see{" "}
        <A href="/docs/theme/validation">Theme Validation</A> and{" "}
        <A href="/docs/theme/reference">Token Reference</A>.
      </p>
    </main>
  );
}
