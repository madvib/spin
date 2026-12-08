/**
 * Interactive specimen card paired with syntax-highlighted source and optional
 * Playground handoff, driven by the `<docs-view-tabs>` Spin component.
 */
import { A } from "@solidjs/router";
import { createSignal, Show } from "solid-js";
import type { JSX } from "solid-js";
import { CodeFrame } from "./code-frame.tsx";
import { rem, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";

export function SplitExample(props: {
  readonly title: string;
  readonly description?: string;
  readonly code: string;
  readonly lang?: string;
  readonly playgroundExample?: string;
  readonly children: JSX.Element;
}): JSX.Element {
  const [view, setView] = createSignal<"preview" | "code">("preview");

  return (
    <div
      class={ui({
        overflow: "hidden",
        borderRadius: tokens.radius.lg,
        borderWidth: tokens.border.width,
        borderStyle: "solid",
        borderColor: tokens.color.border,
        backgroundColor: tokens.color.surface,
        boxShadow: tokens.shadow.sm,
      })}
    >
      <div
        class={ui({
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "between",
          gap: tokens.spacing[2],
          borderBottomWidth: tokens.border.width,
          borderStyle: "solid",
          borderColor: tokens.color.border,
          backgroundColor: tokens.color.surface_raised,
          paddingInline: tokens.spacing[4],
          paddingBlock: tokens.spacing[2],
        })}
      >
        <div class={ui({ display: "flex", flexDirection: "column" })}>
          <span class={ui({ textStyle: "code" })}>{props.title}</span>
          <Show when={props.description}>
            <span class={ui({ textStyle: "caption", color: tokens.color.text_muted })}>
              {props.description}
            </span>
          </Show>
        </div>
        <div class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2] })}>
          <Show when={props.playgroundExample}>
            {(ex) => (
              <A
                href={`/playground?example=${ex()}`}
                class={ui({
                  color: tokens.color.primary,
                  textDecorationLine: "none",
                  states: { hover: { textDecorationLine: "underline" } },
                })}
              >
                Open in Playground →
              </A>
            )}
          </Show>
          <docs-view-tabs
            prop:value={view()}
            on:value-change={(event: CustomEvent<{ value: string }>) => {
              setView(event.detail.value === "code" ? "code" : "preview");
            }}
          />
        </div>
      </div>
      <Show
        when={view() === "preview"}
        fallback={
          <CodeFrame
            code={props.code}
            lang={props.lang ?? "html"}
            class={ui({
              borderRadius: 0,
              borderWidth: 0,
              borderStyle: "solid",
              borderColor: tokens.color.border,
              boxShadow: "none",
            })}
          />
        }
      >
        <div
          class={ui({
            display: "flex",
            minHeight: rem(7),
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: tokens.color.surface,
            padding: tokens.spacing[6],
          })}
        >
          {props.children}
        </div>
      </Show>
    </div>
  );
}
