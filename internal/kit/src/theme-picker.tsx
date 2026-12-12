/**
 * The one theme + appearance control every spin app uses.
 *
 * A single cycle button for appearance (light → dark → system, driven by
 * `@spinjs/components/mode-picker`) and a dropdown for the theme (driven
 * by `@spinjs/components/theme-picker`, with live swatches painted by the
 * stylesheet's own cascade). Names carry themes; icons carry appearance.
 *
 * The control reads a {@link ThemeState}. An app that serves the shipped
 * languages uses the default one; an app that serves its own projects' themes
 * passes the state it created, and the control reads the same facts from it.
 *
 * When the state serves palettes or spacings, the theme dropdown is joined
 * by an appearance popover with three grouped axes — Design Language,
 * Palette, Density — so the docs can demonstrate the full composition while
 * project apps keep the single theme control.
 */
import { icon } from "spin/icons";
import { button } from "spin/primitives";
import { createEffect, createSignal, For, Show } from "solid-js";
import type { JSX } from "solid-js";
import { attachPopover, type PopoverApi } from "@spinjs/components/popover";
import type { ThemeState } from "./theme-state.ts";
import { defaultThemeState } from "./theme-state.ts";
import { cx, em, min, mix, rem, sub, ui, vw } from "@spinjs/spinnaret/runtime";
import { tokens } from "spin/tokens";

declare module "solid-js" {
  namespace JSX {
    interface IntrinsicElements {
      "mode-picker-basic": {
        ref?: HTMLElement | ((el: HTMLElement) => void);
        id?: string;
        class?: string;
        "prop:value"?: string;
        "prop:modes"?: readonly string[];
        "prop:syncDocument"?: boolean;
        "on:value-change"?: (event: CustomEvent<{ value: string }>) => void;
      };
      "theme-picker-basic": {
        ref?: HTMLElement | ((el: HTMLElement) => void);
        id?: string;
        class?: string;
        "prop:value"?: string;
        "prop:themes"?: readonly unknown[];
        "prop:syncDocument"?: boolean;
        "on:value-change"?: (event: CustomEvent<{ value: string }>) => void;
      };
      popover: {
        ref?: HTMLElement | ((el: HTMLElement) => void);
        id?: string;
        class?: string;
        popover?: string;
        role?: string;
        children?: unknown;
      };
    }
  }
}

/**
 * The mode toggle: a single button cycling light → dark → system on
 * two-mode themes, disabled on single-mode ones.
 */
export function ModeToggle(
  props: { state?: ThemeState; class?: string; id?: string } = {},
): JSX.Element {
  const state = props.state ?? defaultThemeState;
  return (
    <mode-picker-basic
      id={props.id ?? "kit-mode-toggle"}
      class={props.class ?? ""}
      prop:value={state.want() === "dark" ? "dark" : state.want() === "system" ? "system" : "light"}
      prop:modes={[...state.modes()]}
      prop:syncDocument={false}
      on:value-change={(event: CustomEvent<{ value: string }>) => {
        state.setWant(event.detail.value);
      }}
    />
  );
}

export interface ThemePickerProps {
  /** The state to drive. Defaults to the kit's shipped-language state. */
  readonly state?: ThemeState;
  /** Extra classes on the control's wrapper. */
  readonly class?: string;
  /** Element id base, so two pickers on one page stay addressable. */
  readonly id?: string;
}

function titleCase(word: string): string {
  return word.length === 0 ? word : `${word[0]!.toUpperCase()}${word.slice(1)}`;
}

export function ThemePicker(props: ThemePickerProps = {}): JSX.Element {
  const state = props.state ?? defaultThemeState;
  const [panel, setPanel] = createSignal<HTMLElement>();
  const [appearance, setAppearance] = createSignal<PopoverApi | undefined>(undefined);
  createEffect(() => {
    const host = panel();
    if (host === undefined) return;
    setAppearance(attachPopover(host));
  });
  const triggerProps = (): Record<string, unknown> => appearance()?.Trigger() ?? {};
  const contentProps = (): Record<string, unknown> => appearance()?.Content() ?? {};
  const id = () => props.id ?? "kit-theme-picker";
  const activePaletteLabel = (): string | null => {
    const current = state.palette();
    if (current === "") return null;
    return state.paletteOptions().find((opt) => opt.value === current)?.label ?? titleCase(current);
  };
  const hasFacets = (): boolean => state.paletteOptions().length > 0 || state.spacings.length > 0;

  return (
    <div
      class={cx(
        ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2] }),
        props.class ?? "",
      )}
    >
      <Show
        when={hasFacets()}
        fallback={
          <theme-picker-basic
            id={id()}
            prop:value={state.theme()}
            prop:themes={[...state.names]}
            prop:syncDocument={false}
            on:value-change={(event: CustomEvent<{ value: string }>) => {
              state.setTheme(event.detail.value);
            }}
          />
        }
      >
        <span ref={(el: HTMLElement) => setPanel(el)} class={ui({ display: "contents" })}>
          <button
            type="button"
            {...triggerProps()}
            aria-label="Appearance settings"
            class={cx(
              button({ tone: "subtle", size: "sm" }),
              ui({
                height: tokens.height.control_sm,
                paddingBlock: 0,
                paddingInline: tokens.spacing[3],
                whiteSpace: "nowrap",
              }),
            )}
          >
            <span
              class={ui({ display: "inline-flex", alignItems: "center", gap: tokens.spacing[1] })}
              aria-hidden="true"
            >
              <span
                class={ui({
                  height: tokens.spacing[2],
                  width: tokens.spacing[2],
                  flexShrink: 0,
                  borderRadius: tokens.radius.full,
                  borderWidth: tokens.border.width,
                  borderStyle: "solid",
                  borderColor: tokens.color.border,
                  backgroundColor: tokens.color.surface,
                })}
              />
              <span
                class={ui({
                  height: tokens.spacing[2],
                  width: tokens.spacing[2],
                  flexShrink: 0,
                  borderRadius: tokens.radius.full,
                  backgroundColor: tokens.color.primary,
                })}
              />
              <span
                class={ui({
                  height: tokens.spacing[2],
                  width: tokens.spacing[2],
                  flexShrink: 0,
                  borderRadius: tokens.radius.full,
                  backgroundColor: tokens.color.accent,
                })}
              />
            </span>
            <span>{titleCase(state.theme())}</span>
            <Show when={activePaletteLabel()}>
              {(palLabel) => (
                <span
                  class={ui({
                    display: { base: "none", sm: "inline" },
                    textStyle: "caption",
                    color: tokens.color.text_muted,
                  })}
                >
                  · {palLabel()}
                </span>
              )}
            </Show>
            <span
              class={cx(
                icon("chevron-down", { size: "sm" }),
                ui({
                  display: "inline-block",
                  verticalAlign: em(-0.125),
                  fontSize: tokens.icon.sm,
                  flexShrink: 0,
                  color: tokens.color.text_muted,
                }),
              )}
              aria-hidden="true"
            />
          </button>
          <popover
            {...contentProps()}
            class={cx(
              ui({
                positionArea: "bottom span-left",
                margin: 0,
                marginBlockStart: tokens.spacing[2],
                width: min(rem(21), sub(vw(100), rem(2))),
                borderRadius: tokens.radius.lg,
                borderWidth: tokens.border.width,
                borderStyle: "solid",
                borderColor: tokens.color.border,
                backgroundColor: tokens.color.surface_raised,
                padding: tokens.spacing[3],
                boxShadow: tokens.shadow.lg,
              }),
            )}
          >
            <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[3] })}>
              <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[1] })}>
                <span
                  class={ui({ textStyle: "caption-emphasized", color: tokens.color.text_muted })}
                >
                  Design language
                </span>
                <div
                  role="listbox"
                  aria-label="Design Language"
                  class={ui({ display: "grid", gridTemplateColumns: 2, gap: tokens.spacing[1] })}
                >
                  <For each={state.names}>
                    {(name) => {
                      const active = () => state.theme() === name;
                      return (
                        <button
                          type="button"
                          role="option"
                          aria-selected={active()}
                          onClick={() => state.setTheme(name)}
                          class={cx(
                            ui({
                              display: "flex",
                              height: tokens.spacing[8],
                              alignItems: "center",
                              gap: tokens.spacing[2],
                              borderRadius: tokens.radius.md,
                              borderWidth: tokens.border.width,
                              borderStyle: "solid",
                              paddingInline: tokens.spacing[2],
                              textAlign: "left",
                              textStyle: "label",
                              transitionProperty: "colors",
                            }),
                            active()
                              ? ui({
                                  borderColor: tokens.color.primary,
                                  backgroundColor: tokens.color.primary,
                                  color: tokens.color.on_primary,
                                })
                              : ui({
                                  backgroundColor: mix(tokens.color.surface, "transparent", 60),
                                  states: {
                                    hover: {
                                      borderColor: tokens.color.border_strong,
                                      backgroundColor: tokens.color.surface,
                                    },
                                  },
                                }),
                          )}
                        >
                          <span
                            data-swatch-theme={name}
                            class={ui({
                              display: "inline-flex",
                              flexShrink: 0,
                              alignItems: "center",
                              gap: tokens.spacing[1],
                            })}
                            aria-hidden="true"
                          >
                            <span
                              class={ui({
                                height: tokens.spacing[2],
                                width: tokens.spacing[2],
                                borderRadius: tokens.radius.full,
                                borderWidth: tokens.border.width,
                                borderStyle: "solid",
                                borderColor: tokens.color.border,
                                backgroundColor: tokens.color.surface,
                              })}
                            />
                            <span
                              class={cx(
                                ui({
                                  height: tokens.spacing[2],
                                  width: tokens.spacing[2],
                                  borderRadius: tokens.radius.full,
                                }),
                                active()
                                  ? ui({ backgroundColor: tokens.color.on_primary })
                                  : ui({ backgroundColor: tokens.color.primary }),
                              )}
                            />
                          </span>
                          <span
                            class={ui({
                              minWidth: 0,
                              flex: 1,
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              whiteSpace: "nowrap",
                            })}
                          >
                            {titleCase(name)}
                          </span>
                        </button>
                      );
                    }}
                  </For>
                </div>
              </div>

              <Show when={state.paletteOptions().length > 0}>
                <div
                  class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[1] })}
                >
                  <span
                    class={ui({ textStyle: "caption-emphasized", color: tokens.color.text_muted })}
                  >
                    Palette
                  </span>
                  <div
                    role="listbox"
                    aria-label="Palette"
                    class={ui({ display: "grid", gridTemplateColumns: 3, gap: tokens.spacing[1] })}
                  >
                    <For each={state.paletteOptions()}>
                      {(option) => {
                        const active = () => state.palette() === option.value;
                        return (
                          <button
                            type="button"
                            role="option"
                            aria-selected={active()}
                            onClick={() => state.setPalette(option.value)}
                            class={cx(
                              ui({
                                display: "flex",
                                height: tokens.spacing[7],
                                alignItems: "center",
                                justifyContent: "center",
                                gap: tokens.spacing[1],
                                borderRadius: tokens.radius.md,
                                borderWidth: tokens.border.width,
                                borderStyle: "solid",
                                paddingInline: tokens.spacing[2],
                                textStyle: "caption-emphasized",
                                transitionProperty: "colors",
                              }),
                              active()
                                ? ui({
                                    borderColor: tokens.color.primary,
                                    backgroundColor: tokens.color.primary,
                                    color: tokens.color.on_primary,
                                  })
                                : ui({
                                    backgroundColor: mix(tokens.color.surface, "transparent", 60),
                                    color: tokens.color.text_muted,
                                    states: {
                                      hover: {
                                        borderColor: tokens.color.border_strong,
                                        backgroundColor: tokens.color.surface,
                                      },
                                    },
                                  }),
                            )}
                          >
                            <span
                              data-swatch-theme={option.value === "" ? state.theme() : undefined}
                              data-swatch-palette={option.value === "" ? undefined : option.value}
                              class={ui({
                                display: "inline-flex",
                                flexShrink: 0,
                                alignItems: "center",
                              })}
                              aria-hidden="true"
                            >
                              <span
                                class={cx(
                                  ui({
                                    height: tokens.spacing[2],
                                    width: tokens.spacing[2],
                                    borderRadius: tokens.radius.full,
                                  }),
                                  active()
                                    ? ui({ backgroundColor: tokens.color.on_primary })
                                    : ui({ backgroundColor: tokens.color.primary }),
                                )}
                              />
                            </span>
                            <span
                              class={ui({
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                                whiteSpace: "nowrap",
                              })}
                            >
                              {option.label}
                            </span>
                          </button>
                        );
                      }}
                    </For>
                  </div>
                </div>
              </Show>

              <Show when={state.spacings.length > 0}>
                <div
                  class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[1] })}
                >
                  <span
                    class={ui({ textStyle: "caption-emphasized", color: tokens.color.text_muted })}
                  >
                    Density
                  </span>
                  <div
                    role="listbox"
                    aria-label="Density"
                    class={ui({
                      display: "grid",
                      gridTemplateColumns: 3,
                      gap: tokens.spacing[1],
                      borderRadius: tokens.radius.md,
                      borderWidth: tokens.border.width,
                      borderStyle: "solid",
                      borderColor: tokens.color.border,
                      backgroundColor: tokens.color.surface,
                      padding: tokens.spacing[1],
                    })}
                  >
                    <For
                      each={[
                        { value: "compact", label: "Compact" },
                        { value: "", label: "Default" },
                        { value: "spacious", label: "Spacious" },
                      ].filter((opt) => opt.value === "" || state.spacings.includes(opt.value))}
                    >
                      {(option) => {
                        const active = () => state.spacing() === option.value;
                        return (
                          <button
                            type="button"
                            role="option"
                            aria-selected={active()}
                            onClick={() => state.setSpacing(option.value)}
                            class={cx(
                              ui({
                                display: "flex",
                                height: tokens.spacing[6],
                                alignItems: "center",
                                justifyContent: "center",
                                borderRadius: tokens.radius.sm,
                                paddingInline: tokens.spacing[2],
                                textStyle: "caption",
                                transitionProperty: "colors",
                              }),
                              active()
                                ? ui({
                                    backgroundColor: tokens.color.primary,
                                    color: tokens.color.on_primary,
                                  })
                                : ui({
                                    color: tokens.color.text_muted,
                                    states: {
                                      hover: { backgroundColor: tokens.color.surface_raised },
                                    },
                                  }),
                            )}
                          >
                            {option.label}
                          </button>
                        );
                      }}
                    </For>
                  </div>
                </div>
              </Show>
            </div>
          </popover>
        </span>
      </Show>
      <ModeToggle state={state} id={props.id === undefined ? undefined : `${props.id}-mode`} />
    </div>
  );
}
