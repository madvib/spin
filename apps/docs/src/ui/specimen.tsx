/**
 * One example, as a reader meets it: the preview above, the markup below.
 *
 * Toggle is the default: the preview shows and the markup opens on request,
 * which keeps long pages scannable where the preview is the point. Pass
 * `mode="both"` for the rare example whose markup a reader must see without
 * asking — the code then renders under the preview with no toggle.
 */
import { createSignal, Show } from "solid-js";
import type { JSX } from "solid-js";
import { CodeFrame } from "./code-frame.tsx";
import { cx, ui } from "@spinjs/spinnaret/runtime";
import { button } from "spin/primitives";
import { tokens } from "spin/tokens";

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
    <div
      class={ui({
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
        <div class={ui({ display: "flex", minWidth: 0, flexDirection: "column" })}>
          <span class={ui({ textStyle: "code" })}>{props.title}</span>
          <Show when={props.description}>
            <small class={ui({ textStyle: "caption" })}>{props.description}</small>
          </Show>
        </div>
        <div
          class={ui({
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            gap: tokens.spacing[2],
          })}
        >
          {props.controls}
          <Show when={!both()}>
            <button
              type="button"
              class={
                showCode()
                  ? cx(button({ tone: "primary", size: "sm" }), ui({ textStyle: "code" }))
                  : cx(button({ size: "sm" }), ui({ textStyle: "code" }))
              }
              aria-pressed={showCode()}
              onClick={() => setShowCode((open) => !open)}
            >
              {showCode() ? "Hide markup" : "Show markup"}
            </button>
          </Show>
        </div>
      </div>
      <div
        class={cx(
          ui({
            display: "flex",
            flexDirection: "column",
            alignItems: "stretch",
            justifyContent: "center",
            minHeight: tokens.spacing[24],
            padding: tokens.spacing[4],
            backgroundColor: tokens.color.surface,
          }),
          props.previewClass,
        )}
      >
        {props.preview}
      </div>
      <Show when={showCode()}>
        <CodeFrame
          code={props.code}
          lang={props.lang ?? "html"}
          title={`${props.title} markup`}
          class={ui({
            borderRadius: 0,
            borderInlineWidth: 0,
            borderBottomWidth: 0,
            borderStyle: "solid",
            borderColor: tokens.color.border,
            boxShadow: "none",
          })}
        />
      </Show>
    </div>
  );
}
