import { createMemo, Show } from "solid-js";
import type { TokenRow } from "../../lib/tokens";
import { tokenStatus } from "../../lib/live-edit.ts";
import {
  activeBrand,
  activeMode,
  activeName,
  refusalFor,
  registry,
  themeText,
} from "../../lib/store.ts";
import { layersOf, leafOrigin, originFile, originLabel } from "../../lib/origin.ts";
import ValueInput from "./ValueInput.tsx";
import { cx, ui, v } from "@spinjs/spinnaret/runtime";
import { tokens } from "studio-ui/tokens";

const BADGE = ui({
  borderRadius: tokens.radius.sm,
  backgroundColor: tokens.color.surface_sunken,
  paddingInline: tokens.spacing[1],
  paddingBlock: 0,
});
const SWATCH = ui({
  height: tokens.spacing[8],
  width: tokens.spacing[16],
  flexShrink: 0,
  borderRadius: tokens.radius.sm,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
  backgroundColor: v("--token-swatch", "transparent"),
});

export default function TokenRow_(props: {
  row: TokenRow;
  /** Applies an edit. Returns false when the theme refused it. */
  onEdit: (path: string[], value: string) => boolean;
  /** Shows the token's own utility at the head of the row. */
  swatch?: boolean;
  /** Every value in the token's group, for the slider's ceiling. */
  group?: readonly string[];
  /** The token's custom property, painted on the preview surface while dragging. */
  variable?: string;
  /** Reports a value this row's control proposes while dragged. */
  onPreview?: (path: string, value: string) => void;
  /** Reports a drag abandoned before it committed. */
  onCancel?: () => void;
  /** Live proposed value when a linked sibling in the group is being dragged. */
  proposed?: string;
}) {
  const id = () => `token-${props.row.path}`;
  const projectText = () => registry()?.find((theme) => theme.name === activeName())?.text;
  const status = createMemo(() =>
    tokenStatus(themeText(), projectText(), props.row.path, activeMode()),
  );
  const layers = createMemo(() => {
    const brand = activeBrand();
    if (brand === undefined) return undefined;
    return layersOf(brand.layers, brand.designLanguage);
  });
  return (
    <>
      <card
        class={ui({
          minHeight: tokens.spacing[12],
          flexDirection: "row",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "between",
          gap: tokens.spacing[4],
          paddingInline: tokens.spacing[3],
          paddingBlock: tokens.spacing[2],
        })}
      >
        <div
          class={ui({
            display: "flex",
            alignItems: "center",
            gap: tokens.spacing[2],
            minWidth: 0,
            flexGrow: 1,
            flexBasis: tokens.spacing[24],
          })}
        >
          <Show when={props.swatch ?? false}>
            <div class={SWATCH} style={{ "--token-swatch": `var(${props.row.variable})` }} />
          </Show>
          <label
            for={id()}
            class={ui({ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" })}
          >
            {props.row.path}
          </label>
          <Show when={status().aliasOf}>
            {(target) => (
              <span
                class={cx(BADGE, ui({ textStyle: "code", color: tokens.color.text_muted }))}
                title={`Points at ${target()}`}
              >
                → {target()}
              </span>
            )}
          </Show>
          <Show when={activeMode() === "dark" && status().restatedInDark}>
            <span
              class={cx(BADGE, ui({ color: tokens.color.accent }))}
              title="Overridden in dark mode"
            >
              dark
            </span>
          </Show>
          <Show when={status().modified}>
            <span
              class={cx(BADGE, ui({ color: tokens.color.primary }))}
              title="Modified in this session"
            >
              edited
            </span>
          </Show>
          <Show when={layers()}>
            {(held) => {
              const origin = () => leafOrigin(props.row.path.split("."), held());
              return (
                <span
                  class={cx(BADGE, ui({ textStyle: "caption", color: tokens.color.text_muted }))}
                  title={originFile(origin(), props.row.path.split("."), held())}
                >
                  {originLabel(origin())}
                </span>
              );
            }}
          </Show>
        </div>
        <div
          class={ui({
            display: "flex",
            alignItems: "center",
            gap: tokens.spacing[2],
            minWidth: 0,
            flexShrink: 0,
            justifyContent: "end",
          })}
        >
          <ValueInput
            id={id()}
            value={props.row.value}
            type={props.row.type}
            label={props.row.path}
            onCommit={(value) => props.onEdit(props.row.path.split("."), value)}
            group={props.group}
            variable={props.variable ?? props.row.variable}
            onPreview={
              props.onPreview === undefined
                ? undefined
                : (value) => props.onPreview?.(props.row.path, value)
            }
            onCancel={props.onCancel}
            proposed={props.proposed}
          />
        </div>
      </card>
      <Show when={refusalFor(props.row.path)}>
        {(message) => (
          <p class={ui({ color: tokens.color.semantic.error })} role="alert">
            {message()}
          </p>
        )}
      </Show>
    </>
  );
}
