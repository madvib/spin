/**
 * The preview owns its theme variables, the chrome outside it its own:
 * nesting keeps a broken project theme from restyling the tool.
 */
import { createSignal, For, Show } from "solid-js";
import type { JSX } from "solid-js";
import { activeMode, activeName } from "../lib/store.ts";
import { cx, pct, rem, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "studio-ui/tokens";
import { button } from "studio-ui/primitives";

export type CanvasViewport = "full" | "tablet" | "mobile";

const VIEWPORTS: readonly { readonly value: CanvasViewport; readonly label: string }[] = [
  { value: "full", label: "Full" },
  { value: "tablet", label: "Tablet" },
  { value: "mobile", label: "Mobile" },
];

const BORDER = ui({
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
});

const framed = cx(
  ui({ borderRadius: tokens.radius.lg, boxShadow: tokens.shadow.sm }),
  BORDER,
);

const SURFACE: Record<CanvasViewport, string> = {
  full: ui({ width: "full" }),
  tablet: cx(ui({ width: "full", maxWidth: rem(48), marginInline: "auto" }), framed),
  mobile: cx(ui({ width: "full", maxWidth: rem(24), marginInline: "auto" }), framed),
};

const ROOT = ui({
  position: "relative",
  display: "flex",
  minHeight: 0,
  minWidth: 0,
  flex: 1,
  flexDirection: "column",
  overflow: "hidden",
  backgroundColor: tokens.color.surface_sunken,
});

const SCROLLER = ui({
  minHeight: 0,
  minWidth: 0,
  flex: 1,
  display: "flex",
  justifyContent: "center",
  overflow: "auto",
  padding: tokens.spacing[4],
});

const PREVIEW = ui({ minHeight: pct(100), backgroundColor: tokens.color.surface });

const PADDED = ui({ padding: tokens.spacing[4] });

const BAR_WRAP = ui({
  pointerEvents: "none",
  position: "absolute",
  insetInline: 0,
  bottom: tokens.spacing[4],
  zIndex: tokens.z_index.dropdown,
  display: "flex",
  justifyContent: "center",
});

const BAR = cx(
  ui({
    pointerEvents: "auto",
    display: "inline-flex",
    alignItems: "center",
    gap: tokens.spacing[1],
    borderRadius: tokens.radius.full,
    padding: tokens.spacing[1],
    backgroundColor: tokens.color.surface_raised,
    boxShadow: tokens.shadow.lg,
  }),
  BORDER,
);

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
    <div class={cx(ROOT, props.class)}>
      <div class={SCROLLER}>
        <div
          data-theme={activeName()}
          data-mode={activeMode()}
          data-spin-preview=""
          class={cx(PREVIEW, SURFACE[viewport()], props.padded === false ? null : PADDED)}
        >
          {props.children}
        </div>
      </div>
      <Show when={props.showViewportBar}>
        <div data-studio-chrome="" data-theme="studio" data-mode={activeMode()} class={BAR_WRAP}>
          <div class={BAR}>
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
