import { A } from "@solidjs/router";
import { createSignal, For, Show, type JSX } from "solid-js";
import { mode } from "@spinjs/kit";
import { Markdown } from "../../../markdown/markdown.tsx";
import { PageHeader, Section } from "@docs/ui/page-header.tsx";
import { mix, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "minimal-ui/tokens";
import { badge, button } from "minimal-ui/primitives";
import { surfaceGuide } from "./surface-guide.ts";

const TILE_TITLE = ui({ textStyle: "label" });
const MUTED_CODE = ui({ textStyle: "code", color: tokens.color.text_muted });

const LAYER_FRAME = ui({
  display: "grid",
  gap: tokens.spacing[3],
  marginBlock: tokens.spacing[4],
  padding: tokens.spacing[4],
  borderRadius: tokens.radius.lg,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
  backgroundColor: tokens.color.surface_raised,
});
const LAYER_PAGE = ui({
  display: "grid",
  gap: tokens.spacing[3],
  padding: tokens.spacing[4],
  borderRadius: tokens.radius.lg,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
  backgroundColor: tokens.color.surface,
  color: tokens.color.text,
});
const LAYER_RAISED = ui({
  display: "grid",
  gap: tokens.spacing[3],
  padding: tokens.spacing[4],
  borderRadius: tokens.radius.md,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
  backgroundColor: tokens.color.surface_raised,
  boxShadow: tokens.shadow.sm,
});
const LAYER_WELL = ui({
  display: "grid",
  gap: tokens.spacing[1],
  padding: tokens.spacing[3],
  borderRadius: tokens.radius.md,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
  backgroundColor: tokens.color.surface_sunken,
});
const LAYER_LABEL_ROW = ui({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "baseline",
  justifyContent: "between",
  gap: tokens.spacing[2],
});
const LAYER_OVERLINE = ui({ textStyle: "overline", color: tokens.color.text_muted });
const LAYER_NOTE = ui({
  textStyle: "body-sm",
  color: tokens.color.text_muted,
});

function SurfaceLayerPreview(): JSX.Element {
  return (
    <div
      role="group"
      aria-label="Surface layers in the current theme"
      class={LAYER_FRAME}
    >
      <div class={LAYER_PAGE}>
        <div class={LAYER_LABEL_ROW}>
          <span class={LAYER_OVERLINE}>Page canvas</span>
          <code class={MUTED_CODE}>color.surface</code>
        </div>
        <div class={LAYER_RAISED}>
          <div class={LAYER_LABEL_ROW}>
            <span class={TILE_TITLE}>Raised panel</span>
            <code class={MUTED_CODE}>color.surface-raised</code>
          </div>
          <div class={LAYER_LABEL_ROW}>
            <span class={ui({ textStyle: "body-sm", color: tokens.color.text })}>
              Primary copy
            </span>
            <span class={LAYER_NOTE}>Secondary label</span>
          </div>
          <div class={LAYER_WELL}>
            <span class={TILE_TITLE}>Sunken well</span>
            <code class={MUTED_CODE}>color.surface-sunken</code>
          </div>
        </div>
      </div>
    </div>
  );
}

const ALPHA_FRAME = ui({
  display: "grid",
  gap: tokens.spacing[4],
  gridTemplateColumns: { sm: 2 },
  marginBlock: tokens.spacing[4],
  padding: tokens.spacing[4],
  borderRadius: tokens.radius.lg,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
  backgroundColor: tokens.color.surface_raised,
});
const ALPHA_COLUMN = ui({
  display: "grid",
  gap: tokens.spacing[2],
  alignContent: "start",
});
const ALPHA_LABEL = ui({
  textStyle: "code",
  color: tokens.color.text_muted,
  overflowWrap: "anywhere",
});
const OPACITY_TILE = ui({
  display: "grid",
  gap: tokens.spacing[1],
  borderRadius: tokens.radius.md,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
  backgroundColor: tokens.color.primary,
  color: tokens.color.on_primary,
  padding: tokens.spacing[3],
  opacity: 0.4,
});
const MIX_TILE = ui({
  display: "grid",
  gap: tokens.spacing[1],
  borderRadius: tokens.radius.md,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: mix(tokens.color.primary, "transparent", 40),
  backgroundColor: mix(tokens.color.primary, "transparent", 12),
  color: tokens.color.text,
  padding: tokens.spacing[3],
});

function OpacityPreview(): JSX.Element {
  return (
    <div
      role="group"
      aria-label="Opacity compared with a tinted background"
      class={ALPHA_FRAME}
    >
      <div class={ALPHA_COLUMN}>
        <div class={OPACITY_TILE}>
          <strong class={TILE_TITLE}>Panel title</strong>
          <span class={ui({ textStyle: "body-sm" })}>
            Text and border fade with the element.
          </span>
        </div>
        <code class={ALPHA_LABEL}>opacity: 0.4</code>
      </div>
      <div class={ALPHA_COLUMN}>
        <div class={MIX_TILE}>
          <strong class={TILE_TITLE}>Panel title</strong>
          <span class={ui({ textStyle: "body-sm" })}>
            Text stays opaque while the fill tints.
          </span>
        </div>
        <code class={ALPHA_LABEL}>
          mix(tokens.color.primary, "transparent", 12)
        </code>
      </div>
    </div>
  );
}

const SCOPED_WRAP = ui({
  display: "grid",
  gap: tokens.spacing[3],
  marginBlock: tokens.spacing[4],
});
const SCOPED_CONTROLS = ui({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: tokens.spacing[2],
});
const SCOPED_PANEL = ui({
  display: "grid",
  gap: tokens.spacing[3],
  borderRadius: tokens.radius.lg,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
  backgroundColor: tokens.color.surface,
  color: tokens.color.text,
  padding: tokens.spacing[4],
});
const SCOPED_ROW = ui({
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
});

function ScopedModePreview(): JSX.Element {
  const [chosen, setChosen] = createSignal<"light" | "dark" | null>(null);
  const active = (): "light" | "dark" =>
    chosen() ?? (mode() === "dark" ? "light" : "dark");

  return (
    <div class={SCOPED_WRAP}>
      <div role="group" aria-label="Scoped mode controls" class={SCOPED_CONTROLS}>
        <For each={["light", "dark"] as const}>
          {(candidate) => (
            <button
              type="button"
              aria-pressed={active() === candidate}
              class={
                active() === candidate
                  ? button({ tone: "primary", size: "sm" })
                  : button({ tone: "secondary", size: "sm" })
              }
              onClick={() => setChosen(candidate)}
            >
              {candidate === "light" ? "Light" : "Dark"}
            </button>
          )}
        </For>
        <span class={ui({ textStyle: "caption", color: tokens.color.text_muted })}>
          Page mode: {mode()}
        </span>
      </div>
      <div
        role="group"
        aria-label="Scoped mode preview"
        data-mode={active()}
        class={SCOPED_PANEL}
      >
        <div class={SCOPED_ROW}>
          <div>
            <strong class={TILE_TITLE}>Scoped preview</strong>
            <small
              class={ui({
                display: "block",
                textStyle: "caption",
                color: tokens.color.text_muted,
              })}
            >
              Same classes, {active()} token values
            </small>
          </div>
          <badge class={badge({ tone: "success" })}>Live</badge>
        </div>
        <code class={MUTED_CODE}>data-mode="{active()}"</code>
      </div>
    </div>
  );
}

export default function StylingSurfaces(): JSX.Element {
  return (
    <main class={ui({ display: "flex", flexDirection: "column" })}>
      <PageHeader
        title="Surfaces"
        lede="Layer backgrounds, borders, text, and transparency from theme color roles."
      />
      <For each={surfaceGuide}>
        {(section) => (
          <Section id={section.id} title={section.title}>
            <Markdown text={section.text} />
            <Show when={section.id === "layers"}>
              <SurfaceLayerPreview />
            </Show>
            <Show when={section.id === "alpha"}>
              <OpacityPreview />
            </Show>
            <Show when={section.id === "modes"}>
              <ScopedModePreview />
            </Show>
          </Section>
        )}
      </For>
      <p class={ui({ maxWidth: tokens.prose.measure, color: tokens.color.text_muted })}>
        Change the color values in <A href="/docs/theme/palettes">Colors</A>. Browse every
        property in the <A href="/docs/utilities/catalog">Utility Catalog</A>.
      </p>
    </main>
  );
}
