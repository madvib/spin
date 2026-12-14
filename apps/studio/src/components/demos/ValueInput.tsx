import { icon } from "spin/icons";
import {
  createEffect,
  createMemo,
  createSignal,
  For,
  Match,
  on,
  onCleanup,
  Show,
  Switch,
} from "solid-js";
import { combobox } from "@spinjs/runtime/combobox";
import { colorPicker } from "@spinjs/runtime/color-picker";

import { formatHex, indexTree, parseColor } from "@spinjs/theme";
import { measure, sliderRange } from "../../lib/scale.ts";
import {
  activeLadders,
  activeMode,
  activeName,
  activeTree,
  registry,
  themeText,
} from "../../lib/store.ts";
import { paintPreview } from "../../lib/preview.ts";
import { declaredValue, rangeProgress, tokenPath } from "../../lib/live-edit.ts";
import { removeToken } from "../../lib/editing.ts";
import { isCompositeType } from "../../lib/tokens.ts";
import { tokenValue } from "../../lib/overview.ts";
import ShadowEditor from "./ShadowEditor.tsx";
import BezierEditor from "./BezierEditor.tsx";
import CompositeEditor from "./CompositeEditor.tsx";
import { cx, rem, ui, v } from "@spinjs/spinnaret/runtime";
import { tokens } from "spin/tokens";
import { button, field, range as rangePrimitive } from "spin/primitives";

const ROW = ui({
  display: "flex",
  alignItems: "center",
  gap: tokens.spacing[2],
  flexWrap: "wrap",
});
const SHRINK_ROW = cx(ROW, ui({ minWidth: 0, maxWidth: "full" }));

function isBezierValue(value: string): boolean {
  return /^cubic-bezier\s*\(/.test(value.trim());
}

function isShadowValue(value: string): boolean {
  return /^\s*(-?\d+(?:\.\d+)?(?:px|rem|em|%)?)\s+(-?\d+(?:\.\d+)?(?:px|rem|em|%)?)\s+(\d+(?:\.\d+)?(?:px|rem|em|%)?)(?:\s+(-?\d+(?:\.\d+)?(?:px|rem|em|%)?))?\s+((?:#|rgb|hsl|oklch|var\(|color\(|[a-zA-Z]).*)$/.test(
    value.trim(),
  );
}

function cleanNum(n: number): number {
  return Number(n.toFixed(4));
}

function controlRange(
  value: string,
  group: readonly string[],
  label?: string,
  type?: string,
): { min: number; max: number; step: number } {
  const base = sliderRange(value, group);
  const own = measure(value);
  if (own === undefined) return base;
  if (
    type === "fontWeight" ||
    label?.startsWith("font.weight") ||
    label?.endsWith(".weight") ||
    label?.endsWith("-weight") ||
    (own.unit === "" &&
      own.n >= 100 &&
      own.n <= 900 &&
      own.n % 100 === 0 &&
      group.length > 1 &&
      group.every((g) => {
        const m = measure(g);
        return m !== undefined && m.unit === "" && m.n >= 100 && m.n <= 900;
      }))
  ) {
    return { min: 100, max: 900, step: 100 };
  }
  if (
    label?.startsWith("opacity.") ||
    (own.unit === "" &&
      own.n >= 0 &&
      own.n <= 1 &&
      group.length > 0 &&
      group.every((g) => {
        const m = measure(g);
        return m !== undefined && m.unit === "" && m.n >= 0 && m.n <= 1;
      }))
  ) {
    return { min: 0, max: 1, step: 0.05 };
  }
  if (label?.startsWith("z-index.")) {
    const step = own.n >= 100 && own.n % 100 === 0 ? 100 : own.n >= 10 && own.n % 10 === 0 ? 10 : 1;
    return { min: base.min, max: Math.max(base.max, 1000), step };
  }
  if (label?.startsWith("breakpoint.") && own.unit === "px") {
    const step = own.n % 32 === 0 ? 32 : 16;
    return { min: 320, max: Math.max(base.max, 1920), step };
  }
  if ((label?.startsWith("border.") || label?.startsWith("focus.")) && own.unit === "px") {
    const step = Number.isInteger(own.n) ? 1 : 0.5;
    return { min: 0, max: Math.max(base.max, 16), step };
  }
  if (own.unit === "rem") {
    const step = Math.abs(own.n) >= 0.5 ? 0.125 : 0.0625;
    const min = own.n > 0 ? Math.max(base.min, 0.0625) : base.min;
    return {
      min,
      max: Math.max(base.max, step * 4),
      step,
    };
  }
  if (own.unit === "em") {
    return {
      min: Math.min(base.min, -0.05),
      max: Math.max(base.max, 0.1),
      step: 0.005,
    };
  }
  if (own.unit === "ms") {
    const step = own.n >= 500 && own.n % 50 === 0 ? 50 : own.n % 10 === 0 ? 10 : 1;
    const min = own.n > 0 ? Math.max(base.min, step) : base.min;
    return { min, max: base.max, step };
  }
  if (own.unit === "s") {
    const step = 0.05;
    const min = own.n > 0 ? Math.max(base.min, step) : base.min;
    return { min, max: Math.max(base.max, 2), step };
  }
  if (own.unit === "px") {
    const step = Number.isInteger(own.n) ? 1 : 0.5;
    const min = own.n > 0 ? Math.max(base.min, step) : base.min;
    return { min, max: base.max, step };
  }
  return base;
}

function formatStepped(value: string, n: number, step: number, min = 0): string {
  const own = measure(value);
  if (own === undefined || !Number.isFinite(n)) return value;
  const q = step > 0 ? step : 1;
  // Grid is min + k·step, so a value the track holds formats back to itself.
  const snapped = cleanNum(min + Math.round((n - min) / q) * q);
  return `${snapped}${own.unit}`;
}

function asHex(value: string): string | undefined {
  try {
    return formatHex(parseColor(value));
  } catch {
    return undefined;
  }
}

/** What the editor's control is, chosen by the value the theme holds. */
type Control = "color" | "range" | "boolean" | "text";

/** Control follows the value's shape: colour/boolean/number get structured controls, rest is text. */
function controlFor(type: string, value: string): Control {
  if (type === "boolean") return "boolean";
  if (type === "color") return "color";
  if (measure(value) !== undefined) return "range";
  return "text";
}

/** One token's value, and the only way it changes; each branch constrains what it can produce. */
export default function ValueInput(props: {
  value: string;
  type: string;
  onCommit: (value: string) => boolean;
  /** The control's id, so the token's path is its label. */
  id?: string;
  /** The token's path, named to the control when no label claims it. */
  label?: string;
  /** Values in the token's group; the slider ceiling is read from them so steps share one track. */
  group?: readonly string[];
  /** Custom property painted on the preview while dragging (unused when `onPreview` is set). */
  variable?: string;
  /** Reports a proposed value while dragged, in place of painting `variable`: a linked group paints the whole family. */
  onPreview?: (value: string) => void;
  /** Reports a drag abandoned before it committed; the painter must take its paint off here. */
  onCancel?: () => void;
  /** Live proposed value when a linked sibling is being dragged. */
  proposed?: string;
}) {
  const ladders = createMemo(() => activeLadders());
  // Fallback id from the token path, which survives a commit rebuild (`keepFocus` restores it).
  const controlId = () =>
    props.id ?? (props.label === undefined ? undefined : `token-${props.label}`);
  return (
    <div data-studio-chrome="" class={SHRINK_ROW}>
      <Switch fallback={<TextControl {...props} id={controlId()} />}>
        <Match when={isCompositeType(props.type)}>
          <CompositeEditor
            type={props.type}
            value={props.value}
            ladders={ladders()}
            onCommit={props.onCommit}
            id={controlId()}
            label={props.label}
          />
        </Match>
        <Match when={isBezierValue(props.value)}>
          <BezierEditor value={props.value} onCommit={props.onCommit} />
        </Match>
        <Match when={props.type === "textTransform" || props.label?.endsWith(".case")}>
          <TextTransformControl
            value={props.value}
            onCommit={props.onCommit}
            id={controlId()}
            label={props.label}
          />
        </Match>
        <Match when={props.type === "shadow" || isShadowValue(props.value)}>
          <ShadowEditor value={props.value} onCommit={props.onCommit} />
        </Match>
        <Match when={controlFor(props.type, props.value) === "boolean"}>
          <CheckControl {...props} id={controlId()} />
        </Match>
        <Match when={controlFor(props.type, props.value) === "color"}>
          <ColorControl {...props} id={controlId()} />
        </Match>
        <Match when={controlFor(props.type, props.value) === "range"}>
          <RangeControl {...props} id={controlId()} />
        </Match>
      </Switch>
      <ResetButton
        id={props.id}
        label={props.label}
        value={props.value}
        onCommit={props.onCommit}
      />
    </div>
  );
}

/** Reset to the project's declared value (never the studio's own theme); inert when already there. */
function ResetButton(props: {
  id?: string;
  label?: string;
  value: string;
  onCommit: (value: string) => boolean;
}) {
  const path = () => tokenPath(props.id, props.label);
  const projectText = () => registry()?.find((theme) => theme.name === activeName())?.text;
  const declared = () => {
    const token = path();
    if (token === undefined) return undefined;
    const text = projectText();
    if (text === undefined) return undefined;
    return declaredValue(text, token, activeMode());
  };
  const currentDeclared = () => {
    const token = path();
    if (token === undefined) return undefined;
    return declaredValue(themeText(), token, activeMode());
  };
  const createdInSession = () => declared() === undefined && currentDeclared() !== undefined;
  const inert = () => {
    if (createdInSession()) return false;
    const value = declared();
    return value === undefined || value === props.value;
  };
  const title = () => `Reset ${path() ?? "this token"} to the value the theme declares`;
  return (
    <button
      type="button"
      class={cx(button({ tone: "secondary", size: "sm" }), ui({ flexShrink: 0 }))}
      title={title()}
      aria-label={title()}
      disabled={inert()}
      onClick={() => {
        if (createdInSession()) {
          const token = path();
          if (token !== undefined) removeToken(token.split("."));
          return;
        }
        const value = declared();
        if (value === undefined) return;
        props.onCommit(value);
      }}
    >
      <span class={icon("undo-2")} aria-hidden="true" />
    </button>
  );
}
/** The spin picker as a swatch: a press opens the panel, a committed move writes the token. */
function ColorSwatch(props: { value: string; onCommit: (value: string) => boolean; id?: string }) {
  let pickerEl: HTMLElementTagNameMap["studio-color-picker"] | undefined;
  return (
    <studio-color-picker
      ref={(el) => {
        pickerEl = el;
      }}
      id={props.id}
      prop:value={props.value}
      prop:format="hex"
      on:value-change-end={(event: CustomEvent<{ value: string }>) => {
        const ok = props.onCommit(event.detail.value);
        if (!ok) pickerEl?.setValue(props.value);
      }}
    />
  );
}

/** A color: the picker is the path, the text is for values it cannot express. */
function ColorControl(props: { value: string; onCommit: (value: string) => boolean; id?: string }) {
  const hex = () => asHex(props.value);
  const [draft, setDraft] = createSignal(props.value);
  // `on` so the effect answers the value, not the draft being typed.
  createEffect(
    on(
      () => props.value,
      (value) => setDraft(value),
    ),
  );
  return (
    <Show
      // Hex itself, not a boolean: `<Show>` children receive the `when` value.
      when={hex()}
      fallback={
        <input
          type="text"
          class={ui({ width: "full" })}
          value={draft()}
          placeholder="oklch(…) or #hex"
          onChange={(event) => {
            const next = event.currentTarget.value;
            setDraft(next);
            // Unparseable text is not committed; the field returns to the document's value.
            if (asHex(next) === undefined) {
              setDraft(props.value);
              return;
            }
            if (!props.onCommit(next)) setDraft(props.value);
          }}
        />
      }
    >
      {(current) => (
        <>
          <ColorSwatch id={props.id} value={String(current())} onCommit={props.onCommit} />
          <code class={ui({ textStyle: "code" })}>{props.value}</code>
        </>
      )}
    </Show>
  );
}

/** A boolean: one box, two answers. */
function CheckControl(props: {
  value: string;
  onCommit: (value: string) => boolean;
  id?: string;
  label?: string;
}) {
  const checked = () => props.value === "true";
  return (
    <div class={ROW}>
      <input
        id={props.id}
        type="checkbox"
        aria-label={props.label}
        checked={checked()}
        class={ui({ height: tokens.spacing[6], width: tokens.spacing[6], flexShrink: 0 })}
        onChange={(event) => {
          // A refused commit restores the document's value.
          if (props.onCommit(event.currentTarget.checked ? "true" : "false") === false) {
            event.currentTarget.checked = checked();
          }
        }}
      />
      <code class={ui({ textStyle: "code" })}>{props.value}</code>
    </div>
  );
}

const TEXT_TRANSFORM_OPTIONS = ["none", "uppercase", "lowercase", "capitalize"] as const;
const TT_OPTION = ui({
  minHeight: 0,
  borderRadius: tokens.radius.sm,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: "transparent",
  paddingInline: tokens.spacing[2],
  paddingBlock: tokens.spacing[1],
  textTransform: "none",
});
const TT_OPTION_ACTIVE = ui({
  backgroundColor: tokens.color.primary,
  color: tokens.color.on_primary,
});
const TT_OPTION_IDLE = ui({ color: tokens.color.text_muted });

function TextTransformControl(props: {
  value: string;
  onCommit: (value: string) => boolean;
  id?: string;
  label?: string;
}) {
  return (
    <div
      id={props.id}
      role="group"
      aria-label={props.label ?? "Text transform"}
      class={ui({
        display: "flex",
        alignItems: "center",
        gap: tokens.spacing[2],
        borderRadius: tokens.radius.md,
        borderWidth: tokens.border.width,
        borderStyle: "solid",
        borderColor: tokens.color.border,
        backgroundColor: tokens.color.surface,
        padding: tokens.spacing[1],
      })}
    >
      <For each={TEXT_TRANSFORM_OPTIONS}>
        {(option) => {
          const active = () => props.value.trim() === option;
          return (
            <button
              type="button"
              aria-pressed={active()}
              class={cx(
                button({ tone: "bare" }),
                TT_OPTION,
                active() ? TT_OPTION_ACTIVE : TT_OPTION_IDLE,
              )}
              onClick={() => {
                if (!active()) props.onCommit(option);
              }}
            >
              <span class={ui({ textStyle: "code" })}>{option}</span>
            </button>
          );
        }}
      </For>
    </div>
  );
}

/**
 * Track bounded by its group; drag paints a preview, release commits once.
 * Shown value is draft > sibling proposal > document; readout width is fixed
 * so the track never shifts under the pointer.
 */
function RangeControl(props: {
  value: string;
  type?: string;
  onCommit: (value: string) => boolean;
  id?: string;
  label?: string;
  group?: readonly string[];
  variable?: string;
  onPreview?: (value: string) => void;
  onCancel?: () => void;
  proposed?: string;
}) {
  const current = () => measure(props.value);
  const range = () =>
    controlRange(props.value, props.group ?? [props.value], props.label, props.type);
  const [draft, setDraft] = createSignal<string | undefined>(undefined);
  let textInput: HTMLInputElement | undefined;
  let clear: (() => void) | undefined;
  const release = () => {
    clear?.();
    clear = undefined;
  };
  // Unmount mid-drag must take the preview paint off, not leak it (ScaleBar precedent).
  onCleanup(() => {
    if (draft() !== undefined) props.onCancel?.();
    release();
  });
  const abandonDrag = () => {
    if (draft() === undefined) return;
    release();
    props.onCancel?.();
    setDraft(undefined);
  };
  // Draft first: a sibling proposal echoing this drag through lockstep must not rewrite the thumb.
  const shown = () => draft() ?? props.proposed ?? props.value;
  const shownNumber = () => measure(shown())?.n;
  const progress = () => rangeProgress(shownNumber() ?? range().min, range().min, range().max);
  const isStepperOnly = () =>
    /^(font|icon|breakpoint|border|focus|opacity|z-index)\./.test(props.label ?? "") ||
    props.label === "radius.none" ||
    props.label === "radius.full";

  const commitText = (input: HTMLInputElement) => {
    const raw = input.value.trim();
    const unit = current()?.unit ?? "";
    const next = /^-?\d+(?:\.\d+)?$/.test(raw) && unit !== "" ? `${raw}${unit}` : raw;
    if (next === props.value) return;
    if (!props.onCommit(next)) input.value = props.value;
  };

  const stepBy = (dir: -1 | 1) => {
    const m = measure(shown());
    if (m === undefined) return;
    const r = range();
    const target = cleanNum(Math.min(r.max, Math.max(r.min, m.n + dir * r.step)));
    const next = formatStepped(props.value, target, r.step, r.min);
    if (next === props.value) return;
    props.onCommit(next);
  };

  return (
    <Show
      when={current()}
      fallback={<TextControl value={props.value} onCommit={props.onCommit} id={props.id} />}
    >
      <div class={SHRINK_ROW}>
        <Show when={!isStepperOnly()}>
          <input
            id={props.id}
            type="range"
            aria-label={props.label}
            min={range().min}
            max={range().max}
            step={range().step}
            value={shownNumber() ?? range().min}
            style={{ "--range-progress": progress() }}
            class={cx(
              rangePrimitive({}),
              ui({ minWidth: 0, maxWidth: tokens.spacing[36], flex: 1, flexShrink: 1 }),
            )}
            onInput={(event) => {
              const next = formatStepped(
                props.value,
                Number(event.currentTarget.value),
                range().step,
                range().min,
              );
              setDraft(next);
              if (props.onPreview !== undefined) {
                props.onPreview(next);
              } else if (props.variable !== undefined) {
                release();
                clear = paintPreview({ [props.variable]: next });
              }
            }}
            onChange={(event) => {
              const next = formatStepped(
                props.value,
                Number(event.currentTarget.value),
                range().step,
                range().min,
              );
              release();
              const accepted = props.onCommit(next);
              setDraft(undefined);
              if (!accepted) {
                event.currentTarget.value = String(current()?.n ?? "");
              }
            }}
            onPointerCancel={abandonDrag}
            onBlur={abandonDrag}
          />
        </Show>
        <div
          class={ui({
            display: "flex",
            alignItems: "center",
            gap: tokens.spacing[2],
            flexShrink: 0,
            minWidth: 0,
          })}
        >
          <button
            id={props.id === undefined ? undefined : `${props.id}-dec`}
            type="button"
            class={cx(button({ tone: "secondary", size: "sm" }), ui({ textStyle: "code" }))}
            aria-label={`Decrease ${props.label ?? "value"}`}
            disabled={(shownNumber() ?? range().min) <= range().min}
            onClick={() => stepBy(-1)}
          >
            −
          </button>
          <input
            ref={textInput}
            id={
              isStepperOnly() ? props.id : props.id === undefined ? undefined : `${props.id}-text`
            }
            type="text"
            aria-label={props.label === undefined ? "Token value" : `${props.label} value`}
            class={cx(
              field({ size: "sm" }),
              ui({
                width: tokens.spacing[24],
                maxWidth: tokens.spacing[24],
                flexShrink: 0,
                textAlign: "center",
                fontVariantNumeric: "tabular-nums",
              }),
            )}
            value={shown()}
            onKeyDown={(event) => {
              if (event.key !== "Enter") return;
              event.preventDefault();
              commitText(event.currentTarget);
            }}
            onChange={(event) => commitText(event.currentTarget)}
          />
          <button
            id={props.id === undefined ? undefined : `${props.id}-inc`}
            type="button"
            class={cx(button({ tone: "secondary", size: "sm" }), ui({ textStyle: "code" }))}
            aria-label={`Increase ${props.label ?? "value"}`}
            disabled={(shownNumber() ?? range().max) >= range().max}
            onClick={() => stepBy(1)}
          >
            +
          </button>
        </div>
        <code hidden title={shown()} class={ui({ textStyle: "code" })}>
          {shown()}
        </code>
      </div>
    </Show>
  );
}

/** Free text, for values with nothing structured to control. */
function TextControl(props: { value: string; onCommit: (value: string) => boolean; id?: string }) {
  const multiline = () =>
    props.value.includes("(") || props.value.includes(",") || props.value.length > 24;
  const [draft, setDraft] = createSignal(props.value);
  // `on` so typing is not undone by the effect's own read.
  createEffect(
    on(
      () => props.value,
      (value) => setDraft(value),
    ),
  );
  const paths = () => Object.keys(indexTree(activeTree()).leaves);
  const isShadow = (value: string) => value.includes("px") && value.split(" ").length >= 3;
  return (
    <Show
      when={multiline()}
      fallback={
        <ReferenceField
          value={draft()}
          paths={paths()}
          onCommit={(next) => {
            setDraft(next);
            if (!props.onCommit(next)) {
              setDraft(props.value);
              return false;
            }
            return true;
          }}
        />
      }
    >
      <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[2] })}>
        <textarea
          id={props.id}
          spellcheck={false}
          rows={2}
          class={ui({ width: rem(12), minHeight: tokens.spacing[10], resize: "vertical" })}
          value={draft()}
          onChange={(event) => {
            const next = event.currentTarget.value;
            setDraft(next);
            if (!props.onCommit(next)) setDraft(props.value);
          }}
        />
        <Show when={isShadow(draft())}>
          <div
            class={ui({
              height: tokens.spacing[8],
              width: tokens.spacing[16],
              borderRadius: tokens.radius.md,
              backgroundColor: tokens.color.surface_raised,
              boxShadow: v("--shadow-preview", tokens.shadow.sm),
            })}
            style={{ "--shadow-preview": draft() }}
          />
        </Show>
      </div>
    </Show>
  );
}

/** Reference combobox; literals the list does not offer commit on Enter/blur. */
function ReferenceField(props: {
  value: string;
  paths: readonly string[];
  onCommit: (value: string) => boolean;
}) {
  const [element, setElement] = createSignal<HTMLElementTagNameMap["studio-token-combobox"]>();
  const items = () => {
    const tree = activeTree();
    const mode = activeMode();
    return props.paths.map((path) => {
      const resolved = tree === undefined ? undefined : tokenValue(tree, mode, path);
      const kind = path.startsWith("color.")
        ? "color"
        : path.startsWith("font.family.")
          ? "family"
          : path.startsWith("font.size.")
            ? "size"
            : path.startsWith("font.weight.")
              ? "weight"
              : path.startsWith("font.tracking.")
                ? "tracking"
                : path.startsWith("font.leading.")
                  ? "leading"
                  : "value";
      const meta: Record<string, string> | undefined =
        resolved === undefined
          ? undefined
          : kind === "color"
            ? { kind, swatch: resolved }
            : { kind, sample: resolved };
      return {
        value: `{${path}}`,
        label: `{${path}}`,
        ...(meta === undefined ? {} : { meta }),
      };
    });
  };
  const commitLiteral = (input: HTMLInputElement | null): void => {
    if (input === null) return;
    props.onCommit(input.value);
  };
  createEffect(() => {
    element()?.setInputValue(props.value);
  });
  createEffect(() => {
    const host = element() ?? null;
    const input = host?.querySelector("input") ?? null;
    if (input === null || input.dataset["literal"] === "wired") return;
    input.dataset["literal"] = "wired";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Enter") commitLiteral(input);
    };
    const onFocusOut = () => commitLiteral(input);
    input.addEventListener("keydown", onKey);
    input.addEventListener("focusout", onFocusOut);
    onCleanup(() => {
      input.removeEventListener("keydown", onKey);
      input.removeEventListener("focusout", onFocusOut);
      delete input.dataset["literal"];
    });
  });
  return (
    <studio-token-combobox
      ref={(el) => {
        setElement(el);
      }}
      prop:items={items()}
      prop:value={props.value}
      prop:allowCustomValue={true}
      on:value-change={(event: CustomEvent<{ value: readonly string[] }>) => {
        const next = event.detail.value[0];
        if (next !== undefined) props.onCommit(next);
      }}
    />
  );
}
