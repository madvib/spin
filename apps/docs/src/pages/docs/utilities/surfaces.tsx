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
import { tokens } from "minimal-ui/tokens";
import { badge, button } from "minimal-ui/primitives";

const SURFACE_CARDS: readonly {
  readonly name: string;
  readonly usage: string;
  readonly boxClass: string;
  readonly roles: readonly string[];
}[] = [
  {
    name: "Page canvas",
    usage: "The background behind the main content of the page.",
    boxClass: ui({
      borderWidth: tokens.border.width,
      borderStyle: "solid",
      borderColor: tokens.color.border,
      backgroundColor: tokens.color.surface,
    }),
    roles: ["tokens.color.surface", "tokens.color.border"],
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
    roles: ["tokens.color.surface_raised", "tokens.shadow.sm"],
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
    roles: ["tokens.color.surface_sunken"],
  },
];

const ALPHA_STEPS: readonly {
  readonly utility: string;
  readonly swatchClass: string;
  readonly pct: string;
}[] = [
  { pct: 10, swatchClass: ui({ backgroundColor: tokens.color.primary, opacity: 0.1 }) },
  { pct: 20, swatchClass: ui({ backgroundColor: tokens.color.primary, opacity: 0.2 }) },
  { pct: 40, swatchClass: ui({ backgroundColor: tokens.color.primary, opacity: 0.4 }) },
  { pct: 60, swatchClass: ui({ backgroundColor: tokens.color.primary, opacity: 0.6 }) },
  { pct: 80, swatchClass: ui({ backgroundColor: tokens.color.primary, opacity: 0.8 }) },
  { pct: 100, swatchClass: ui({ backgroundColor: tokens.color.primary }) },
].map((step) => ({
  utility: `opacity: ${step.pct / 100}`,
  swatchClass: step.swatchClass,
  pct: `${step.pct}%`,
}));

const SCOPED_MODE_SNIPPET = `<div data-mode="dark" class={ui({
  borderRadius: tokens.radius.lg,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
  backgroundColor: tokens.color.surface,
  padding: tokens.spacing[4],
})}>
  <div class={ui({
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
  })}>
    <div>
      <strong>Scoped dark preview</strong>
      <small class={ui({ display: "block" })}>Same styles, different mode</small>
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
          Use <code>tokens.color.surface</code> for a page. Choose a raised surface for a menu
          that sits above the page or a sunken surface for a recessed panel.
        </p>
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Use <code>tokens.color.text_muted</code> for secondary labels. Pair a primary background
          with <code>tokens.color.on_primary</code> so the text remains readable when the palette changes.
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
                  <For each={item.roles}>{(role) => <code class={ui({ textStyle: "code", overflowWrap: "anywhere" })}>{role}</code>}</For>
                </div>
              </div>
            )}
          </For>
        </div>
      </Section>

      <Section id="alpha" title="Choose what becomes transparent">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          These swatches all use the primary color. The <code>opacity</code> property fades the
          entire element, including any text inside. To fade just the background, import
          <code> mix</code> from <code>@spinjs/runtime</code> and set <code>backgroundColor</code>
          to <code>{'mix(tokens.color.primary, "transparent", 20)'}</code>.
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
          <code>data-mode</code>, so the same calls work in both modes.
        </p>
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Set <code class={ui({ textStyle: "code" })}>data-mode</code> on a container when one part of the page needs the opposite
          appearance. Elements inside it use the mode you chose.
        </p>
        <div class={ui({ marginBlock: tokens.spacing[3] })}>
          <Specimen
            title="Dark mode on one panel"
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
                      Same styles, different mode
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
