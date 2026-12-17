import { createEffect, createMemo, createSignal, For, Show } from "solid-js";
import { cx, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "studio-ui/tokens";
import { icon } from "studio-ui/icons";
import { button, field, range } from "studio-ui/primitives";
import "spin/components/color-picker-inline.spin";
import { caption, mono, quiet, row, spread, stack } from "./chrome.ts";
import { valueError, type TokenDetails } from "@spinjs/spinnaret/workbench/contract";
import type { Preview } from "./token-session.ts";

export function Chip(props: { color: string }) {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      aria-hidden="true"
      class={ui({ flexShrink: 0 })}
    >
      <rect
        x="1"
        y="1"
        width="22"
        height="22"
        rx="6"
        fill={props.color}
        stroke="currentColor"
        stroke-opacity="0.35"
      />
    </svg>
  );
}

const submit = button({ tone: "subtle", size: "sm" });
const input = cx(field(), mono, ui({ minWidth: 0, flex: 1 }));

function Amount(props: {
  duration: boolean;
  current: string;
  apply: (value: string) => void;
  clear: () => void;
}) {
  const [amount, setAmount] = createSignal("");
  const [unit, setUnit] = createSignal("");
  const units = props.duration ? ["ms", "s"] : ["px", "rem", "em", "%"];
  const step = () =>
    unit() === "ms" ? 10 : unit() === "s" ? 0.01 : unit().endsWith("em") ? 0.125 : 1;
  const maximum = () =>
    Math.max(step() * 100, Math.ceil((parseFloat(props.current) || 0) / step()) * step());
  function sync() {
    const parsed = /^(-?[\d.]+)([a-z%]+)?$/.exec(props.current);
    setAmount(parsed?.[1] ?? "");
    setUnit(parsed?.[2] ?? units[0]!);
  }
  createEffect(sync);
  const apply = () => props.apply(amount() + unit());
  return (
    <div class={stack}>
      <input
        type="range"
        aria-label={props.duration ? "Duration" : "Length"}
        aria-valuetext={amount() + unit()}
        class={cx(range({}), ui({ width: "full" }))}
        min={props.current.startsWith("-") ? -maximum() : 0}
        step={step()}
        max={maximum()}
        value={amount()}
        on:input={(event) => {
          props.clear();
          setAmount(event.currentTarget.value);
        }}
        on:change={apply}
      />
      <div class={row}>
        <input
          type="number"
          aria-label="Token amount"
          class={input}
          min={props.duration ? 0 : undefined}
          step="any"
          value={amount()}
          on:input={(event) => {
            props.clear();
            setAmount(event.currentTarget.value);
          }}
          on:keydown={(event) => {
            if (event.key === "Enter") apply();
            if (event.key === "Escape") {
              event.preventDefault();
              props.clear();
              sync();
            }
          }}
        />
        <select
          aria-label="Token unit"
          class={cx(field(), ui({ width: tokens.spacing[20] }))}
          value={unit()}
          on:change={(event) => {
            props.clear();
            setUnit(event.currentTarget.value);
          }}
        >
          <For each={units}>{(suffix) => <option value={suffix}>{suffix}</option>}</For>
        </select>
        <button type="button" class={submit} on:click={apply}>
          Preview
        </button>
      </div>
    </div>
  );
}

function Text(props: {
  kind: "fontFamily" | "fontWeight" | "number";
  current: string;
  apply: (value: string) => void;
  clear: () => void;
}) {
  const [text, setText] = createSignal("");
  createEffect(() => setText(props.current));
  return (
    <div class={row}>
      <input
        type={props.kind === "fontFamily" ? "text" : "number"}
        step={props.kind === "fontWeight" ? 100 : "any"}
        aria-label="Token value"
        class={input}
        value={text()}
        on:input={(event) => {
          props.clear();
          setText(event.currentTarget.value);
        }}
        on:keydown={(event) => {
          if (event.key === "Enter") props.apply(text().trim());
          if (event.key === "Escape") {
            event.preventDefault();
            props.clear();
            setText(props.current);
          }
        }}
      />
      <button type="button" class={submit} on:click={() => props.apply(text().trim())}>
        Preview
      </button>
    </div>
  );
}

function Colors(props: {
  details: TokenDetails;
  current: string;
  apply: (value: string) => void;
  clear: () => void;
}) {
  const [mode, setMode] = createSignal<"picker" | "hex">();
  const [text, setText] = createSignal("");
  const current = createMemo(() =>
    /^#[\da-f]{3,4}$/i.test(props.current)
      ? props.current.replace(/[a-f\d]/gi, "$&$&")
      : props.current,
  );
  createEffect(() => setText(current()));
  function show(next: "picker" | "hex") {
    props.clear();
    setText(current());
    setMode(mode() === next ? undefined : next);
  }
  return (
    <div class={stack}>
      <div class={spread}>
        <div class={cx(row, ui({ flexWrap: "wrap" }))} role="group" aria-label="Theme colors">
          <For each={props.details.swatches}>
            {({ token, value }) => (
              <button
                type="button"
                class={button({ tone: "bare", size: "xs" })}
                title={`${token} · ${value}`}
                aria-label={`Preview ${token}`}
                aria-pressed={current().toLowerCase() === value.toLowerCase()}
                on:click={() => props.apply(value)}
              >
                <Chip color={value} />
              </button>
            )}
          </For>
        </div>
        <div class={row}>
          <button
            type="button"
            class={quiet}
            aria-label="Choose custom color"
            title="Choose custom color"
            aria-expanded={mode() === "picker"}
            on:click={() => show("picker")}
          >
            <span class={icon("pipette", { size: "md" })} />
          </button>
          <button
            type="button"
            class={quiet}
            aria-label="Enter hex color"
            title="Enter hex color"
            aria-expanded={mode() === "hex"}
            on:click={() => show("hex")}
          >
            <span class={icon("code", { size: "md" })} />
          </button>
        </div>
      </div>
      <Show when={mode() === "picker"}>
        <studio-color-picker-inline
          data-drag-control=""
          prop:value={current()}
          prop:format="hex"
          prop:inline={true}
          on:value-change-end={(event: CustomEvent<{ value: string }>) =>
            props.apply(event.detail.value)
          }
        >
          <span slot="label" class={caption}>
            Custom color
          </span>
        </studio-color-picker-inline>
      </Show>
      <Show when={mode() === "hex"}>
        <div class={row}>
          <input
            type="text"
            spellcheck={false}
            aria-label="Token value"
            class={input}
            value={text()}
            on:input={(event) => {
              props.clear();
              setText(event.currentTarget.value);
            }}
            on:keydown={(event) => {
              if (event.key === "Enter") props.apply(text().trim());
              if (event.key === "Escape") {
                event.preventDefault();
                props.clear();
                setText(current());
              }
            }}
          />
          <button type="button" class={submit} on:click={() => props.apply(text().trim())}>
            Preview
          </button>
        </div>
      </Show>
    </div>
  );
}

export function TokenEditor(props: {
  details: TokenDetails;
  preview: Preview;
  address: string;
  observed: string;
}) {
  const editor = () => props.details.editor;
  const [error, setError] = createSignal<string>();
  const current = createMemo(() => props.observed);
  const clear = () => setError(undefined);
  createEffect(() => {
    current();
    clear();
  });
  function apply(value: string) {
    const problem = valueError(editor(), value);
    setError(problem);
    if (!problem && value !== current()) props.preview.edit(props.address, value);
  }
  return (
    <>
      <Show when={editor() === "color"}>
        <Colors details={props.details} current={current()} apply={apply} clear={clear} />
      </Show>
      <Show when={editor() === "dimension" || editor() === "duration"}>
        <Amount
          duration={editor() === "duration"}
          current={current()}
          apply={apply}
          clear={clear}
        />
      </Show>
      <Show when={["fontFamily", "fontWeight", "number"].includes(editor())}>
        <Text
          kind={editor() as "fontFamily" | "fontWeight" | "number"}
          current={current()}
          apply={apply}
          clear={clear}
        />
      </Show>
      <Show when={editor() === "readonly"}>
        <span class={caption}>Read only · {props.details.type}</span>
      </Show>
      <Show when={error()}>
        <span role="alert" class={caption}>
          {error()}
        </span>
      </Show>
    </>
  );
}
