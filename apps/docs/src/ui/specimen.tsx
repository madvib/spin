/** Example card: preview above, markup below (`mode="both"` shows markup without a toggle). */
import { createSignal, Show } from "solid-js";
import type { JSX } from "solid-js";
import { CodeFrame } from "./code-frame.tsx";
import { cx, ui } from "@spinjs/spinnaret/runtime";
import { button } from "minimal-ui/primitives";
import { tokens } from "minimal-ui/tokens";

const CARD_CLASS = ui({
  width: "full",
  minWidth: 0,
  maxWidth: "full",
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
const TITLE_BLOCK_CLASS = ui({ display: "flex", minWidth: 0, flexDirection: "column" });
const TITLE_CLASS = ui({ textStyle: "code" });
const DESCRIPTION_CLASS = ui({ textStyle: "caption" });
const CONTROLS_CLASS = ui({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: tokens.spacing[2],
});
const TOGGLE_ON_CLASS = cx(button({ tone: "primary", size: "sm" }), ui({ textStyle: "code" }));
const TOGGLE_OFF_CLASS = cx(button({ size: "sm" }), ui({ textStyle: "code" }));
const PREVIEW_CLASS = ui({
  display: "flex",
  flexDirection: "column",
  alignItems: "stretch",
  justifyContent: "center",
  minHeight: tokens.spacing[24],
  padding: tokens.spacing[4],
  backgroundColor: tokens.color.surface,
});
const FLUSH_CODE_CLASS = ui({
  borderRadius: 0,
  borderInlineWidth: 0,
  borderBottomWidth: 0,
  borderStyle: "solid",
  borderColor: tokens.color.border,
  boxShadow: "none",
});

export function Specimen(props: {
  readonly title: string;
  readonly description?: string;
  readonly code: string;
  readonly lang?: "html" | "json" | "ts" | "bash" | "md";
  readonly preview: JSX.Element;
  readonly previewClass?: string;
  readonly controls?: JSX.Element;
  readonly mode?: "toggle" | "both";
}): JSX.Element {
  const [showCode, setShowCode] = createSignal(props.mode === "both");
  const both = () => props.mode === "both";

  return (
    <div class={CARD_CLASS}>
      <div class={HEADER_CLASS}>
        <div class={TITLE_BLOCK_CLASS}>
          <span class={TITLE_CLASS}>{props.title}</span>
          <Show when={props.description}>
            <small class={DESCRIPTION_CLASS}>{props.description}</small>
          </Show>
        </div>
        <div class={CONTROLS_CLASS}>
          {props.controls}
          <Show when={!both()}>
            <button
              type="button"
              class={showCode() ? TOGGLE_ON_CLASS : TOGGLE_OFF_CLASS}
              aria-pressed={showCode()}
              onClick={() => setShowCode((open) => !open)}
            >
              {showCode() ? "Hide markup" : "Show markup"}
            </button>
          </Show>
        </div>
      </div>
      <div class={cx(PREVIEW_CLASS, props.previewClass)}>
        {props.preview}
      </div>
      <Show when={showCode()}>
        <CodeFrame
          code={props.code}
          lang={props.lang ?? "html"}
          title={props.lang === "ts" ? "TypeScript" : `${props.title} markup`}
          class={FLUSH_CODE_CLASS}
        />
      </Show>
    </div>
  );
}
