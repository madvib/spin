/**
 * Layout: spacing, responsive behavior, positioning, anchors, and control escape.
 */
import { icon } from "minimal-ui/icons";
import { A } from "@solidjs/router";
import { createSignal, For, Show } from "solid-js";
import type { JSX } from "solid-js";
import { PageHeader, Section, languageDoc } from "@docs/ui/page-header.tsx";
import { Specimen } from "@docs/ui/specimen.tsx";
import { cx, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "minimal-ui/tokens";
import { badge, button, card } from "minimal-ui/primitives";

interface IconStep {
  readonly sizeLabel: string;
  readonly glyphClass: string;
  readonly label: string;
}

const ICON_STEPS: readonly IconStep[] = [
  { sizeLabel: "sm", glyphClass: icon("calendar", { size: "sm" }), label: "Compact inline glyph" },
  { sizeLabel: "md", glyphClass: icon("layers", { size: "md" }), label: "Default control glyph" },
  { sizeLabel: "lg", glyphClass: icon("sparkles", { size: "lg" }), label: "Section header glyph" },
];

const SWATCH_STEPS: readonly { readonly label: string; readonly swatchClass: string }[] = [
  {
    label: "width: tokens.spacing[4]",
    swatchClass: ui({ height: tokens.spacing[3], width: tokens.spacing[4], borderRadius: tokens.radius.sm, backgroundColor: tokens.color.primary }),
  },
  {
    label: "height: tokens.spacing[4]",
    swatchClass: ui({ height: tokens.spacing[4], width: tokens.spacing[4], borderRadius: tokens.radius.sm, backgroundColor: tokens.color.primary }),
  },
  {
    label: "width: tokens.spacing[8]",
    swatchClass: ui({ height: tokens.spacing[4], width: tokens.spacing[8], borderRadius: tokens.radius.sm, backgroundColor: tokens.color.primary }),
  },
];

function PipelinePanel(props: { readonly compact?: boolean }): JSX.Element {
  return (
    <div
      data-spacing={props.compact ? "compact" : undefined}
      class={ui({
        display: "flex",
        flexDirection: "column",
        gap: tokens.spacing[4],
        borderRadius: tokens.radius.lg,
        borderWidth: tokens.border.width,
        borderStyle: "solid",
        borderColor: tokens.color.border,
        backgroundColor: tokens.color.surface,
        padding: tokens.spacing[4],
      })}
    >
      <strong>Release pipeline</strong>
      <div
        class={ui({
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          gap: tokens.spacing[4],
        })}
      >
        <button type="button" class={button({ tone: "primary" })}>
          Promote build
        </button>
        <button type="button" class={button({})}>Compare diff</button>
      </div>
    </div>
  );
}

type PreviewWidth = "compact" | "sm" | "md" | "lg";

const DENSITY_SNIPPET = `<div data-spacing="compact" class={ui({
  display: "flex",
  flexDirection: "column",
  gap: tokens.spacing[4],
  borderRadius: tokens.radius.lg,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
  backgroundColor: tokens.color.surface,
  padding: tokens.spacing[4],
})}>
  <strong>Release pipeline</strong>
  <div class={ui({
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    gap: tokens.spacing[4],
  })}>
    <button type="button" class={button({ tone: "primary" })}>Promote build</button>
    <button type="button" class={button({})}>Compare diff</button>
  </div>
</div>`;

const RESPONSIVE_SNIPPET = `<div class={ui({
  marginInline: "auto",
  width: "full",
  maxWidth: tokens.breakpoint.lg,
  borderRadius: tokens.radius.lg,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
  backgroundColor: tokens.color.surface,
  padding: tokens.spacing[4],
})}>
  <div class={ui({
    display: "flex",
    flexDirection: { base: "column", md: "row" },
    gap: tokens.spacing[2],
    alignItems: { md: "center" },
    justifyContent: { md: "between" },
  })}>
    <strong>Edge regions</strong>
    <badge class={cx(badge({ tone: "info" }), ui({ display: { base: "inline-flex", md: "none" } }))}>Compact view</badge>
  </div>
  <div class={ui({
    marginTop: tokens.spacing[3],
    display: "grid",
    gridTemplateColumns: { base: 1, sm: 2, lg: 3 },
    gap: tokens.spacing[3],
  })}>
    <article class={card().root}><div><h3>us-east</h3></div></article>
    <article class={card().root}><div><h3>eu-central</h3></div></article>
    <article class={card().root}><div><h3>ap-northeast</h3></div></article>
  </div>
</div>`;

const ANCHORED_PANEL_SNIPPET = `<div class={ui({
  isolation: "isolate",
  position: "relative",
})}>
  <button type="button" class={ui({
    position: "relative",
    anchorName: "--release-menu",
  })}>
    <span>Release targets</span>
    <span class={ui({
      position: "absolute",
      top: tokens.spacing[1],
      right: tokens.spacing[1],
      height: tokens.spacing[2],
      width: tokens.spacing[2],
      borderRadius: tokens.radius.full,
      backgroundColor: tokens.color.primary,
      color: tokens.color.on_primary,
    })}></span>
  </button>
  <div class={ui({
    zIndex: tokens.z_index.dropdown,
    positionAnchor: "--release-menu",
    positionArea: "bottom span-right",
    borderRadius: tokens.radius.md,
    borderWidth: tokens.border.width,
    borderStyle: "solid",
    borderColor: tokens.color.border,
    backgroundColor: tokens.color.surface_raised,
    padding: tokens.spacing[3],
    boxShadow: tokens.shadow.lg,
  })}>
    <strong>Pinned to trigger</strong>
    <small class={ui({ textStyle: "caption" })}>Opens in the top layer under --release-menu</small>
  </div>
</div>`;

const BARE_SNIPPET = `<button type="button" class={button({ tone: "ghost" })}>Ghost action</button>

<button
  type="button"
  class={cx(button({ tone: "bare" }), ui({ display: "inline-flex", alignItems: "center", gap: tokens.spacing[2], borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface, paddingInline: tokens.spacing[3], paddingBlock: tokens.spacing[1], textStyle: "code", color: tokens.color.text_muted }))}
>
  <span>Command palette</span>
  <kbd>⌘K</kbd>
</button>

<button
  type="button"
  class={cx(button({ tone: "bare" }), ui({ display: "inline-flex", alignItems: "center", gap: tokens.spacing[1], borderRadius: tokens.radius.full, backgroundColor: tokens.color.primary, paddingInline: tokens.spacing[3], paddingBlock: tokens.spacing[1], textStyle: "caption-emphasized", color: tokens.color.on_primary }))}
>
  <span>Live filter</span>
</button>`;

function readGroupStep(group: string, step: string, fallback: string): string {
  const doc = languageDoc() as Record<string, unknown>;
  const table = doc[group] as Record<string, { $value?: unknown }> | undefined;
  const raw = table?.[step]?.$value;
  return typeof raw === "string" || typeof raw === "number" ? String(raw) : fallback;
}

export default function StylingLayout(): JSX.Element {
  const [previewWidth, setPreviewWidth] = createSignal<PreviewWidth>("lg");
  const [anchorArea, setAnchorArea] = createSignal<"bottom" | "top">("bottom");
  const [panelOpen, setPanelOpen] = createSignal(true);

  const stageWidth = (): string => {
    const width = previewWidth();
    if (width === "compact") return ui({ maxWidth: tokens.breakpoint.sm });
    if (width === "sm") return ui({ maxWidth: tokens.breakpoint.md });
    if (width === "md") return ui({ maxWidth: tokens.breakpoint.lg });
    return ui({ width: "full" });
  };

  const gridClass = (): string => {
    const width = previewWidth();
    if (width === "compact") {
      return ui({
        marginTop: tokens.spacing[3],
        display: "grid",
        gridTemplateColumns: { base: 1 },
        gap: tokens.spacing[3],
      });
    }
    if (width === "sm" || width === "md") {
      return ui({
        marginTop: tokens.spacing[3],
        display: "grid",
        gridTemplateColumns: { base: 1, sm: 2 },
        gap: tokens.spacing[3],
      });
    }
    return ui({
      marginTop: tokens.spacing[3],
      display: "grid",
      gridTemplateColumns: { base: 1, sm: 2, lg: 3 },
      gap: tokens.spacing[3],
    });
  };

  return (
    <main class={ui({ display: "flex", flexDirection: "column" })}>
      <PageHeader title="Layout" lede="Compose space, structure, and position from one scale." />

      <Section id="scale" title="Space comes from the scale">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Use the same scale for padding inside a card, gaps between controls and margins around
          a section. For example, <code>{"ui({ padding: tokens.spacing[4], gap: tokens.spacing[2] })"}</code>
          uses two steps from your theme. Below are their values in the current theme.
        </p>
        <div
          class={ui({
            marginBlock: tokens.spacing[3],
            display: "flex",
            flexDirection: "column",
            gap: tokens.spacing[3],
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
              margin: 0,
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "between",
              gap: tokens.spacing[2],
              borderRadius: tokens.radius.md,
              borderWidth: tokens.border.width,
              borderStyle: "solid",
              borderColor: tokens.color.border,
              backgroundColor: tokens.color.surface,
              padding: tokens.spacing[4],
            })}
          >
            <div>
              <strong>One scale, three jobs</strong>
              <small class={ui({ display: "block" })}>
                Padding, gap, and margin resolve together.
              </small>
            </div>
            <div class={ui({ display: "flex", flexWrap: "wrap", gap: tokens.spacing[2] })}>
              <code class={ui({ textStyle: "code" })}>tokens.spacing[4] → {readGroupStep("spacing", "4", "1rem")}</code>
              <code class={ui({ textStyle: "code" })}>tokens.spacing[2] → {readGroupStep("spacing", "2", "0.5rem")}</code>
              <code class={ui({ textStyle: "code" })}>tokens.spacing[0] → {readGroupStep("spacing", "0", "0")}</code>
            </div>
          </div>
          <div
            class={ui({
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              gap: tokens.spacing[3],
              borderRadius: tokens.radius.md,
              borderWidth: tokens.border.width,
              borderStyle: "solid",
              borderColor: tokens.color.border,
              backgroundColor: tokens.color.surface,
              padding: tokens.spacing[4],
            })}
          >
            <For each={SWATCH_STEPS}>
              {(step) => (
                <div class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2] })}>
                  <span class={step.swatchClass} />
                  <code class={ui({ textStyle: "code" })}>{step.label}</code>
                </div>
              )}
            </For>
          </div>
        </div>
        <p class={ui({ maxWidth: tokens.prose.measure, color: tokens.color.text_muted })}>
          Browse directional spacing, sizing, and inset utilities in the{" "}
          <A href="/docs/utilities/catalog">Utility Catalog</A>.
        </p>
      </Section>

      <Section id="density" title="Make one part of a page more compact">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          A compact spacing facet changes rhythm without changing color, type, or shape. Put{" "}
          <code class={ui({ textStyle: "code" })}>data-spacing="compact"</code> on a dense tool, table, or sidebar while the rest of
          the page keeps the base scale.
        </p>
        <div class={ui({ marginBlock: tokens.spacing[3] })}>
          <Specimen
            title="Default spacing beside compact spacing"
            code={DENSITY_SNIPPET}
            preview={
              <div
                class={ui({
                  display: "grid",
                  minWidth: 0,
                  gap: tokens.spacing[3],
                  gridTemplateColumns: { sm: 2 },
                })}
              >
                <PipelinePanel />
                <PipelinePanel compact />
              </div>
            }
          />
        </div>
        <p class={ui({ maxWidth: tokens.prose.measure, color: tokens.color.text_muted })}>
          Author the scale in <A href="/docs/theme/density">Density</A>.
        </p>
      </Section>

      <Section id="responsive" title="Responsive behavior reads the theme's breakpoints">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Start with one column, then add more at wider breakpoints. For example,
          <code>{" gridTemplateColumns: { base: 1, sm: 2, lg: 3 }"}</code> uses two columns from
          the small breakpoint and three from the large one.
        </p>
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          To keep the content readable on very wide screens, set <code>maxWidth</code> to
          <code> tokens.breakpoint.lg</code> and <code>marginInline</code> to <code>auto</code>.
        </p>
        <div class={ui({ marginBlock: tokens.spacing[3] })}>
          <Specimen
            title="The same layout across compact, sm, md, and lg"
            code={RESPONSIVE_SNIPPET}
            controls={
              <>
                {(
                  [
                    ["compact", "max-md"],
                    ["sm", "sm"],
                    ["md", "md"],
                    ["lg", "lg"],
                  ] as const
                ).map(([width, label]) => (
                  <button
                    type="button"
                    class={cx(
                      previewWidth() === width
                        ? button({ tone: "primary", size: "sm" })
                        : button({ size: "sm" }),
                      ui({ textStyle: "code" }),
                    )}
                    onClick={() => setPreviewWidth(width)}
                  >
                    {label}
                  </button>
                ))}
              </>
            }
            preview={
              <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[3] })}>
                <div
                  class={cx(
                    ui({
                      marginInline: "auto",
                      width: "full",
                      borderRadius: tokens.radius.lg,
                      borderWidth: tokens.border.width,
                      borderStyle: "solid",
                      borderColor: tokens.color.border,
                      backgroundColor: tokens.color.surface,
                      padding: tokens.spacing[4],
                    }),
                    stageWidth(),
                  )}
                >
                  <div
                    class={
                      previewWidth() === "compact" || previewWidth() === "sm"
                        ? ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[2] })
                        : ui({
                            display: "flex",
                            flexDirection: { base: "column", md: "row" },
                            gap: tokens.spacing[2],
                            alignItems: { md: "center" },
                            justifyContent: { md: "between" },
                          })
                    }
                  >
                    <strong>Edge regions</strong>
                    <Show when={previewWidth() === "compact" || previewWidth() === "sm"}>
                      <badge class={badge({ tone: "info" })}>Compact view</badge>
                    </Show>
                    <Show when={previewWidth() === "md" || previewWidth() === "lg"}>
                      <badge class={badge({ tone: "success" })}>Multi-column row</badge>
                    </Show>
                  </div>
                  <div class={gridClass()}>
                    {["us-east", "eu-central", "ap-northeast"].map((region) => (
                      <article class={card().root}>
                        <div>
                          <h3>{region}</h3>
                          <p>Active edge region</p>
                        </div>
                      </article>
                    ))}
                  </div>
                </div>
              </div>
            }
          />
        </div>
      </Section>

      <Section id="positioning" title="Positioning and anchors">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          For a menu that follows its button, give the button an <code>anchorName</code> and
          use the same name for <code>positionAnchor</code> on the menu. Choose which side of the
          button it appears on with <code>positionArea</code>.
        </p>
        <div class={ui({ marginBlock: tokens.spacing[3] })}>
          <Specimen
            title="A panel pinned to its trigger"
            code={ANCHORED_PANEL_SNIPPET}
            controls={
              <>
                <button
                  type="button"
                  class={cx(
                    anchorArea() === "bottom"
                      ? button({ tone: "primary", size: "sm" })
                      : button({ size: "sm" }),
                    ui({ textStyle: "code" }),
                  )}
                  onClick={() => {
                    setAnchorArea("bottom");
                    setPanelOpen(true);
                  }}
                >
                  Below
                </button>
                <button
                  type="button"
                  class={cx(
                    anchorArea() === "top"
                      ? button({ tone: "primary", size: "sm" })
                      : button({ size: "sm" }),
                    ui({ textStyle: "code" }),
                  )}
                  onClick={() => {
                    setAnchorArea("top");
                    setPanelOpen(true);
                  }}
                >
                  Above
                </button>
              </>
            }
            preview={
              <div
                class={ui({
                  isolation: "isolate",
                  position: "relative",
                  display: "flex",
                  minHeight: tokens.spacing[36],
                  flexDirection: "column",
                  alignItems: "start",
                  justifyContent: "center",
                  gap: tokens.spacing[2],
                  borderRadius: tokens.radius.lg,
                  borderWidth: tokens.border.width,
                  borderStyle: "solid",
                  borderColor: tokens.color.border,
                  backgroundColor: tokens.color.surface,
                  padding: tokens.spacing[4],
                })}
              >
                <Show when={panelOpen() && anchorArea() === "top"}>
                  <div
                    class={ui({
                      zIndex: tokens.z_index.dropdown,
                      positionAnchor: "--release-menu",
                      positionArea: "top",
                      display: "flex",
                      flexDirection: "column",
                      gap: tokens.spacing[1],
                      borderRadius: tokens.radius.md,
                      borderWidth: tokens.border.width,
                      borderStyle: "solid",
                      borderColor: tokens.color.border,
                      backgroundColor: tokens.color.surface_raised,
                      padding: tokens.spacing[3],
                      boxShadow: tokens.shadow.lg,
                    })}
                  >
                    <strong>Pinned above trigger</strong>
                    <code class={ui({ textStyle: "code" })}>positionArea: "top"</code>
                  </div>
                </Show>
                <div
                  class={ui({
                    display: "flex",
                    flexWrap: "wrap",
                    alignItems: "center",
                    gap: tokens.spacing[3],
                  })}
                >
                  <button
                    type="button"
                    class={ui({ position: "relative", anchorName: "--release-menu" })}
                    onClick={() => setPanelOpen((open) => !open)}
                  >
                    <span>Release targets</span>
                    <span
                      class={ui({
                        position: "absolute",
                        top: tokens.spacing[1],
                        right: tokens.spacing[1],
                        height: tokens.spacing[2],
                        width: tokens.spacing[2],
                        borderRadius: tokens.radius.full,
                        backgroundColor: tokens.color.primary,
                        color: tokens.color.on_primary,
                      })}
                      aria-hidden="true"
                    />
                  </button>
                  <small class={ui({ textStyle: "caption" })}>The trigger owns the anchor name.</small>
                </div>
                <Show when={panelOpen() && anchorArea() === "bottom"}>
                  <div
                    class={ui({
                      zIndex: tokens.z_index.dropdown,
                      positionAnchor: "--release-menu",
                      positionArea: "bottom span-right",
                      display: "flex",
                      flexDirection: "column",
                      gap: tokens.spacing[1],
                      borderRadius: tokens.radius.md,
                      borderWidth: tokens.border.width,
                      borderStyle: "solid",
                      borderColor: tokens.color.border,
                      backgroundColor: tokens.color.surface_raised,
                      padding: tokens.spacing[3],
                      boxShadow: tokens.shadow.lg,
                    })}
                  >
                    <strong>Pinned below trigger</strong>
                    <code class={ui({ textStyle: "code" })}>positionArea: "bottom span-right"</code>
                  </div>
                </Show>
              </div>
            }
          />
        </div>
      </Section>

      <Section id="icons" title="Icons share the type scale">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Import <code>icon</code> from <code>acme-ui/icons</code> for the quickstart brand.
          Choose the size to match nearby text, for example <code>{'icon("calendar", { size: "sm" })'}</code>.
        </p>
        <div
          class={ui({
            marginBlock: tokens.spacing[3],
            display: "grid",
            minWidth: 0,
            gap: tokens.spacing[3],
            gridTemplateColumns: { sm: 3 },
          })}
        >
          <For each={ICON_STEPS}>
            {(item) => (
              <div
                class={ui({
                  display: "flex",
                  minWidth: 0,
                  flexWrap: "wrap",
                  alignItems: "center",
                  justifyContent: "between",
                  gap: tokens.spacing[3],
                  borderRadius: tokens.radius.lg,
                  borderWidth: tokens.border.width,
                  borderStyle: "solid",
                  borderColor: tokens.color.border,
                  backgroundColor: tokens.color.surface_raised,
                  paddingInline: tokens.spacing[3],
                  paddingBlock: tokens.spacing[3],
                })}
              >
                <div
                  class={ui({
                    display: "flex",
                    minWidth: 0,
                    alignItems: "center",
                    gap: tokens.spacing[2],
                  })}
                >
                  <span
                    class={cx(
                      item.glyphClass,
                      ui({ flexShrink: 0, color: tokens.color.primary }),
                    )}
                    aria-hidden="true"
                  />
                  <strong>{item.label}</strong>
                </div>
                <code class={ui({ textStyle: "code" })}>{item.sizeLabel}</code>
              </div>
            )}
          </For>
        </div>
      </Section>

      <Section id="bare" title="Choose between a quiet button and a custom trigger">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          The <code>ghost</code> tone keeps the button’s shape with a quieter background. Use
          <code> bare</code> if you’re supplying the appearance yourself. Pair any new background
          with its matching text color, and check that keyboard focus is easy to see.
        </p>
        <div class={ui({ marginBlock: tokens.spacing[3] })}>
          <Specimen
            title="Ghost and bare controls"
            code={BARE_SNIPPET}
            preview={
              <div
                class={ui({
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  gap: tokens.spacing[3],
                  borderRadius: tokens.radius.md,
                  borderWidth: tokens.border.width,
                  borderStyle: "solid",
                  borderColor: tokens.color.border,
                  backgroundColor: tokens.color.surface,
                  padding: tokens.spacing[4],
                })}
              >
                <button type="button" class={button({ tone: "ghost" })}>
                  Ghost action
                </button>
                <button
                  type="button"
                  class={cx(
                    button({ tone: "bare" }),
                    ui({
                      display: "inline-flex",
                      alignItems: "center",
                      gap: tokens.spacing[2],
                      borderRadius: tokens.radius.md,
                      borderWidth: tokens.border.width,
                      borderStyle: "solid",
                      borderColor: tokens.color.border,
                      backgroundColor: tokens.color.surface,
                      paddingInline: tokens.spacing[3],
                      paddingBlock: tokens.spacing[1],
                      textStyle: "code",
                      color: tokens.color.text_muted,
                    }),
                  )}
                >
                  <span>Command palette</span>
                  <kbd>⌘K</kbd>
                </button>
                <button
                  type="button"
                  class={cx(
                    button({ tone: "bare" }),
                    ui({
                      display: "inline-flex",
                      alignItems: "center",
                      gap: tokens.spacing[1],
                      borderRadius: tokens.radius.full,
                      backgroundColor: tokens.color.primary,
                      paddingInline: tokens.spacing[3],
                      paddingBlock: tokens.spacing[1],
                      textStyle: "caption-emphasized",
                      color: tokens.color.on_primary,
                    }),
                  )}
                >
                  <span>Live filter</span>
                </button>
              </div>
            }
          />
        </div>
      </Section>

      <p class={ui({ maxWidth: tokens.prose.measure, color: tokens.color.text_muted })}>
        Name repeated layouts in <A href="/docs/utilities/patterns">Patterns</A>. Browse the full
        vocabulary in the <A href="/docs/utilities/catalog">Utility Catalog</A>.
      </p>
    </main>
  );
}
