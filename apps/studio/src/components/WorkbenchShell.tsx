/**
 * The workbench: navigator, preview, and contextual dock in one frame.
 *
 * Desktop keeps all three panes; compact windows keep the preview and lend
 * the drawers one sheet at a time. The floating pill is the only furniture
 * over the preview, so a live app in 0.4.0 lands in the same centre slot
 * without the chrome moving.
 */
import { createSignal, For, onCleanup, Show } from "solid-js";
import type { JSX } from "solid-js";
import { activeMode } from "../lib/store.ts";
import { CanvasStage, type CanvasViewport } from "./CanvasStage.tsx";

export interface WorkbenchTab {
  readonly id: string;
  readonly label: string;
  readonly icon?: string;
  readonly badge?: string | number;
  readonly content: () => JSX.Element;
}

const PILL_BUTTON =
  "bare inline-flex h-8 w-8 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface";
const TAB_BUTTON =
  "bare min-w-0 rounded-md px-2 py-1 type-caption text-muted transition-colors hover:bg-surface aria-selected:bg-surface-sunken aria-selected:text-primary";
const CLOSE_BUTTON =
  "bare inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full type-code text-muted transition-colors hover:bg-surface";

function typing(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return (
    target.isContentEditable ||
    target.tagName === "INPUT" ||
    target.tagName === "TEXTAREA" ||
    target.tagName === "SELECT"
  );
}

export function WorkbenchShell(props: {
  left?: JSX.Element;
  leftTitle?: string;
  rightTabs?: readonly WorkbenchTab[];
  rightTitle?: string;
  defaultLeftOpen?: boolean;
  defaultRightOpen?: boolean;
  showViewportBar?: boolean;
  padded?: boolean;
  pillSlot?: JSX.Element;
  children: JSX.Element;
}) {
  const [leftOpen, setLeftOpen] = createSignal(props.defaultLeftOpen ?? true);
  const [rightOpen, setRightOpen] = createSignal(props.defaultRightOpen ?? true);
  const [sheet, setSheet] = createSignal<"left" | "right" | null>(null);
  const [viewport, setViewport] = createSignal<CanvasViewport>("full");
  const [tab, setTab] = createSignal(props.rightTabs?.[0]?.id ?? "");
  const tabs = (): readonly WorkbenchTab[] => props.rightTabs ?? [];
  const activeTab = (): WorkbenchTab | undefined =>
    tabs().find((entry) => entry.id === tab()) ?? tabs()[0];
  const compact = (): boolean =>
    typeof window !== "undefined" &&
    window.matchMedia("(max-width: 1023px)").matches;

  const toggleLeft = (): void => {
    if (props.left === undefined) return;
    if (compact()) setSheet(sheet() === "left" ? null : "left");
    else setLeftOpen(!leftOpen());
  };
  const toggleRight = (): void => {
    if (tabs().length === 0) return;
    if (compact()) setSheet(sheet() === "right" ? null : "right");
    else setRightOpen(!rightOpen());
  };
  const onKey = (event: KeyboardEvent): void => {
    if (event.key !== "[" && event.key !== "]") return;
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (typing(event.target)) return;
    if (document.querySelector("dialog[open]") !== null) return;
    if (event.key === "[") toggleLeft();
    else toggleRight();
  };
  globalThis.addEventListener("keydown", onKey);
  onCleanup(() => globalThis.removeEventListener("keydown", onKey));

  const leftHeader = (): JSX.Element => (
    <div class="flex h-10 shrink-0 items-center justify-between gap-2 border-b px-3">
      <span class="truncate type-label">{props.leftTitle ?? "Navigator"}</span>
      <button
        type="button"
        class={CLOSE_BUTTON}
        aria-label="Collapse navigator"
        onClick={toggleLeft}
      >
        [
      </button>
    </div>
  );
  const rightHeader = (): JSX.Element => (
    <>
      <div class="flex h-10 shrink-0 items-center justify-between gap-2 border-b px-3">
        <span class="truncate type-label">
          {props.rightTitle ?? activeTab()?.label ?? "Context"}
        </span>
        <button
          type="button"
          class={CLOSE_BUTTON}
          aria-label="Collapse contextual dock"
          onClick={toggleRight}
        >
          ]
        </button>
      </div>
      <Show when={tabs().length > 1}>
        <div class="flex shrink-0 items-center gap-1 border-b p-2" role="tablist" aria-label="Context">
          <For each={tabs()}>
            {(entry) => (
              <button
                type="button"
                role="tab"
                class={TAB_BUTTON}
                aria-selected={activeTab()?.id === entry.id}
                onClick={() => setTab(entry.id)}
              >
                {entry.label}
                <Show when={entry.badge !== undefined}>
                  <span class="ms-1 text-muted">{entry.badge}</span>
                </Show>
              </button>
            )}
          </For>
        </div>
      </Show>
    </>
  );
  const rightBody = (): JSX.Element => (
    <div class="min-h-0 flex-1 overflow-y-auto p-4">
      <Show when={activeTab()} keyed>{(entry) => entry.content()}</Show>
    </div>
  );

  return (
    <div class="flex min-h-0 min-w-0 flex-1 overflow-hidden">
      <Show when={props.left !== undefined && leftOpen()}>
        <aside
          data-studio-chrome=""
          data-theme="studio"
          data-mode={activeMode()}
          class="hidden w-64 shrink-0 flex-col border-e bg-surface-raised min-h-0 lg:flex"
          aria-label={props.leftTitle ?? "Navigator"}
        >
          {leftHeader()}
          <div class="min-h-0 flex-1 overflow-y-auto p-4">{props.left}</div>
        </aside>
      </Show>

      <section class="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        <div class="pointer-events-none absolute inset-x-0 top-0 z-dropdown flex justify-center p-3">
          <div
            data-studio-chrome=""
            data-theme="studio"
            data-mode={activeMode()}
            class="pointer-events-auto inline-flex items-center gap-1 rounded-full border bg-surface-raised p-1 shadow-lg"
          >
            <Show when={props.left !== undefined}>
              <button
                type="button"
                class={PILL_BUTTON}
                data-testid="workbench-left-toggle"
                aria-label="Toggle navigator"
                aria-expanded={leftOpen()}
                onClick={toggleLeft}
              >
                <span class="icon-sm i-lucide-panel-left" aria-hidden="true" />
              </button>
            </Show>
            {props.pillSlot}
            <Show when={tabs().length > 0}>
              <button
                type="button"
                class={PILL_BUTTON}
                data-testid="workbench-right-toggle"
                aria-label="Toggle contextual dock"
                aria-expanded={rightOpen()}
                onClick={toggleRight}
              >
                <span class="icon-sm i-lucide-panel-right" aria-hidden="true" />
              </button>
            </Show>
          </div>
        </div>
        <CanvasStage
          viewport={viewport()}
          onViewportChange={setViewport}
          showViewportBar={props.showViewportBar}
          padded={props.padded}
        >
          {props.children}
        </CanvasStage>
      </section>

      <Show when={tabs().length > 0 && rightOpen()}>
        <aside
          data-studio-chrome=""
          data-theme="studio"
          data-mode={activeMode()}
          class="hidden w-64 shrink-0 flex-col border-s bg-surface-raised min-h-0 lg:flex"
          aria-label={props.rightTitle ?? "Contextual dock"}
        >
          {rightHeader()}
          {rightBody()}
        </aside>
      </Show>

      <Show when={sheet() !== null}>
        <div class="fixed inset-0 z-modal flex lg:hidden">
          <div
            class="absolute inset-0 bg-surface/60"
            aria-hidden="true"
            onClick={() => setSheet(null)}
          />
          <Show when={sheet() === "left"}>
            <aside
              data-studio-chrome=""
              data-theme="studio"
              data-mode={activeMode()}
              class="relative flex h-full w-64 max-w-full flex-col border-e bg-surface-raised p-2 shadow-lg"
              aria-label={props.leftTitle ?? "Navigator"}
            >
              {leftHeader()}
              <div class="min-h-0 flex-1 overflow-y-auto p-2">{props.left}</div>
            </aside>
          </Show>
          <Show when={sheet() === "right"}>
            <aside
              data-studio-chrome=""
              data-theme="studio"
              data-mode={activeMode()}
              class="relative ms-auto flex h-full w-64 max-w-full flex-col border-s bg-surface-raised p-2 shadow-lg"
              aria-label={props.rightTitle ?? "Contextual dock"}
            >
              {rightHeader()}
              {rightBody()}
            </aside>
          </Show>
        </div>
      </Show>
    </div>
  );
}
