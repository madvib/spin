/**
 * Surfaces: semantic color roles, opacity, and scoped modes.
 */
import { A } from "@solidjs/router";
import { createSignal, For } from "solid-js";
import type { JSX } from "solid-js";
import { mode, theme } from "@spinjs/kit";
import { PageHeader, Section, Specimen } from "../../../ui/index.ts";

const SURFACE_CARDS: readonly {
  readonly name: string;
  readonly usage: string;
  readonly boxClass: string;
  readonly classes: readonly string[];
}[] = [
  {
    name: "Page canvas",
    usage: "The default ground for the application and its reading ink.",
    boxClass: "border bg-surface",
    classes: ["bg-surface", "border"],
  },
  {
    name: "Raised surface",
    usage: "Cards, headers, menus, and floating panels above the page.",
    boxClass: "border bg-surface-raised shadow-sm",
    classes: ["bg-surface-raised", "shadow-sm"],
  },
  {
    name: "Sunken well",
    usage: "Segmented tracks, code wells, and recessed toolbars.",
    boxClass: "border bg-surface-sunken",
    classes: ["bg-surface-sunken", "text-muted"],
  },
];

const ALPHA_STEPS: readonly {
  readonly utility: string;
  readonly swatchClass: string;
  readonly pct: string;
}[] = [
  { utility: "bg-primary/10", swatchClass: "bg-primary/10", pct: "10%" },
  { utility: "bg-primary/20", swatchClass: "bg-primary/20", pct: "20%" },
  { utility: "bg-primary/40", swatchClass: "bg-primary/40", pct: "40%" },
  { utility: "bg-primary/60", swatchClass: "bg-primary/60", pct: "60%" },
  { utility: "bg-primary/80", swatchClass: "bg-primary/80", pct: "80%" },
  { utility: "bg-primary", swatchClass: "bg-primary", pct: "100%" },
];

const SCOPED_MODE_SNIPPET = `<div data-mode="dark" class="rounded-lg border bg-surface p-4">
  <div class="flex items-center justify-between gap-3 rounded-md border bg-surface-raised p-3">
    <div>
      <strong>Scoped dark preview</strong>
      <small class="block">Same utility classes, inverted subtree</small>
    </div>
    <badge class="badge-success">Live</badge>
  </div>
</div>`;

export default function StylingSurfaces(): JSX.Element {
  const [scopedMode, setScopedMode] = createSignal<"light" | "dark" | null>(null);
  const activeScopedMode = (): "light" | "dark" =>
    scopedMode() ?? (mode() === "dark" ? "light" : "dark");

  return (
    <main class="flex flex-col">
      <PageHeader
        title="Surfaces"
        lede="Compose color roles without guessing raw values."
      />

      <Section id="layers" title="Surfaces create hierarchy">
        <p class="max-w-prose">
          Most interfaces need three grounds: the page canvas, raised surfaces
          above it, and sunken wells inside it. Spin names those roles so markup
          stays semantic and the theme can change the geometry of the hierarchy.
        </p>
        <p class="max-w-prose">
          Body text inherits the default foreground. Add <code>text-muted</code>{" "}
          for secondary labels, or pair a colored fill with its declared{" "}
          <code>text-on-*</code> role.
        </p>
        <div class="my-3 grid gap-3 sm:grid-cols-3">
          <For each={SURFACE_CARDS}>
            {(item) => (
              <div class="flex flex-col justify-between gap-2 rounded-lg border bg-surface p-2">
                <div
                  class={`flex min-h-24 flex-col justify-between rounded-md p-3 ${item.boxClass}`}
                >
                  <span class="type-body-emphasized">{item.name}</span>
                  <span class="type-caption text-muted">{item.usage}</span>
                </div>
                <div class="flex flex-wrap gap-1 px-1 pb-1">
                  <For each={item.classes}>
                    {(className) => <code>{className}</code>}
                  </For>
                </div>
              </div>
            )}
          </For>
        </div>
      </Section>

      <Section id="alpha" title="Opacity modifies a role; it does not invent one">
        <p class="max-w-prose">
          Add a percentage from <code>/0</code> to <code>/100</code> to a color
          utility. Use <code>bg-surface/80</code> for a translucent header or{" "}
          <code>bg-primary/10</code> for a quiet highlight. The underlying role
          still comes from the theme.
        </p>
        <div class="my-3 grid grid-cols-2 gap-2 rounded-lg border bg-surface-raised p-4 sm:grid-cols-3 lg:grid-cols-6">
          <For each={ALPHA_STEPS}>
            {(step) => (
              <div class="flex flex-col gap-2 rounded-md border bg-surface p-2">
                <div class={`h-12 w-full rounded-sm border ${step.swatchClass}`} />
                <div class="flex items-center justify-between gap-1">
                  <code>{step.utility}</code>
                  <small>{step.pct}</small>
                </div>
              </div>
            )}
          </For>
        </div>
      </Section>

      <Section id="modes" title="Modes change the values, not the markup">
        <p class="max-w-prose">
          Write each color role once. Light and dark mode resolve it differently
          through <code>data-mode</code>, so there is no second set of{" "}
          <code>dark:</code> classes to maintain.
        </p>
        <p class="max-w-prose">
          Set <code>data-mode</code> on a container when one part of the page needs
          the opposite appearance. The same utilities repaint inside that subtree.
        </p>
        <div class="my-3">
          <Specimen
            title="Scoped subtree mode"
            code={SCOPED_MODE_SNIPPET}
            controls={
              <>
                <button
                  type="button"
                  class={activeScopedMode() === "light" ? "primary s-sm" : "secondary s-sm"}
                  onClick={() => setScopedMode("light")}
                >
                  Light
                </button>
                <button
                  type="button"
                  class={activeScopedMode() === "dark" ? "primary s-sm" : "secondary s-sm"}
                  onClick={() => setScopedMode("dark")}
                >
                  Dark
                </button>
              </>
            }
            preview={
              <div
                data-theme={theme()}
                data-mode={activeScopedMode()}
                class="w-full max-w-md rounded-lg border bg-surface p-4"
              >
                <div class="flex items-center justify-between gap-3 rounded-md border bg-surface-raised p-3">
                  <div>
                    <strong>Scoped {activeScopedMode()} preview</strong>
                    <small class="block">Same utilities, different resolution</small>
                  </div>
                  <badge class="badge-success">Live</badge>
                </div>
              </div>
            }
          />
        </div>
      </Section>

      <p class="max-w-prose text-muted">
        Change the roles themselves in <A href="/docs/theme/palettes">Colors</A>.
        Browse every surface utility in the{" "}
        <A href="/docs/utilities/catalog">Utility Catalog</A>.
      </p>
    </main>
  );
}
