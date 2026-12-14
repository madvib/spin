/** Specimen card with preview/code tabs (`<docs-view-tabs>`) and optional Playground handoff. */
import { A } from "@solidjs/router";
import { createSignal, Show } from "solid-js";
import type { JSX } from "solid-js";
import { CodeFrame } from "./code-frame.tsx";
import { rem, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "minimal-ui/tokens";

const CARD_CLASS = ui({
  overflow: "hidden",
  borderRadius: tokens.radius.lg,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
  backgroundColor: tokens.color.surface,
  boxShadow: tokens.shadow.sm,
});
const HEADER_CLASS = ui({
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
});
const TITLE_BLOCK_CLASS = ui({ display: "flex", flexDirection: "column" });
const TITLE_CLASS = ui({ textStyle: "code" });
const DESCRIPTION_CLASS = ui({ textStyle: "caption", color: tokens.color.text_muted });
const ACTIONS_CLASS = ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2] });
const PLAYGROUND_LINK_CLASS = ui({
  color: tokens.color.primary,
  textDecorationLine: "none",
  states: { hover: { textDecorationLine: "underline" } },
});
const FLUSH_CODE_CLASS = ui({
  borderRadius: 0,
  borderWidth: 0,
  borderStyle: "solid",
  borderColor: tokens.color.border,
  boxShadow: "none",
});
const PREVIEW_CLASS = ui({
  display: "flex",
  minHeight: rem(7),
  flexDirection: "column",
  alignItems: "center",
  justifyContent: "center",
  backgroundColor: tokens.color.surface,
  padding: tokens.spacing[6],
});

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
    <div class={CARD_CLASS}>
      <div class={HEADER_CLASS}>
        <div class={TITLE_BLOCK_CLASS}>
          <span class={TITLE_CLASS}>{props.title}</span>
          <Show when={props.description}>
            <span class={DESCRIPTION_CLASS}>{props.description}</span>
          </Show>
        </div>
        <div class={ACTIONS_CLASS}>
          <Show when={props.playgroundExample}>
            {(ex) => (
              <A href={`/playground?example=${ex()}`} class={PLAYGROUND_LINK_CLASS}>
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
            class={FLUSH_CODE_CLASS}
          />
        }
      >
        <div class={PREVIEW_CLASS}>
          {props.children}
        </div>
      </Show>
    </div>
  );
}
