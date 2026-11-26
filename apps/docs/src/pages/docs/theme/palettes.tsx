/**
 * Colors: semantic roles, paired inks, and contrast-checked palettes.
 */
import { A } from "@solidjs/router";
import { For } from "solid-js";
import type { JSX } from "solid-js";
import {
  PageHeader,
  PropList,
  Section,
  type PropEntry,
} from "../../../ui/index.ts";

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
    description:
      "Meaningful feedback colors that stay distinct from the brand's action colors.",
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
    classes: "bg-primary text-on-primary",
  },
  {
    title: "Secondary control",
    subtitle: "Quiet actions and toolbars",
    classes: "border bg-secondary text-on-secondary",
  },
  {
    title: "Accent highlight",
    subtitle: "Badges and callouts",
    classes: "bg-accent text-on-accent",
  },
  {
    title: "Raised surface",
    subtitle: "Cards, dialogs, and popovers",
    classes: "border bg-surface-raised text-muted",
  },
  {
    title: "Success",
    subtitle: "Healthy and completed",
    classes: "bg-semantic-success text-on-semantic-success",
  },
  {
    title: "Warning",
    subtitle: "Needs attention",
    classes: "bg-semantic-warning text-on-semantic-warning",
  },
  {
    title: "Error",
    subtitle: "Failed or destructive",
    classes: "bg-semantic-error text-on-semantic-error",
  },
  {
    title: "Info",
    subtitle: "Neutral guidance",
    classes: "bg-semantic-info text-on-semantic-info",
  },
];

export default function ThemesPalettes(): JSX.Element {
  return (
    <main class="flex flex-col">
      <PageHeader
        title="Colors"
        lede="A palette of semantic roles, not a bag of hex values."
      />

      <Section id="roles" title="Color is organized by job">
        <p class="max-w-prose">
          Raw swatches make every screen a new design decision. Spin organizes
          color by the job it performs, so markup stays readable and the theme
          can change without finding every hardcoded value.
        </p>
        <div class="my-3">
          <PropList items={COLOR_FAMILIES} />
        </div>
      </Section>

      <Section id="pairs" title="Every fill carries its foreground">
        <p class="max-w-prose">
          A button is only readable when its fill and text work together. Spin
          pairs every colored fill with a foreground role and validates the pair
          in every mode the theme declares.
        </p>
        <p class="max-w-prose">
          Markup spends the pair directly: <code>bg-primary text-on-primary</code>.
          Change the palette or flip to dark mode and both sides resolve from the
          same contract.
        </p>
        <div class="my-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <For each={LIVE_PAIRS}>
            {(item) => (
              <div
                class={`flex flex-col justify-between gap-2 rounded-md p-4 ${item.classes}`}
              >
                <span class="type-body-emphasized">{item.title}</span>
                <span class="type-caption opacity-90">{item.subtitle}</span>
              </div>
            )}
          </For>
        </div>
      </Section>

      <Section id="authoring" title="Shape the palette visually or in code">
        <p class="max-w-prose">
          In <A href="/studio">Studio</A>, seed a complete light and dark palette
          from one primary color, then tune individual roles against real UI. Every
          pair shows its contrast ratio while you edit, and an unsafe value is
          refused before it reaches the document.
        </p>
        <p class="max-w-prose">
          In code, change the role in <code>spin/&lt;brand&gt;/tokens.json</code>.
          The same validation runs in the linter, CLI, and production build path.
        </p>
        <div class="my-3">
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

      <p class="max-w-prose text-muted">
        Apply the roles with <A href="/docs/utilities/surfaces">Surfaces &amp; Opacity</A>.
        For exact contrast floors and validation commands, see{" "}
        <A href="/docs/theme/validation">Theme Validation</A> and{" "}
        <A href="/docs/theme/reference">Token Reference</A>.
      </p>
    </main>
  );
}
