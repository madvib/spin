/**
 * Layout: spacing, responsive behavior, positioning, anchors, and control escape.
 */
import { A } from "@solidjs/router";
import { createSignal, For, Show } from "solid-js";
import type { JSX } from "solid-js";
import { PageHeader, Section, Specimen, languageDoc } from "../../../ui/index.ts";

interface IconStep {
  readonly sizeClass: string;
  readonly glyphClass: string;
  readonly label: string;
}

const ICON_STEPS: readonly IconStep[] = [
  { sizeClass: "icon-sm", glyphClass: "i-lucide-compass", label: "Compact inline glyph" },
  { sizeClass: "icon-md", glyphClass: "i-lucide-layers", label: "Default control glyph" },
  { sizeClass: "icon-lg", glyphClass: "i-lucide-sparkles", label: "Section header glyph" },
];

type PreviewWidth = "compact" | "sm" | "md" | "lg";

const DENSITY_SNIPPET = `<div data-spacing="compact" class="flex flex-col gap-4 rounded-lg border bg-surface p-4">
  <strong>Release pipeline</strong>
  <div class="flex flex-wrap items-center gap-4">
    <button type="button" class="primary">Promote build</button>
    <button type="button">Compare diff</button>
  </div>
</div>`;

const RESPONSIVE_SNIPPET = `<div class="mx-auto w-full max-w-screen-lg rounded-lg border bg-surface p-4">
  <div class="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
    <strong>Edge regions</strong>
    <badge class="badge-info max-md:inline-flex md:hidden">Compact view</badge>
  </div>
  <div class="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
    <card><card-header><card-title>us-east</card-title></card-header></card>
    <card><card-header><card-title>eu-central</card-title></card-header></card>
    <card><card-header><card-title>ap-northeast</card-title></card-header></card>
  </div>
</div>`;

const ANCHORED_PANEL_SNIPPET = `<div class="isolate relative">
  <button type="button" class="relative anchor-release-menu">
    <span>Release targets</span>
    <span class="absolute top-1 right-1 h-2 w-2 rounded-full bg-primary text-on-primary"></span>
  </button>
  <div class="z-dropdown position-anchor-release-menu position-area-bottom-span-right rounded-md border bg-surface-raised p-3 shadow-lg">
    <strong>Pinned to trigger</strong>
    <small>Opens in the top layer under --release-menu</small>
  </div>
</div>`;

const BARE_SNIPPET = `<button type="button" class="ghost">Ghost action</button>

<button
  type="button"
  class="bare inline-flex items-center gap-2 rounded-md border bg-surface px-3 py-1 type-code text-muted"
>
  <span>Command palette</span>
  <kbd>⌘K</kbd>
</button>

<button
  type="button"
  class="bare inline-flex items-center gap-1 rounded-full bg-primary px-3 py-1 type-caption-emphasized text-on-primary"
>
  <span>Live filter</span>
</button>`;

function readGroupStep(group: string, step: string, fallback: string): string {
  const doc = languageDoc() as Record<string, unknown>;
  const table = doc[group] as Record<string, { $value?: unknown }> | undefined;
  const raw = table?.[step]?.$value;
  return typeof raw === "string" || typeof raw === "number"
    ? String(raw)
    : fallback;
}

export default function StylingLayout(): JSX.Element {
  const [previewWidth, setPreviewWidth] = createSignal<PreviewWidth>("lg");
  const [anchorArea, setAnchorArea] = createSignal<"bottom" | "top">("bottom");
  const [panelOpen, setPanelOpen] = createSignal(true);

  const stageWidth = (): string => {
    const width = previewWidth();
    if (width === "compact") return "max-w-sm";
    if (width === "sm") return "max-w-md";
    if (width === "md") return "max-w-lg";
    return "w-full";
  };

  const gridClass = (): string => {
    const width = previewWidth();
    if (width === "compact") return "mt-3 grid grid-cols-1 gap-3";
    if (width === "sm" || width === "md") {
      return "mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2";
    }
    return "mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3";
  };

  return (
    <main class="flex flex-col">
      <PageHeader
        title="Layout"
        lede="Compose space, structure, and position from one scale."
      />

      <Section id="scale" title="Space comes from the scale">
        <p class="max-w-prose">
          <code>p-4</code>, <code>gap-2</code>, <code>m-0</code>, and step-sized
          widths and heights all read the same <code>spacing.*</code> tokens.
          Change the scale in the theme and the whole layout follows.
        </p>
        <p class="max-w-prose">
          Use a declared step whenever the scale has a name. A missing step is an
          unknown class, not an invitation to invent a one-off value.
        </p>
        <div class="my-3 flex flex-col gap-3 rounded-lg border bg-surface-raised p-4">
          <div class="m-0 flex flex-wrap items-center justify-between gap-2 rounded-md border bg-surface p-4">
            <div>
              <strong>One scale, three jobs</strong>
              <small class="block">Padding, gap, and margin resolve together.</small>
            </div>
            <div class="flex flex-wrap gap-2">
              <code>p-4 → {readGroupStep("spacing", "4", "1rem")}</code>
              <code>gap-2 → {readGroupStep("spacing", "2", "0.5rem")}</code>
              <code>m-0 → {readGroupStep("spacing", "0", "0")}</code>
            </div>
          </div>
          <div class="flex flex-wrap items-center gap-3 rounded-md border bg-surface p-4">
            <div class="flex items-center gap-2">
              <span class="h-3 w-4 rounded-sm bg-primary" />
              <code>w-4</code>
            </div>
            <div class="flex items-center gap-2">
              <span class="h-4 w-4 rounded-sm bg-primary" />
              <code>h-4</code>
            </div>
            <div class="flex items-center gap-2">
              <span class="h-4 w-8 rounded-sm bg-primary" />
              <code>w-8</code>
            </div>
          </div>
        </div>
        <p class="max-w-prose text-muted">
          Browse directional spacing, sizing, and inset utilities in the{" "}
          <A href="/docs/utilities/catalog">Utility Catalog</A>.
        </p>
      </Section>

      <Section id="density" title="Density is a subtree decision">
        <p class="max-w-prose">
          A compact spacing facet changes rhythm without changing color, type, or
          shape. Put <code>data-spacing="compact"</code> on a dense tool, table, or
          sidebar while the rest of the page keeps the base scale.
        </p>
        <div class="my-3">
          <Specimen
            title="Default spacing beside compact spacing"
            code={DENSITY_SNIPPET}
            preview={
              <div class="grid min-w-0 gap-3 sm:grid-cols-2">
                <div class="flex flex-col gap-4 rounded-lg border bg-surface p-4">
                  <strong>Release pipeline</strong>
                  <div class="flex flex-wrap items-center gap-4">
                    <button type="button" class="primary">Promote build</button>
                    <button type="button">Compare diff</button>
                  </div>
                </div>
                <div data-spacing="compact" class="flex flex-col gap-4 rounded-lg border bg-surface p-4">
                  <strong>Release pipeline</strong>
                  <div class="flex flex-wrap items-center gap-4">
                    <button type="button" class="primary">Promote build</button>
                    <button type="button">Compare diff</button>
                  </div>
                </div>
              </div>
            }
          />
        </div>
        <p class="max-w-prose text-muted">
          Author the scale in <A href="/docs/theme/density">Density</A>.
        </p>
      </Section>

      <Section id="responsive" title="Responsive behavior reads the theme's breakpoints">
        <p class="max-w-prose">
          Prefix a utility with <code>sm:</code>, <code>md:</code>,{" "}
          <code>lg:</code>, or <code>xl:</code> to apply it at that width. Use{" "}
          <code>max-md:</code> for the range below it. The widths come from the
          theme's <code>breakpoint.*</code> tokens.
        </p>
        <p class="max-w-prose">
          Cap a column explicitly with <code>mx-auto w-full max-w-screen-lg</code>.
          The stopping edge stays visible in markup instead of hiding inside an
          automatic <code>container</code> rule.
        </p>
        <div class="my-3">
          <Specimen
            title="The same layout across compact, sm, md, and lg"
            code={RESPONSIVE_SNIPPET}
            controls={
              <>
                {([
                  ["compact", "max-md"],
                  ["sm", "sm"],
                  ["md", "md"],
                  ["lg", "lg"],
                ] as const).map(([width, label]) => (
                  <button
                    type="button"
                    class={previewWidth() === width ? "primary s-sm type-code" : "s-sm type-code"}
                    onClick={() => setPreviewWidth(width)}
                  >
                    {label}
                  </button>
                ))}
              </>
            }
            preview={
              <div class="flex flex-col gap-3">
                <div class={`mx-auto w-full rounded-lg border bg-surface p-4 ${stageWidth()}`}>
                  <div class={previewWidth() === "compact" || previewWidth() === "sm"
                    ? "flex flex-col gap-2"
                    : "flex flex-col gap-2 md:flex-row md:items-center md:justify-between"}>
                    <strong>Edge regions</strong>
                    <Show when={previewWidth() === "compact" || previewWidth() === "sm"}>
                      <badge class="badge-info">Compact view</badge>
                    </Show>
                    <Show when={previewWidth() === "md" || previewWidth() === "lg"}>
                      <badge class="badge-success">Multi-column row</badge>
                    </Show>
                  </div>
                  <div class={gridClass()}>
                    {["us-east", "eu-central", "ap-northeast"].map((region) => (
                      <card>
                        <card-header>
                          <card-title>{region}</card-title>
                          <card-description>Active edge region</card-description>
                        </card-header>
                      </card>
                    ))}
                  </div>
                </div>
              </div>
            }
          />
        </div>
      </Section>

      <Section id="positioning" title="Positioning and anchors">
        <p class="max-w-prose">
          Use <code>relative</code>, <code>absolute</code>, and{" "}
          <code>fixed</code> for local placement, with spacing-scale offsets and
          named <code>z-*</code> layers instead of magic numbers.
        </p>
        <p class="max-w-prose">
          A native popover or top-layer panel has no ordinary offset parent. Name
          its trigger with <code>anchor-&lt;name&gt;</code>, then pin the panel with{" "}
          <code>position-anchor-&lt;name&gt;</code> and a{" "}
          <code>position-area-*</code> placement.
        </p>
        <div class="my-3">
          <Specimen
            title="A panel pinned to its trigger"
            code={ANCHORED_PANEL_SNIPPET}
            controls={
              <>
                <button type="button" class={anchorArea() === "bottom" ? "primary s-sm type-code" : "s-sm type-code"} onClick={() => { setAnchorArea("bottom"); setPanelOpen(true); }}>
                  Below
                </button>
                <button type="button" class={anchorArea() === "top" ? "primary s-sm type-code" : "s-sm type-code"} onClick={() => { setAnchorArea("top"); setPanelOpen(true); }}>
                  Above
                </button>
              </>
            }
            preview={
              <div class="isolate relative flex min-h-36 flex-col items-start justify-center gap-2 rounded-lg border bg-surface p-4">
                <Show when={panelOpen() && anchorArea() === "top"}>
                  <div class="z-dropdown position-anchor-release-menu position-area-top flex flex-col gap-1 rounded-md border bg-surface-raised p-3 shadow-lg">
                    <strong>Pinned above trigger</strong>
                    <code>position-area-top</code>
                  </div>
                </Show>
                <div class="flex flex-wrap items-center gap-3">
                  <button type="button" class="relative anchor-release-menu" onClick={() => setPanelOpen((open) => !open)}>
                    <span>Release targets</span>
                    <span class="absolute top-1 right-1 h-2 w-2 rounded-full bg-primary text-on-primary" aria-hidden="true" />
                  </button>
                  <small>The trigger owns the anchor name.</small>
                </div>
                <Show when={panelOpen() && anchorArea() === "bottom"}>
                  <div class="z-dropdown position-anchor-release-menu position-area-bottom-span-right flex flex-col gap-1 rounded-md border bg-surface-raised p-3 shadow-lg">
                    <strong>Pinned below trigger</strong>
                    <code>position-area-bottom-span-right</code>
                  </div>
                </Show>
              </div>
            }
          />
        </div>
      </Section>

      <Section id="icons" title="Icons share the type scale">
        <p class="max-w-prose">
          Size any <code>i-*</code> glyph with <code>icon-sm</code>,{" "}
          <code>icon-md</code>, or <code>icon-lg</code>. The box comes from the
          theme and aligns with the surrounding text.
        </p>
        <div class="my-3 grid min-w-0 gap-3 sm:grid-cols-3">
          <For each={ICON_STEPS}>
            {(item) => (
              <div class="flex min-w-0 flex-wrap items-center justify-between gap-3 rounded-lg border bg-surface-raised px-3 py-3">
                <div class="flex min-w-0 items-center gap-2">
                  <span class={`${item.glyphClass} ${item.sizeClass} shrink-0 text-primary`} aria-hidden="true" />
                  <strong>{item.label}</strong>
                </div>
                <code>{item.sizeClass}</code>
              </div>
            )}
          </For>
        </div>
      </Section>

      <Section id="bare" title="Use bare when the primitive owns too much">
        <p class="max-w-prose">
          <code>ghost</code> keeps the control's shape and behavior with less
          paint. <code>bare</code> removes the primitive's visual chrome entirely
          while preserving native semantics, keyboard behavior, and focus.
        </p>
        <p class="max-w-prose">
          Reach for <code>bare</code> only when a custom trigger needs full control.
          If it adds a fill, it must also name the paired foreground role.
        </p>
        <div class="my-3">
          <Specimen
            title="Ghost and bare controls"
            code={BARE_SNIPPET}
            preview={
              <div class="flex flex-wrap items-center gap-3 rounded-md border bg-surface p-4">
                <button type="button" class="ghost">Ghost action</button>
                <button type="button" class="bare inline-flex items-center gap-2 rounded-md border bg-surface px-3 py-1 type-code text-muted">
                  <span>Command palette</span>
                  <kbd>⌘K</kbd>
                </button>
                <button type="button" class="bare inline-flex items-center gap-1 rounded-full bg-primary px-3 py-1 type-caption-emphasized text-on-primary">
                  <span>Live filter</span>
                </button>
              </div>
            }
          />
        </div>
      </Section>

      <p class="max-w-prose text-muted">
        Name repeated layouts in <A href="/docs/utilities/shortcuts">Shortcuts</A>.
        Browse the full vocabulary in the <A href="/docs/utilities/catalog">Utility Catalog</A>.
      </p>
    </main>
  );
}
