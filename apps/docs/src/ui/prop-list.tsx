/**
 * Structured property / command / option cards that replace dense multi-column
 * log-dump tables on reference and guide pages.
 */
import { For, Show } from "solid-js";
import type { JSX } from "solid-js";
import { cx, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";

export interface PropEntry {
  readonly name: string;
  readonly badge?: string;
  readonly defaultValue?: string;
  readonly required?: boolean;
  readonly description: JSX.Element | string;
  readonly detail?: JSX.Element | string;
}

export function PropList(props: {
  readonly items: readonly PropEntry[];
  readonly class?: string;
}): JSX.Element {
  return (
    <div
      class={cx(
        ui({
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
          borderRadius: tokens.radius.lg,
          borderWidth: tokens.border.width,
          borderStyle: "solid",
          borderColor: tokens.color.border,
          backgroundColor: tokens.color.surface,
        }),
        props.class ?? "",
      )}
    >
      <For each={props.items}>
        {(item, index) => (
          <div
            class={
              index() === 0
                ? ui({
                    display: "flex",
                    flexDirection: "column",
                    gap: tokens.spacing[2],
                    padding: tokens.spacing[4],
                    borderTopWidth: 0,
                    transitionProperty: "colors",
                    transitionDuration: tokens.motion.duration.fast,
                    states: { hover: { backgroundColor: tokens.color.surface_raised } },
                  })
                : ui({
                    display: "flex",
                    flexDirection: "column",
                    gap: tokens.spacing[2],
                    padding: tokens.spacing[4],
                    borderTopWidth: tokens.border.width,
                    borderTopStyle: "solid",
                    borderColor: tokens.color.border,
                    transitionProperty: "colors",
                    transitionDuration: tokens.motion.duration.fast,
                    states: { hover: { backgroundColor: tokens.color.surface_raised } },
                  })
            }
          >
            <div
              class={ui({
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "between",
                gap: tokens.spacing[2],
              })}
            >
              <div
                class={ui({
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  gap: tokens.spacing[2],
                })}
              >
                <code class={ui({ textStyle: "code" })}>{item.name}</code>
                <Show when={item.badge}>
                  {(badge) => (
                    <span
                      class={ui({
                        borderRadius: tokens.radius.sm,
                        borderWidth: tokens.border.width,
                        borderStyle: "solid",
                        borderColor: tokens.color.border,
                        backgroundColor: tokens.color.surface,
                        paddingInline: tokens.spacing[2],
                        paddingBlock: tokens.spacing[1],
                        textStyle: "caption",
                        color: tokens.color.text_muted,
                      })}
                    >
                      {badge()}
                    </span>
                  )}
                </Show>
                <Show when={item.required}>
                  <span
                    class={ui({
                      textStyle: "caption-emphasized",
                      color: tokens.color.semantic.warning,
                    })}
                  >
                    required
                  </span>
                </Show>
              </div>
              <Show when={item.defaultValue}>
                {(def) => (
                  <span class={ui({ textStyle: "code", color: tokens.color.text_muted })}>
                    default: <code class={ui({ textStyle: "code" })}>{def()}</code>
                  </span>
                )}
              </Show>
            </div>
            <div class={ui({ textStyle: "body", color: tokens.color.text_muted })}>
              {item.description}
            </div>
            <Show when={item.detail}>
              {(detail) => (
                <div
                  class={ui({
                    paddingTop: tokens.spacing[1],
                    textStyle: "code",
                    color: tokens.color.text_muted,
                  })}
                >
                  {detail()}
                </div>
              )}
            </Show>
          </div>
        )}
      </For>
    </div>
  );
}
