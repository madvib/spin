/**
 * The surface a specimen is rendered on.
 *
 * The preview owns its theme variables, the chrome outside it owns its own:
 * nesting one inside the other keeps a broken project theme from restyling
 * the tool that is showing it. The viewport presets are the seam a live app
 * reaches through in 0.4.0 — the same slot, a different child.
 */
import { createSignal, For, Show } from "solid-js";
import type { JSX } from "solid-js";
import { activeMode, activeName } from "../lib/store.ts";
import { cx, rem, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";
import { button } from "@spinjs/primitives";

export type CanvasViewport = "full" | "tablet" | "mobile";

const VIEWPORTS: readonly { readonly value: CanvasViewport; readonly label: string }[] = [
  { value: "full", label: "Full" },
  { value: "tablet", label: "Tablet" },
  { value: "mobile", label: "Mobile" },
];

const framed = ui({
  borderRadius: tokens.radius.lg,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
  boxShadow: tokens.shadow.sm,
});

const SURFACE: Record<CanvasViewport, string> = {
  full: ui({ width: "full" }),
  tablet: cx(
    ui({ width: "full", maxWidth: rem(48), marginInline: "auto" }),
    framed,
  ),
  mobile: cx(
    ui({ width: "full", maxWidth: rem(24), marginInline: "auto" }),
    framed,
  ),
};

const PILL_BUTTON = cx(
  button({ tone: "bare" }),
  ui({
    display: "inline-flex",
    height: tokens.spacing[7],
    alignItems: "center",
    borderRadius: tokens.radius.full,
    paddingInline: tokens.spacing[3],
    textStyle: "caption",
    color: tokens.color.text_muted,
    transitionProperty: "colors",
    states: { hover: { backgroundColor: tokens.color.surface } },
  }),
);
const PILL_PRESSED = ui({
  backgroundColor: tokens.color.surface_sunken,
  color: tokens.color.primary,
});

export function CanvasStage(props: {
  children: JSX.Element;
  viewport?: CanvasViewport;
  onViewportChange?: (v: CanvasViewport) => void;
  showViewportBar?: boolean;
  padded?: boolean;
  class?: string;
}) {
  const [ownViewport, setOwnViewport] = createSignal<CanvasViewport>("full");
  const viewport = (): CanvasViewport => props.viewport ?? ownViewport();
  const choose = (value: CanvasViewport): void => {
    if (props.viewport === undefined) setOwnViewport(value);
    props.onViewportChange?.(value);
  };

  return (
    <div
      class={cx(
        ui({
          position: "relative",
          display: "flex",
          minHeight: 0,
          minWidth: 0,
          flex: 1,
          flexDirection: "column",
          overflow: "hidden",
          backgroundColor: tokens.color.surface_sunken,
        }),
        props.class,
      )}
    >
      <div
        class={ui({
          minHeight: 0,
          minWidth: 0,
          flex: 1,
          display: "flex",
          justifyContent: "center",
          overflow: "auto",
          padding: tokens.spacing[4],
        })}
      >
        <div
          data-theme={activeName()}
          data-mode={activeMode()}
          data-spin-preview=""
          class={cx(
            ui({
              minHeight: "100%",
              backgroundColor: tokens.color.surface,
            }),
            SURFACE[viewport()],
            props.padded === false ? null : ui({ padding: tokens.spacing[4] }),
          )}
        >
          {props.children}
        </div>
      </div>
      <Show when={props.showViewportBar}>
        <div
          data-studio-chrome=""
          data-theme="studio"
          data-mode={activeMode()}
          class={ui({
            pointerEvents: "none",
            position: "absolute",
            insetInline: 0,
            bottom: tokens.spacing[4],
            zIndex: tokens.z_index.dropdown,
            display: "flex",
            justifyContent: "center",
          })}
        >
          <div
            class={ui({
              pointerEvents: "auto",
              display: "inline-flex",
              alignItems: "center",
              gap: tokens.spacing[1],
              borderRadius: tokens.radius.full,
              borderWidth: tokens.border.width,
              borderStyle: "solid",
              borderColor: tokens.color.border,
              backgroundColor: tokens.color.surface_raised,
              padding: tokens.spacing[1],
              boxShadow: tokens.shadow.lg,
            })}
          >
            <For each={VIEWPORTS}>
              {(entry) => (
                <button
                  type="button"
                  class={cx(
                    PILL_BUTTON,
                    viewport() === entry.value ? PILL_PRESSED : null,
                  )}
                  aria-label={`${entry.label} viewport`}
                  aria-pressed={viewport() === entry.value}
                  onClick={() => choose(entry.value)}
                >
                  {entry.label}
                </button>
              )}
            </For>
          </div>
        </div>
      </Show>
    </div>
  );
}
