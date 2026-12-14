/** Property / command / option cards for reference and guide pages. */
import { For, Show } from "solid-js";
import type { JSX } from "solid-js";
import { cx, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "minimal-ui/tokens";

const LIST_CLASS = ui({
  display: "flex",
  flexDirection: "column",
  overflow: "hidden",
  borderRadius: tokens.radius.lg,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
  backgroundColor: tokens.color.surface,
});
const ROW_CLASS = ui({
  display: "flex",
  flexDirection: "column",
  gap: tokens.spacing[2],
  padding: tokens.spacing[4],
  transitionProperty: "colors",
  transitionDuration: tokens.motion.duration.fast,
  states: { hover: { backgroundColor: tokens.color.surface_raised } },
});
const ROW_DIVIDER_CLASS = ui({
  borderTopWidth: tokens.border.width,
  borderTopStyle: "solid",
  borderColor: tokens.color.border,
});
const ROW_HEADER_CLASS = ui({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  justifyContent: "between",
  gap: tokens.spacing[2],
});
const NAME_ROW_CLASS = ui({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: tokens.spacing[2],
});
const CODE_CLASS = ui({ textStyle: "code" });
const BADGE_CLASS = ui({
  borderRadius: tokens.radius.sm,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
  backgroundColor: tokens.color.surface,
  paddingInline: tokens.spacing[2],
  paddingBlock: tokens.spacing[1],
  textStyle: "caption",
  color: tokens.color.text_muted,
});
const REQUIRED_CLASS = ui({
  textStyle: "caption-emphasized",
  color: tokens.color.semantic.warning,
});
const DEFAULT_CLASS = ui({ textStyle: "code", color: tokens.color.text_muted });
const DESCRIPTION_CLASS = ui({ textStyle: "body", color: tokens.color.text_muted });
const DETAIL_CLASS = ui({
  paddingTop: tokens.spacing[1],
  textStyle: "code",
  color: tokens.color.text_muted,
});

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
    <div class={cx(LIST_CLASS, props.class ?? "")}>
      <For each={props.items}>
        {(item, index) => (
          <div class={index() === 0 ? ROW_CLASS : cx(ROW_CLASS, ROW_DIVIDER_CLASS)}>
            <div class={ROW_HEADER_CLASS}>
              <div class={NAME_ROW_CLASS}>
                <code class={CODE_CLASS}>{item.name}</code>
                <Show when={item.badge}>
                  {(badge) => <span class={BADGE_CLASS}>{badge()}</span>}
                </Show>
                <Show when={item.required}>
                  <span class={REQUIRED_CLASS}>required</span>
                </Show>
              </div>
              <Show when={item.defaultValue}>
                {(def) => (
                  <span class={DEFAULT_CLASS}>
                    default: <code class={CODE_CLASS}>{def()}</code>
                  </span>
                )}
              </Show>
            </div>
            <div class={DESCRIPTION_CLASS}>{item.description}</div>
            <Show when={item.detail}>
              {(detail) => <div class={DETAIL_CLASS}>{detail()}</div>}
            </Show>
          </div>
        )}
      </For>
    </div>
  );
}
