import { createEffect, createSignal, on, Show } from "solid-js";

/** Easing editor: the four cubic-bezier numbers as fields. */
import { rem, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "studio-ui/tokens";
export default function BezierEditor(props: {
  value: string;
  onCommit: (value: string) => boolean;
}) {
  const parsed = () => parse(props.value);
  const [draft, setDraft] = createSignal(parsed());

  // External edits (undo/reset/reload) move the curve; `on` so the effect
  // tracks props.value only, not the draft being edited.
  createEffect(
    on(
      () => props.value,
      (value) => setDraft(parse(value)),
    ),
  );

  function commit(next: { x1: string; y1: string; x2: string; y2: string }) {
    const value = `cubic-bezier(${next.x1}, ${next.y1}, ${next.x2}, ${next.y2})`;
    // Refused commit: revert fields to the curve the document still holds.
    if (!props.onCommit(value)) setDraft(parse(props.value));
  }

  return (
    <Show
      when={parsed().kind === "bezier"}
      fallback={
        <input
          type="text"
          class={ui({ width: rem(10) })}
          value={props.value}
          onChange={(e) => props.onCommit(e.currentTarget.value)}
        />
      }
    >
      <div
        class={ui({
          display: "flex",
          alignItems: "center",
          gap: tokens.spacing[2],
          flexWrap: "wrap",
        })}
      >
        {(["x1", "y1", "x2", "y2"] as const).map((key) => (
          <label class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[1] })}>
            <span>{key}</span>
            <input
              type="number"
              step="0.05"
              min={key.startsWith("x") ? "0" : "-0.5"}
              max={key.startsWith("x") ? "1" : "1.5"}
              class={ui({
                width: rem(3.5),
                textAlign: "center",
                fontVariantNumeric: "tabular-nums",
              })}
              value={draft()[key]}
              onChange={(e) => commit({ ...draft(), [key]: e.currentTarget.value })}
            />
          </label>
        ))}
      </div>
    </Show>
  );
}

function parse(value: string): {
  kind: "bezier" | "other";
  x1: string;
  y1: string;
  x2: string;
  y2: string;
} {
  const match = value
    .trim()
    .match(
      /^cubic-bezier\(\s*([-+]?[\d.]+)\s*,\s*([-+]?[\d.]+)\s*,\s*([-+]?[\d.]+)\s*,\s*([-+]?[\d.]+)\s*\)$/,
    );
  if (!match) {
    return { kind: "other", x1: "0.2", y1: "0", x2: "0", y2: "1" };
  }
  return {
    kind: "bezier",
    x1: match[1]!,
    y1: match[2]!,
    x2: match[3]!,
    y2: match[4]!,
  };
}
