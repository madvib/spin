/**
 * Layout: spacing, responsive behavior, positioning, anchors, and control escape.
 */
import { icon } from "spin/icons";
import { A } from "@solidjs/router";
import { createSignal, For, Show } from "solid-js";
import type { JSX } from "solid-js";
import { PageHeader, Section, languageDoc } from "@docs/ui/page-header.tsx";
import { Specimen } from "@docs/ui/specimen.tsx";
import { cx, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "spin/tokens";
import { badge, button, card } from "spin/primitives";

interface IconStep {
  readonly sizeLabel: string;
  readonly glyphClass: string;
  readonly label: string;
}

const ICON_STEPS: readonly IconStep[] = [
  { sizeLabel: "icon-sm", glyphClass: icon("compass", { size: "sm" }), label: "Compact inline glyph" },
  { sizeLabel: "icon-md", glyphClass: icon("layers", { size: "md" }), label: "Default control glyph" },
  { sizeLabel: "icon-lg", glyphClass: icon("sparkles", { size: "lg" }), label: "Section header glyph" },
];

type PreviewWidth = "compact" | "sm" | "md" | "lg";

const DENSITY_SNIPPET = `<div data-spacing="compact" class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[4], borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface, padding: tokens.spacing[4] })}>
  <strong>Release pipeline</strong>
  <div class={ui({ display: "flex", flexWrap: "wrap", alignItems: "center", gap: tokens.spacing[4] })}>
    <button type="button" class={button({ tone: "primary" })}>Promote build</button>
    <button type="button" class={button({})}>Compare diff</button>
  </div>
</div>`;

const RESPONSIVE_SNIPPET = `<div class={ui({ marginInline: "auto", width: "full", maxWidth: tokens.breakpoint.lg, borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface, padding: tokens.spacing[4] })}>
  <div class={ui({ display: "flex", flexDirection: { base: "column", md: "row" }, gap: tokens.spacing[2], alignItems: { md: "center" }, justifyContent: { md: "between" } })}>
    <strong>Edge regions</strong>
    <badge class={cx(badge({ tone: "info" }), ui({ display: { base: "inline-flex", md: "none" } }))}>Compact view</badge>
  </div>
  <div class={ui({ marginTop: tokens.spacing[3], display: "grid", gridTemplateColumns: { base: 1, sm: 2, lg: 3 }, gap: tokens.spacing[3] })}>
    <article class={card().root}><div><h3>us-east</h3></div></article>
    <article class={card().root}><div><h3>eu-central</h3></div></article>
    <article class={card().root}><div><h3>ap-northeast</h3></div></article>
  </div>
</div>`;

const ANCHORED_PANEL_SNIPPET = `<div class={ui({ isolation: "isolate", position: "relative" })}>
  <button type="button" class={ui({ position: "relative", anchorName: "--release-menu" })}>
    <span>Release targets</span>
    <span class={ui({ position: "absolute", top: tokens.spacing[1], right: tokens.spacing[1], height: tokens.spacing[2], width: tokens.spacing[2], borderRadius: tokens.radius.full, backgroundColor: tokens.color.primary, color: tokens.color.on_primary })}></span>
  </button>
  <div class={ui({ zIndex: tokens.z_index.dropdown, positionAnchor: "--release-menu", positionArea: "bottom span-right", borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[3], boxShadow: tokens.shadow.lg })}>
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
          <code class={ui({ textStyle: "code" })}>p-4</code>, <code class={ui({ textStyle: "code" })}>gap-2</code>, <code class={ui({ textStyle: "code" })}>m-0</code>, and step-sized widths and heights
          all read the same <code class={ui({ textStyle: "code" })}>spacing.*</code> tokens. Change the scale in the theme and the
          whole layout follows.
        </p>
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Use a declared step whenever the scale has a name. A missing step is an unknown class, not
          an invitation to invent a one-off value.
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
              <code class={ui({ textStyle: "code" })}>p-4 → {readGroupStep("spacing", "4", "1rem")}</code>
              <code class={ui({ textStyle: "code" })}>gap-2 → {readGroupStep("spacing", "2", "0.5rem")}</code>
              <code class={ui({ textStyle: "code" })}>m-0 → {readGroupStep("spacing", "0", "0")}</code>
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
            <div class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2] })}>
              <span
                class={ui({
                  height: tokens.spacing[3],
                  width: tokens.spacing[4],
                  borderRadius: tokens.radius.sm,
                  backgroundColor: tokens.color.primary,
                })}
              />
              <code class={ui({ textStyle: "code" })}>w-4</code>
            </div>
            <div class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2] })}>
              <span
                class={ui({
                  height: tokens.spacing[4],
                  width: tokens.spacing[4],
                  borderRadius: tokens.radius.sm,
                  backgroundColor: tokens.color.primary,
                })}
              />
              <code class={ui({ textStyle: "code" })}>h-4</code>
            </div>
            <div class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2] })}>
              <span
                class={ui({
                  height: tokens.spacing[4],
                  width: tokens.spacing[8],
                  borderRadius: tokens.radius.sm,
                  backgroundColor: tokens.color.primary,
                })}
              />
              <code class={ui({ textStyle: "code" })}>w-8</code>
            </div>
          </div>
        </div>
        <p class={ui({ maxWidth: tokens.prose.measure, color: tokens.color.text_muted })}>
          Browse directional spacing, sizing, and inset utilities in the{" "}
          <A href="/docs/utilities/catalog">Utility Catalog</A>.
        </p>
      </Section>

      <Section id="density" title="Density is a subtree decision">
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
                <div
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
                <div
                  data-spacing="compact"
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
          Prefix a utility with <code class={ui({ textStyle: "code" })}>sm:</code>, <code class={ui({ textStyle: "code" })}>md:</code>, <code class={ui({ textStyle: "code" })}>lg:</code>, or{" "}
          <code class={ui({ textStyle: "code" })}>xl:</code> to apply it at that width. Use <code class={ui({ textStyle: "code" })}>max-md:</code> for the range below
          it. The widths come from the theme's <code class={ui({ textStyle: "code" })}>breakpoint.*</code> tokens.
        </p>
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Cap a column explicitly with <code class={ui({ textStyle: "code" })}>mx-auto w-full max-w-screen-lg</code>. The stopping
          edge stays visible in markup instead of hiding inside an automatic <code class={ui({ textStyle: "code" })}>container</code>{" "}
          rule.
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
          Use <code class={ui({ textStyle: "code" })}>relative</code>, <code class={ui({ textStyle: "code" })}>absolute</code>, and <code class={ui({ textStyle: "code" })}>fixed</code> for local
          placement, with spacing-scale offsets and named <code class={ui({ textStyle: "code" })}>z-*</code> layers instead of magic
          numbers.
        </p>
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          A native popover or top-layer panel has no ordinary offset parent. Name its trigger with{" "}
          <code class={ui({ textStyle: "code" })}>anchor-&lt;name&gt;</code>, then pin the panel with{" "}
          <code class={ui({ textStyle: "code" })}>position-anchor-&lt;name&gt;</code> and a <code class={ui({ textStyle: "code" })}>position-area-*</code> placement.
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
                    <code class={ui({ textStyle: "code" })}>position-area-top</code>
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
                    <code class={ui({ textStyle: "code" })}>position-area-bottom-span-right</code>
                  </div>
                </Show>
              </div>
            }
          />
        </div>
      </Section>

      <Section id="icons" title="Icons share the type scale">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Size any <code class={ui({ textStyle: "code" })}>i-*</code> glyph with <code class={ui({ textStyle: "code" })}>icon-sm</code>, <code class={ui({ textStyle: "code" })}>icon-md</code>, or{" "}
          <code class={ui({ textStyle: "code" })}>icon-lg</code>. The box comes from the theme and aligns with the surrounding text.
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

      <Section id="bare" title="Use bare when the primitive owns too much">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          <code class={ui({ textStyle: "code" })}>ghost</code> keeps the control's shape and behavior with less paint.{" "}
          <code class={ui({ textStyle: "code" })}>bare</code> removes the primitive's visual chrome entirely while preserving native
          semantics, keyboard behavior, and focus.
        </p>
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Reach for <code class={ui({ textStyle: "code" })}>bare</code> only when a custom trigger needs full control. If it adds a
          fill, it must also name the paired foreground role.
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
