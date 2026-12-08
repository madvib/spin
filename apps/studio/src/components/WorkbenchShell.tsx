/**
 * The workbench: navigator, preview, and contextual dock in one frame.
 *
 * Desktop keeps all three panes; compact windows keep the preview and lend
 * the drawers one sheet at a time. The floating pill is the only furniture
 * over the preview, so a live app in 0.4.0 lands in the same centre slot
 * without the chrome moving.
 */
import { icon } from "spin/icons";
import { createSignal, For, onCleanup, Show } from "solid-js";
import type { JSX } from "solid-js";
import { activeMode } from "../lib/store.ts";
import { CanvasStage, type CanvasViewport } from "./CanvasStage.tsx";
import { cx, em, mix, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";
import { button } from "@spinjs/primitives";

export interface WorkbenchTab {
  readonly id: string;
  readonly label: string;
  readonly icon?: string;
  readonly badge?: string | number;
  readonly content: () => JSX.Element;
}

const PILL_BUTTON = cx(
  button({ tone: "bare" }),
  ui({
    display: "inline-flex",
    height: tokens.spacing[8],
    width: tokens.spacing[8],
    alignItems: "center",
    justifyContent: "center",
    borderRadius: tokens.radius.full,
    color: tokens.color.text_muted,
    transitionProperty: "colors",
    states: { hover: { backgroundColor: tokens.color.surface } },
  }),
);
const CLOSE_BUTTON = cx(
  button({ tone: "bare" }),
  ui({
    display: "inline-flex",
    height: tokens.spacing[8],
    width: tokens.spacing[8],
    flexShrink: 0,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: tokens.radius.full,
    textStyle: "code",
    color: tokens.color.text_muted,
    transitionProperty: "colors",
    states: { hover: { backgroundColor: tokens.color.surface } },
  }),
);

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
    typeof window !== "undefined" && window.matchMedia("(max-width: 1023px)").matches;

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
    <div
      class={ui({
        display: "flex",
        height: tokens.spacing[10],
        flexShrink: 0,
        alignItems: "center",
        justifyContent: "between",
        gap: tokens.spacing[2],
        borderBottomWidth: tokens.border.width,
        borderStyle: "solid",
        borderColor: tokens.color.border,
        paddingInline: tokens.spacing[3],
      })}
    >
      <span
        class={ui({
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap",
          textStyle: "label",
        })}
      >
        {props.leftTitle ?? "Navigator"}
      </span>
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
      <div
        class={ui({
          display: "flex",
          height: tokens.spacing[10],
          flexShrink: 0,
          alignItems: "center",
          justifyContent: "between",
          gap: tokens.spacing[2],
          borderBottomWidth: tokens.border.width,
          borderStyle: "solid",
          borderColor: tokens.color.border,
          paddingInline: tokens.spacing[3],
        })}
      >
        <span
          class={ui({
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
            textStyle: "label",
          })}
        >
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
        <div
          class={ui({
            display: "flex",
            flexShrink: 0,
            alignItems: "center",
            gap: tokens.spacing[1],
            borderBottomWidth: tokens.border.width,
            borderStyle: "solid",
            borderColor: tokens.color.border,
            padding: tokens.spacing[2],
          })}
          role="tablist"
          aria-label="Context"
        >
          <For each={tabs()}>
            {(entry) => (
              <button
                type="button"
                role="tab"
                class={cx(
                  button({ tone: "bare" }),
                  ui({
                    minWidth: 0,
                    borderRadius: tokens.radius.md,
                    paddingInline: tokens.spacing[2],
                    paddingBlock: tokens.spacing[1],
                    textStyle: "caption",
                    color: tokens.color.text_muted,
                    transitionProperty: "colors",
                    states: { hover: { backgroundColor: tokens.color.surface } },
                  }),
                  activeTab()?.id === entry.id
                    ? ui({
                        backgroundColor: tokens.color.surface_sunken,
                        color: tokens.color.primary,
                        states: { hover: { backgroundColor: tokens.color.surface } },
                      })
                    : null,
                )}
                aria-selected={activeTab()?.id === entry.id}
                onClick={() => setTab(entry.id)}
              >
                {entry.label}
                <Show when={entry.badge !== undefined}>
                  <span
                    class={ui({
                      marginInlineStart: tokens.spacing[1],
                      color: tokens.color.text_muted,
                    })}
                  >
                    {entry.badge}
                  </span>
                </Show>
              </button>
            )}
          </For>
        </div>
      </Show>
    </>
  );
  const rightBody = (): JSX.Element => (
    <div class={ui({ minHeight: 0, flex: 1, overflowY: "auto", padding: tokens.spacing[4] })}>
      <Show when={activeTab()} keyed>
        {(entry) => entry.content()}
      </Show>
    </div>
  );

  return (
    <div class={ui({ display: "flex", minHeight: 0, minWidth: 0, flex: 1, overflow: "hidden" })}>
      <Show when={props.left !== undefined && leftOpen()}>
        <aside
          data-studio-chrome=""
          data-theme="studio"
          data-mode={activeMode()}
          class={ui({
            display: { base: "none", lg: "flex" },
            width: tokens.spacing[64],
            flexShrink: 0,
            flexDirection: "column",
            borderInlineEndWidth: tokens.border.width,
            borderStyle: "solid",
            borderColor: tokens.color.border,
            backgroundColor: tokens.color.surface_raised,
            minHeight: 0,
          })}
          aria-label={props.leftTitle ?? "Navigator"}
        >
          {leftHeader()}
          <div class={ui({ minHeight: 0, flex: 1, overflowY: "auto", padding: tokens.spacing[4] })}>
            {props.left}
          </div>
        </aside>
      </Show>

      <section
        class={ui({
          position: "relative",
          display: "flex",
          minHeight: 0,
          minWidth: 0,
          flex: 1,
          flexDirection: "column",
          overflow: "hidden",
        })}
      >
        <div
          class={ui({
            pointerEvents: "none",
            position: "absolute",
            insetInline: 0,
            top: 0,
            zIndex: tokens.z_index.dropdown,
            display: "flex",
            justifyContent: "center",
            padding: tokens.spacing[3],
          })}
        >
          <div
            data-studio-chrome=""
            data-theme="studio"
            data-mode={activeMode()}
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
            <Show when={props.left !== undefined}>
              <button
                type="button"
                class={PILL_BUTTON}
                data-testid="workbench-left-toggle"
                aria-label="Toggle navigator"
                aria-expanded={leftOpen()}
                onClick={toggleLeft}
              >
                <span
                  class={cx(
                    icon("panel-left", { size: "sm" }),
                    ui({
                      display: "inline-block",
                      verticalAlign: em(-0.125),
                      fontSize: tokens.icon.sm,
                    }),
                  )}
                  aria-hidden="true"
                />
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
                <span
                  class={cx(
                    icon("panel-right", { size: "sm" }),
                    ui({
                      display: "inline-block",
                      verticalAlign: em(-0.125),
                      fontSize: tokens.icon.sm,
                    }),
                  )}
                  aria-hidden="true"
                />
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
          class={ui({
            display: { base: "none", lg: "flex" },
            width: tokens.spacing[64],
            flexShrink: 0,
            flexDirection: "column",
            borderInlineStartWidth: tokens.border.width,
            borderStyle: "solid",
            borderColor: tokens.color.border,
            backgroundColor: tokens.color.surface_raised,
            minHeight: 0,
          })}
          aria-label={props.rightTitle ?? "Contextual dock"}
        >
          {rightHeader()}
          {rightBody()}
        </aside>
      </Show>

      <Show when={sheet() !== null}>
        <div
          class={ui({
            position: "fixed",
            inset: 0,
            zIndex: tokens.z_index.modal,
            display: { base: "flex", lg: "none" },
          })}
        >
          <div
            class={ui({
              position: "absolute",
              inset: 0,
              backgroundColor: mix(tokens.color.surface, "transparent", 60),
            })}
            aria-hidden="true"
            onClick={() => setSheet(null)}
          />
          <Show when={sheet() === "left"}>
            <aside
              data-studio-chrome=""
              data-theme="studio"
              data-mode={activeMode()}
              class={ui({
                position: "relative",
                display: "flex",
                height: "full",
                width: tokens.spacing[64],
                maxWidth: "full",
                flexDirection: "column",
                borderInlineEndWidth: tokens.border.width,
                borderStyle: "solid",
                borderColor: tokens.color.border,
                backgroundColor: tokens.color.surface_raised,
                padding: tokens.spacing[2],
                boxShadow: tokens.shadow.lg,
              })}
              aria-label={props.leftTitle ?? "Navigator"}
            >
              {leftHeader()}
              <div
                class={ui({ minHeight: 0, flex: 1, overflowY: "auto", padding: tokens.spacing[2] })}
              >
                {props.left}
              </div>
            </aside>
          </Show>
          <Show when={sheet() === "right"}>
            <aside
              data-studio-chrome=""
              data-theme="studio"
              data-mode={activeMode()}
              class={ui({
                position: "relative",
                marginInlineStart: "auto",
                display: "flex",
                height: "full",
                width: tokens.spacing[64],
                maxWidth: "full",
                flexDirection: "column",
                borderInlineStartWidth: tokens.border.width,
                borderStyle: "solid",
                borderColor: tokens.color.border,
                backgroundColor: tokens.color.surface_raised,
                padding: tokens.spacing[2],
                boxShadow: tokens.shadow.lg,
              })}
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
