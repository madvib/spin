import { createEffect, Show } from "solid-js";
import { colorPicker } from "@spinjs/runtime/color-picker";
import { toHex } from "@spinjs/theme";
import { inset, pct, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "studio-ui/tokens";
export function ColorField(props: {
  value: string;
  onCommit: (value: string) => boolean;
  /** Picker only, no spelling row: the caller owns every sibling. */
  bare?: boolean;
  id?: string;
  label?: string;
}) {
  let pickerEl: HTMLElementTagNameMap["studio-color-picker"] | undefined;
  // The hidden input's property holds the last keystroke; an undo moves
  // the document without touching it, so an effect re-syncs it.
  function Trigger(props2: { current: string }) {
    let hidden: HTMLInputElement | undefined;
    createEffect(() => {
      const next = props2.current;
      if (hidden !== undefined && hidden.value !== next) hidden.value = next;
    });
    return (
      <>
        <studio-color-picker
          ref={(el) => {
            pickerEl = el;
          }}
          prop:value={props2.current}
          prop:format="hex"
          on:value-change-end={(event: CustomEvent<{ value: string }>) => {
            const ok = props.onCommit(event.detail.value);
            if (!ok) pickerEl?.setValue(props2.current);
          }}
        />
        <Show when={props.id !== undefined || props.label !== undefined}>
          <input
            type="color"
            id={props.id}
            aria-label={props.label}
            value={props2.current}
            ref={(el) => {
              hidden = el as HTMLInputElement;
            }}
            tabIndex={-1}
            class={ui({
              position: "absolute",
              width: 1,
              height: 1,
              overflow: "hidden",
              whiteSpace: "nowrap",
              clipPath: inset(pct(50)),
            })}
            onChange={(e) => {
              const ok = props.onCommit(e.currentTarget.value);
              if (!ok) e.currentTarget.value = props2.current;
            }}
          />
        </Show>
      </>
    );
  }
  const noPicker = (
    <span class={ui({ textStyle: "caption", opacity: 0.8 })}>
      No picker for this spelling
    </span>
  );
  // Hex string, not boolean: Show passes `when` to children, and `true`
  // String()-ed into a colour input renders black.
  function Spelling() {
    return (
      <Show when={toHex(props.value)} fallback={noPicker}>
        {(current) => <Trigger current={String(current())} />}
      </Show>
    );
  }
  return (
    <Show when={props.bare} fallback={<Spelling />}>
      <div
        class={ui({
          display: "flex",
          alignItems: "center",
          gap: tokens.spacing[2],
        })}
      >
        <Spelling />
      </div>
    </Show>
  );
}

export default ColorField;
