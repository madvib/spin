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

export type CanvasViewport = "full" | "tablet" | "mobile";

const VIEWPORTS: readonly { readonly value: CanvasViewport; readonly label: string }[] = [
  { value: "full", label: "Full" },
  { value: "tablet", label: "Tablet" },
  { value: "mobile", label: "Mobile" },
];

const SURFACE: Record<CanvasViewport, string> = {
  full: "w-full",
  tablet: "w-full max-w-screen-md mx-auto rounded-lg border shadow-sm",
  mobile: "w-full max-w-sm mx-auto rounded-lg border shadow-sm",
};

const PILL_BUTTON =
  "bare inline-flex h-7 items-center rounded-full px-3 type-caption text-muted transition-colors hover:bg-surface aria-pressed:bg-surface-sunken aria-pressed:text-primary";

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
      class={`relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-surface-sunken ${
        props.class ?? ""
      }`}
    >
      <div class="drawer-scroll flex min-h-0 min-w-0 flex-1 justify-center overflow-auto p-4">
        <div
          data-theme={activeName()}
          data-mode={activeMode()}
          data-spin-preview=""
          class={`min-h-full bg-surface ${SURFACE[viewport()]} ${
            props.padded === false ? "" : "p-4"
          }`}
        >
          {props.children}
        </div>
      </div>
      <Show when={props.showViewportBar}>
        <div
          data-studio-chrome=""
          data-theme="studio"
          data-mode={activeMode()}
          class="pointer-events-none absolute inset-x-0 bottom-4 z-dropdown flex justify-center"
        >
          <div class="pointer-events-auto inline-flex items-center gap-1 rounded-full border bg-surface-raised p-1 shadow-lg">
            <For each={VIEWPORTS}>
              {(entry) => (
                <button
                  type="button"
                  class={PILL_BUTTON}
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
