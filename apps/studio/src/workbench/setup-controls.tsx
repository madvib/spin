/** Store-independent controls shared by the setup flow and the brand wizard. */

import type { JSX } from "solid-js";
import { Show } from "solid-js";
import { cx, inset, pct, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "studio-ui/tokens";
import { button } from "studio-ui/primitives";

export const ERROR_CLASS = ui({ color: tokens.color.semantic.error });

export const FIELD_LABEL_CLASS = ui({
  display: "flex",
  flexDirection: "column",
  gap: tokens.spacing[1],
});

export const FIELD_ROW_CLASS = ui({
  display: "flex",
  flexDirection: "row",
  flexWrap: "nowrap",
  alignItems: "center",
  gap: tokens.spacing[2],
});

export const FOOTER_ROW_CLASS = ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2] });

export const SELECTED_CLASS = ui({ borderColor: tokens.color.primary });

export const TEXT_INPUT_CLASS = ui({ width: tokens.spacing[36] });

export const TWO_COL_GRID_CLASS = ui({
  display: "grid",
  gap: tokens.spacing[3],
  gridTemplateColumns: { sm: 2 },
});

export const COLUMN_STACK_CLASS = ui({
  display: "flex",
  flexDirection: "column",
  gap: tokens.spacing[2],
});

export const WRAP_ROW_CLASS = ui({
  display: "flex",
  alignItems: "center",
  gap: tokens.spacing[2],
  flexWrap: "wrap",
});

export const MUTED_CAPTION_CLASS = ui({
  display: "block",
  textStyle: "caption",
  color: tokens.color.text_muted,
});

export const MUTED_HEADING_CLASS = ui({
  textStyle: "caption-emphasized",
  color: tokens.color.text_muted,
});

export const PREVIEW_LINE_CLASS = ui({
  display: "block",
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
});

export const CARD_CLASS = ui({
  display: "flex",
  flexDirection: "column",
  borderRadius: tokens.radius.lg,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
  padding: tokens.spacing[3],
  textAlign: "left",
});

export const CHOICE_CARD_CLASS = cx(
  button({ tone: "bare" }),
  CARD_CLASS,
  ui({ gap: tokens.spacing[2] }),
);

export const BRAND_CARD_CLASS = cx(
  button({ tone: "bare" }),
  CARD_CLASS,
  ui({ gap: tokens.spacing[1] }),
);

export const FILE_INPUT_CLASS = ui({
  position: "absolute",
  width: 1,
  height: 1,
  overflow: "hidden",
  whiteSpace: "nowrap",
  clipPath: inset(pct(50)),
});

export function ErrorText(props: { message: string | undefined }) {
  return (
    <Show when={props.message}>
      {(message) => (
        <p class={ERROR_CLASS} role="alert">
          {message()}
        </p>
      )}
    </Show>
  );
}

export function LabeledInput(props: {
  label: string;
  labelClass: string;
  ariaLabel: string;
  placeholder?: string;
  value: string;
  onInput: (value: string) => void;
  onBlur?: () => void;
}) {
  return (
    <label class={props.labelClass}>
      {props.label}
      <input
        type="text"
        class={TEXT_INPUT_CLASS}
        aria-label={props.ariaLabel}
        placeholder={props.placeholder}
        value={props.value}
        onInput={(event) => props.onInput(event.currentTarget.value)}
        onBlur={props.onBlur}
      />
    </label>
  );
}

export function ChoiceCard(props: {
  cardClass: string;
  pressed: boolean;
  onPick: () => void;
  children: JSX.Element;
}) {
  return (
    <button
      type="button"
      class={cx(props.cardClass, props.pressed ? SELECTED_CLASS : undefined)}
      aria-pressed={props.pressed}
      onClick={props.onPick}
    >
      {props.children}
    </button>
  );
}

export function StepFooter(props: {
  busy: boolean;
  continueLabel?: string;
  onBack: () => void;
  onContinue: () => void;
}) {
  return (
    <div class={FOOTER_ROW_CLASS}>
      <button type="button" class={button({ tone: "secondary" })} onClick={props.onBack}>
        Back
      </button>
      <button type="button" class={button({})} disabled={props.busy} onClick={props.onContinue}>
        {props.continueLabel ?? "Continue"}
      </button>
    </div>
  );
}
