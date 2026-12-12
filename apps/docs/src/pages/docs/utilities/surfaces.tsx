/**
 * Surfaces: semantic color roles, opacity, and scoped modes.
 */
import { A } from "@solidjs/router";
import { createSignal, For } from "solid-js";
import type { JSX } from "solid-js";
import { mode, theme } from "@spinjs/kit";
import { PageHeader, Section } from "@docs/ui/page-header.tsx";
import { Specimen } from "@docs/ui/specimen.tsx";
import { cx, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "spin/tokens";
import { badge, button } from "spin/primitives";

const SURFACE_CARDS: readonly {
  readonly name: string;
  readonly usage: string;
  readonly boxClass: string;
  readonly classes: readonly string[];
}[] = [
  {
    name: "Page canvas",
    usage: "The default ground for the application and its reading ink.",
    boxClass: ui({
      borderWidth: tokens.border.width,
      borderStyle: "solid",
      borderColor: tokens.color.border,
      backgroundColor: tokens.color.surface,
    }),
    classes: ["bg-surface", "border"],
  },
  {
    name: "Raised surface",
    usage: "Cards, headers, menus, and floating panels above the page.",
    boxClass: ui({
      borderWidth: tokens.border.width,
      borderStyle: "solid",
      borderColor: tokens.color.border,
      backgroundColor: tokens.color.surface_raised,
      boxShadow: tokens.shadow.sm,
    }),
    classes: ["bg-surface-raised", "shadow-sm"],
  },
  {
    name: "Sunken well",
    usage: "Segmented tracks, code wells, and recessed toolbars.",
    boxClass: ui({
      borderWidth: tokens.border.width,
      borderStyle: "solid",
      borderColor: tokens.color.border,
      backgroundColor: tokens.color.surface_sunken,
    }),
    classes: ["bg-surface-sunken", "text-muted"],
  },
];

const ALPHA_STEPS: readonly {
  readonly utility: string;
  readonly swatchClass: string;
  readonly pct: string;
}[] = [
  { utility: "bg-primary/10", swatchClass: ui({ backgroundColor: tokens.color.primary, opacity: 0.1 }), pct: "10%" },
  { utility: "bg-primary/20", swatchClass: ui({ backgroundColor: tokens.color.primary, opacity: 0.2 }), pct: "20%" },
  { utility: "bg-primary/40", swatchClass: ui({ backgroundColor: tokens.color.primary, opacity: 0.4 }), pct: "40%" },
  { utility: "bg-primary/60", swatchClass: ui({ backgroundColor: tokens.color.primary, opacity: 0.6 }), pct: "60%" },
  { utility: "bg-primary/80", swatchClass: ui({ backgroundColor: tokens.color.primary, opacity: 0.8 }), pct: "80%" },
  { utility: "bg-primary", swatchClass: ui({ backgroundColor: tokens.color.primary }), pct: "100%" },
];

const SCOPED_MODE_SNIPPET = `<div data-mode="dark" class={ui({ borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface, padding: tokens.spacing[4] })}>
  <div class={ui({ display: "flex", alignItems: "center", justifyContent: "between", gap: tokens.spacing[3], borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[3] })}>
    <div>
      <strong>Scoped dark preview</strong>
      <small class={ui({ display: "block" })}>Same utility classes, inverted subtree</small>
    </div>
    <badge class={badge({ tone: "success" })}>Live</badge>
  </div>
</div>`;

export default function StylingSurfaces(): JSX.Element {
  const [scopedMode, setScopedMode] = createSignal<"light" | "dark" | null>(null);
  const activeScopedMode = (): "light" | "dark" =>
    scopedMode() ?? (mode() === "dark" ? "light" : "dark");

  return (
    <main class={ui({ display: "flex", flexDirection: "column" })}>
      <PageHeader title="Surfaces" lede="Compose color roles without guessing raw values." />

      <Section id="layers" title="Surfaces create hierarchy">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Most interfaces need three grounds: the page canvas, raised surfaces above it, and sunken
          wells inside it. Spin names those roles so markup stays semantic and the theme can change
          the geometry of the hierarchy.
        </p>
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Body text inherits the default foreground. Add <code class={ui({ textStyle: "code" })}>text-muted</code> for secondary
          labels, or pair a colored fill with its declared <code class={ui({ textStyle: "code" })}>text-on-*</code> role.
        </p>
        <div
          class={ui({
            marginBlock: tokens.spacing[3],
            display: "grid",
            gap: tokens.spacing[3],
            gridTemplateColumns: { sm: 3 },
          })}
        >
          <For each={SURFACE_CARDS}>
            {(item) => (
              <div
                class={ui({
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "between",
                  gap: tokens.spacing[2],
                  borderRadius: tokens.radius.lg,
                  borderWidth: tokens.border.width,
                  borderStyle: "solid",
                  borderColor: tokens.color.border,
                  backgroundColor: tokens.color.surface,
                  padding: tokens.spacing[2],
                })}
              >
                <div
                  class={cx(
                    ui({
                      display: "flex",
                      minHeight: tokens.spacing[24],
                      flexDirection: "column",
                      justifyContent: "between",
                      borderRadius: tokens.radius.md,
                      padding: tokens.spacing[3],
                    }),
                    item.boxClass,
                  )}
                >
                  <span class={ui({ textStyle: "body-emphasized" })}>{item.name}</span>
                  <span class={ui({ textStyle: "caption", color: tokens.color.text_muted })}>
                    {item.usage}
                  </span>
                </div>
                <div
                  class={ui({
                    display: "flex",
                    flexWrap: "wrap",
                    gap: tokens.spacing[1],
                    paddingInline: tokens.spacing[1],
                    paddingBottom: tokens.spacing[1],
                  })}
                >
                  <For each={item.classes}>{(className) => <code class={ui({ textStyle: "code" })}>{className}</code>}</For>
                </div>
              </div>
            )}
          </For>
        </div>
      </Section>

      <Section id="alpha" title="Opacity modifies a role; it does not invent one">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Add a percentage from <code class={ui({ textStyle: "code" })}>/0</code> to <code class={ui({ textStyle: "code" })}>/100</code> to a color utility. Use{" "}
          <code class={ui({ textStyle: "code" })}>bg-surface/80</code> for a translucent header or <code class={ui({ textStyle: "code" })}>bg-primary/10</code> for a
          quiet highlight. The underlying role still comes from the theme.
        </p>
        <div
          class={ui({
            marginBlock: tokens.spacing[3],
            display: "grid",
            gridTemplateColumns: { base: 2, sm: 3, lg: 6 },
            gap: tokens.spacing[2],
            borderRadius: tokens.radius.lg,
            borderWidth: tokens.border.width,
            borderStyle: "solid",
            borderColor: tokens.color.border,
            backgroundColor: tokens.color.surface_raised,
            padding: tokens.spacing[4],
          })}
        >
          <For each={ALPHA_STEPS}>
            {(step) => (
              <div
                class={ui({
                  display: "flex",
                  flexDirection: "column",
                  gap: tokens.spacing[2],
                  borderRadius: tokens.radius.md,
                  borderWidth: tokens.border.width,
                  borderStyle: "solid",
                  borderColor: tokens.color.border,
                  backgroundColor: tokens.color.surface,
                  padding: tokens.spacing[2],
                })}
              >
                <div
                  class={cx(
                    ui({
                      height: tokens.spacing[12],
                      width: "full",
                      borderRadius: tokens.radius.sm,
                      borderWidth: tokens.border.width,
                      borderStyle: "solid",
                      borderColor: tokens.color.border,
                    }),
                    step.swatchClass,
                  )}
                />
                <div
                  class={ui({
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "between",
                    gap: tokens.spacing[1],
                  })}
                >
                  <code class={ui({ textStyle: "code" })}>{step.utility}</code>
                  <small class={ui({ textStyle: "caption" })}>{step.pct}</small>
                </div>
              </div>
            )}
          </For>
        </div>
      </Section>

      <Section id="modes" title="Modes change the values, not the markup">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Write each color role once. Light and dark mode resolve it differently through{" "}
          <code class={ui({ textStyle: "code" })}>data-mode</code>, so there is no second set of <code class={ui({ textStyle: "code" })}>dark:</code> classes to
          maintain.
        </p>
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Set <code class={ui({ textStyle: "code" })}>data-mode</code> on a container when one part of the page needs the opposite
          appearance. The same utilities repaint inside that subtree.
        </p>
        <div class={ui({ marginBlock: tokens.spacing[3] })}>
          <Specimen
            title="Scoped subtree mode"
            code={SCOPED_MODE_SNIPPET}
            controls={
              <>
                <button
                  type="button"
                  class={
                    activeScopedMode() === "light"
                      ? button({ tone: "primary", size: "sm" })
                      : button({ tone: "secondary", size: "sm" })
                  }
                  onClick={() => setScopedMode("light")}
                >
                  Light
                </button>
                <button
                  type="button"
                  class={
                    activeScopedMode() === "dark"
                      ? button({ tone: "primary", size: "sm" })
                      : button({ tone: "secondary", size: "sm" })
                  }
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
                class={ui({
                  width: "full",
                  maxWidth: tokens.breakpoint.md,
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
                    alignItems: "center",
                    justifyContent: "between",
                    gap: tokens.spacing[3],
                    borderRadius: tokens.radius.md,
                    borderWidth: tokens.border.width,
                    borderStyle: "solid",
                    borderColor: tokens.color.border,
                    backgroundColor: tokens.color.surface_raised,
                    padding: tokens.spacing[3],
                  })}
                >
                  <div>
                    <strong>Scoped {activeScopedMode()} preview</strong>
                    <small class={ui({ display: "block" })}>
                      Same utilities, different resolution
                    </small>
                  </div>
                  <badge class={badge({ tone: "success" })}>Live</badge>
                </div>
              </div>
            }
          />
        </div>
      </Section>

      <p class={ui({ maxWidth: tokens.prose.measure, color: tokens.color.text_muted })}>
        Change the roles themselves in <A href="/docs/theme/palettes">Colors</A>. Browse every
        surface utility in the <A href="/docs/utilities/catalog">Utility Catalog</A>.
      </p>
    </main>
  );
}
