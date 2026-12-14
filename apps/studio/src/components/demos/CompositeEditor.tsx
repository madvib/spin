/**
 * Part editors for composite token values (border, transition, gradient):
 * parse into parts, edit one part, write the whole value back with
 * `formatComposite` so untouched parts keep their spelling.
 */

import {
  createEffect,
  createMemo,
  createSignal,
  For,
  on,
  onCleanup,
  onMount,
  Show,
} from "solid-js";
import type { JSX } from "solid-js";
import { formatComposite, parseComposite } from "../../lib/tokens.ts";
import type { Composite, CompositeLadders, LadderStep } from "../../lib/tokens.ts";
import { refusalFor } from "../../lib/store.ts";
import { tokenPath } from "../../lib/live-edit.ts";
import BorderEditor from "./BorderEditor.tsx";
import TransitionEditor from "./TransitionEditor.tsx";
import GradientEditor from "./GradientEditor.tsx";
import { cx, rem, ui, v, vw } from "@spinjs/spinnaret/runtime";
import { tokens } from "spin/tokens";
import { button } from "spin/primitives";

const TRUNCATED = ui({ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" });
const FIELD = ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[2] });

/** A colour swatch: the value is runtime data, so it arrives via `--swatch`. */
const swatch = (wide: boolean): string =>
  ui({
    display: "block",
    height: tokens.spacing[5],
    width: wide ? tokens.spacing[8] : tokens.spacing[5],
    flexShrink: 0,
    borderRadius: tokens.radius.sm,
    borderWidth: tokens.border.width,
    borderStyle: "solid",
    borderColor: tokens.color.border,
    backgroundColor: v("--swatch", "transparent"),
  });

const row = (selected: boolean): string =>
  cx(
    ui({
      display: "flex",
      minHeight: 0,
      width: "full",
      alignItems: "center",
      justifyContent: "start",
      gap: tokens.spacing[2],
      borderRadius: tokens.radius.md,
      borderWidth: tokens.border.width,
      borderStyle: "solid",
      borderColor: "transparent",
      backgroundColor: "transparent",
      paddingInline: tokens.spacing[2],
      paddingBlock: tokens.spacing[1],
      textAlign: "left",
      textStyle: "body",
      color: tokens.color.text_muted,
      states: { hover: { backgroundColor: tokens.color.surface_sunken } },
    }),
    selected ? ui({ backgroundColor: tokens.color.surface_sunken }) : null,
  );

const PANEL = ui({
  position: "absolute",
  top: "full",
  insetInlineStart: 0,
  zIndex: tokens.z_index.dropdown,
  marginTop: tokens.spacing[1],
  maxWidth: vw(80),
  maxHeight: rem(16),
  overflowY: "auto",
  borderRadius: tokens.radius.md,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  backgroundColor: tokens.color.surface_raised,
  padding: tokens.spacing[1],
  boxShadow: tokens.shadow.lg,
});

/** At most one panel open at a time, across all editors. */
const [openPanel, setOpenPanel] = createSignal<string | undefined>(undefined);

let panelCount = 0;

function Panel(props: {
  /** What the control is called, for the reader and for the pointer. */
  label: string;
  /** The affordance's own face. */
  trigger: JSX.Element;
  /** The rows the panel offers, and the way to close it. */
  children: (close: () => void, isOpen: () => boolean) => JSX.Element;
}) {
  const id = `composite-panel-${panelCount++}`;
  const open = () => openPanel() === id;
  const hide = () => setOpenPanel(undefined);
  // Restore focus to the trigger: focus inside a hidden panel would be lost.
  const dismiss = () => {
    const wasOpen = open();
    hide();
    if (wasOpen) trigger?.focus({ preventScroll: true });
  };
  let root: HTMLDivElement | undefined;
  let trigger: HTMLButtonElement | undefined;
  let panel: HTMLDivElement | undefined;

  function show(): void {
    setOpenPanel(id);
    queueMicrotask(() => {
      panel?.querySelector<HTMLElement>('[role="listbox"]')?.focus();
    });
  }

  onMount(() => {
    const onPointer = (event: MouseEvent) => {
      if (open() && !root?.contains(event.target as Node)) hide();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && open()) dismiss();
    };
    document.addEventListener("click", onPointer, true);
    document.addEventListener("keydown", onKey);
    onCleanup(() => {
      document.removeEventListener("click", onPointer, true);
      document.removeEventListener("keydown", onKey);
    });
  });

  const onTriggerKey = (event: KeyboardEvent) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      show();
      return;
    }
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (open()) dismiss();
      else show();
      return;
    }
    if (event.key === "Escape" && open()) {
      event.preventDefault();
      dismiss();
    }
  };

  const onPanelKey = (event: KeyboardEvent) => {
    if (event.key === "Tab") hide();
  };

  return (
    <div class={ui({ position: "relative", flexShrink: 0 })} ref={root}>
      <button
        ref={trigger}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open()}
        aria-label={props.label}
        title={props.label}
        class={cx(
          button({ tone: "secondary", size: "sm" }),
          ui({
            display: "flex",
            alignItems: "center",
            gap: tokens.spacing[2],
            minWidth: 0,
            states: { hover: { borderColor: tokens.color.primary } },
          }),
        )}
        onClick={() => {
          if (open()) hide();
          else show();
        }}
        onKeyDown={onTriggerKey}
      >
        {props.trigger}
      </button>
      <div
        ref={panel}
        hidden={!open()}
        aria-label={props.label}
        class={PANEL}
        onKeyDown={onPanelKey}
      >
        {props.children(dismiss, open)}
      </div>
    </div>
  );
}

function StepList(props: {
  /** The theme's own steps for the part. */
  steps: readonly LadderStep[];
  /** The value currently in force. */
  value: string;
  /** Called with the picked step's value. */
  onPick: (value: string) => void;
}) {
  return (
    <studio-step-list
      prop:items={props.steps.map((step) => ({
        value: step.value,
        label: step.name,
      }))}
      prop:value={props.value}
      on:value-change={(event: CustomEvent<{ value: readonly string[] }>) => {
        const picked = event.detail.value[0];
        if (picked !== undefined && picked !== props.value) {
          props.onPick(picked);
        }
      }}
    />
  );
}

/** Panel + step list shared by StepPicker and StepField. */
function StepPanel(props: {
  label: string;
  shown: string;
  steps: readonly LadderStep[];
  value: string;
  onPick: (value: string) => void;
}) {
  return (
    <Panel
      label={props.label}
      trigger={<span class={TRUNCATED}>{props.shown}</span>}
    >
      {(close, isOpen) => (
        <StepList
          steps={props.steps}
          value={props.value}
          onPick={(value) => {
            if (!isOpen()) return;
            props.onPick(value);
            close();
          }}
        />
      )}
    </Panel>
  );
}

export function StepPicker(props: {
  /** What the control is called, for the reader and for the pointer. */
  label: string;
  /** The value currently in force. */
  value: string;
  /** The theme's own steps for the group. */
  steps: readonly LadderStep[];
  /** Called with the picked step entry; false when refused. */
  onPick: (step: LadderStep) => boolean | void;
}) {
  const current = createMemo(() => props.steps.find((step) => step.value === props.value));
  const shown = createMemo(() => current()?.name ?? (props.value || "—"));
  return (
    <StepPanel
      label={props.label}
      shown={shown()}
      steps={props.steps}
      value={props.value}
      onPick={(value) => {
        const step = props.steps.find((entry) => entry.value === value);
        if (step !== undefined) props.onPick(step);
      }}
    />
  );
}

export function StepField(props: {
  /** What the part is, in the words an author edits it by. */
  label: string;
  /** The value the composite holds for the part. */
  value: string;
  /** The theme's own steps for the part. */
  steps: readonly LadderStep[];
  /** Called with the step's value when one is picked; false when refused. */
  onPick: (value: string) => boolean;
}) {
  const current = createMemo(() => props.steps.find((step) => step.value === props.value));
  const shown = createMemo(() => current()?.name ?? props.value);
  return (
    <label class={FIELD}>
      {props.label}
      <Show
        when={props.steps.length > 0}
        fallback={
          <input
            type="text"
            class={ui({ width: tokens.spacing[24] })}
            value={props.value}
            onChange={(event) => {
              if (props.onPick(event.currentTarget.value) === false) {
                event.currentTarget.value = props.value;
              }
            }}
          />
        }
      >
        <StepPanel
          label={`${props.label}: ${shown()}`}
          shown={shown()}
          steps={props.steps}
          value={props.value}
          onPick={(value) => props.onPick(value)}
        />
      </Show>
    </label>
  );
}

/** One selectable row in a colour/choice panel. */
function OptionRow(props: { selected: boolean; onPick: () => void; children: JSX.Element }) {
  return (
    <button
      type="button"
      role="option"
      aria-selected={props.selected}
      class={row(props.selected)}
      onClick={props.onPick}
    >
      {props.children}
    </button>
  );
}

export function ColourField(props: {
  label: string;
  value: string;
  /** The theme's own colours — the roles of its palette. */
  steps: readonly LadderStep[];
  /** Called with the colour; false when the document refused it. */
  onPick: (value: string) => boolean;
}) {
  const [draft, setDraft] = createSignal(props.value);
  // Sync from the document value (undo/redo/reset), not from the draft.
  createEffect(
    on(
      () => props.value,
      (value) => setDraft(value),
    ),
  );
  return (
    <label class={FIELD}>
      {props.label}
      <div class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2] })}>
        <Panel
          label={`${props.label}: ${props.value}`}
          trigger={
            <span
              class={swatch(true)}
              style={{ "--swatch": props.value }}
              aria-hidden="true"
            />
          }
        >
          {(close) => (
            <For each={props.steps}>
              {(step) => (
                <OptionRow
                  selected={step.value === props.value}
                  onPick={() => {
                    props.onPick(step.value);
                    close();
                  }}
                >
                  <span
                    class={swatch(false)}
                    style={{ "--swatch": step.value }}
                    aria-hidden="true"
                  />
                  <span class={TRUNCATED}>{step.name}</span>
                </OptionRow>
              )}
            </For>
          )}
        </Panel>
        <input
          type="text"
          class={ui({ width: tokens.spacing[24] })}
          value={draft()}
          onChange={(event) => {
            const next = event.currentTarget.value;
            setDraft(next);
            if (props.onPick(next) === false) setDraft(props.value);
          }}
        />
      </div>
    </label>
  );
}

export function TextField(props: {
  label: string;
  value: string;
  onPick: (value: string) => boolean;
  placeholder?: string;
}) {
  return (
    <label class={FIELD}>
      {props.label}
      <input
        type="text"
        class={ui({ width: tokens.spacing[36] })}
        placeholder={props.placeholder}
        value={props.value}
        onChange={(event) => {
          if (props.onPick(event.currentTarget.value) === false) {
            event.currentTarget.value = props.value;
          }
        }}
      />
    </label>
  );
}

export function ChoiceField(props: {
  label: string;
  value: string;
  /** The values there are to choose from. */
  choices: readonly string[];
  onPick: (value: string) => boolean;
}) {
  const known = createMemo(() => props.choices.includes(props.value));
  return (
    <label class={FIELD}>
      {props.label}
      <Panel
        label={`${props.label}: ${props.value}`}
        trigger={<span class={TRUNCATED}>{props.value || "—"}</span>}
      >
        {(close) => (
          <>
            <Show when={!known()}>
              <OptionRow
                selected={true}
                onPick={() => {
                  props.onPick(props.value);
                  close();
                }}
              >
                <span class={TRUNCATED}>{props.value || "—"}</span>
              </OptionRow>
            </Show>
            <For each={props.choices}>
              {(choice) => (
                <OptionRow
                  selected={choice === props.value}
                  onPick={() => {
                    props.onPick(choice);
                    close();
                  }}
                >
                  <span class={TRUNCATED}>{choice}</span>
                </OptionRow>
              )}
            </For>
          </>
        )}
      </Panel>
    </label>
  );
}

export default function CompositeEditor(props: {
  /** The token's declared type — the composite it is. */
  type: string;
  /** The value the theme holds for it. */
  value: string;
  /** The theme's own ladders, for the parts that have one. */
  ladders: CompositeLadders;
  /** Called with the value to write; false when the theme refused it. */
  onCommit: (value: string) => boolean;
  /** The token's path, so the refusal can be read beside the value. */
  id?: string;
  /** The token's path, named to the control when no label claims it. */
  label?: string;
}) {
  const parts = createMemo(() => parseComposite(props.type, props.value));
  const path = createMemo(() => tokenPath(props.id, props.label));
  const refusal = createMemo(() => {
    const token = path();
    return token === undefined ? undefined : refusalFor(token);
  });
  return (
    <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[2] })}>
      <Show
        when={parts()}
        fallback={
          <p class={ui({ color: tokens.color.text_muted })}>
            This value is not a {props.type} the studio can take apart.
          </p>
        }
      >
        {(composite) => (
          <Body parts={composite()} ladders={props.ladders} onCommit={props.onCommit} />
        )}
      </Show>
      <Show when={refusal()}>
        {(message) => (
          <p class={ui({ color: tokens.color.semantic.error })} role="alert">
            {message()}
          </p>
        )}
      </Show>
    </div>
  );
}

function Body(props: {
  parts: Composite;
  ladders: CompositeLadders;
  onCommit: (value: string) => boolean;
}) {
  const parts = props.parts;
  const commit = (next: Composite) => props.onCommit(formatComposite(next));
  switch (parts.type) {
    case "border":
      return <BorderEditor composite={parts} ladders={props.ladders} onCommit={commit} />;
    case "transition":
      return <TransitionEditor composite={parts} ladders={props.ladders} onCommit={commit} />;
    case "gradient":
      return <GradientEditor composite={parts} ladders={props.ladders} onCommit={commit} />;
    default:
      // Exhaustiveness over Composite: a new variant fails here until it has an editor.
      parts satisfies never;
      return null;
  }
}
