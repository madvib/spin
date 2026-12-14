/** Gradient editor: direction + stops fields plus a specimen painted with the fill. */
import { icon } from "studio-ui/icons";
import { For, Show } from "solid-js";
import type { Composite, CompositeLadders, GradientStop } from "../../lib/tokens.ts";
import { ColourField, TextField } from "./CompositeEditor.tsx";

import { cx, em, ui, v } from "@spinjs/spinnaret/runtime";
import { tokens } from "studio-ui/tokens";
import { button } from "studio-ui/primitives";
type Gradient = Extract<Composite, { type: "gradient" }>;

const ROW = ui({ display: "flex", alignItems: "end", gap: tokens.spacing[3], flexWrap: "wrap" });
const STOP_BUTTON = ui({
  flexShrink: 0,
  states: { hover: { borderColor: tokens.color.primary } },
});

export default function GradientEditor(props: {
  composite: Gradient;
  ladders: CompositeLadders;
  /** Called with the composite as the parts now stand. */
  onCommit: (composite: Gradient) => boolean;
}) {
  const change = (part: Partial<Gradient>): boolean =>
    props.onCommit({ ...props.composite, ...part });

  const changeStop = (index: number, stop: GradientStop): boolean =>
    props.onCommit({
      ...props.composite,
      stops: props.composite.stops.map((existing, i) => (i === index ? stop : existing)),
    });

  const removeStop = (index: number): boolean =>
    props.onCommit({
      ...props.composite,
      stops: props.composite.stops.filter((_, i) => i !== index),
    });

  const addStop = (): boolean =>
    props.onCommit({
      ...props.composite,
      stops: [
        ...props.composite.stops,
        {
          color: props.ladders.colors[0]?.value ?? "",
          position: "100%",
        },
      ],
    });

  // Specimen fill reaches the box only as a custom property; no stops paint nothing.
  const specimen = (): Record<string, string> => {
    const stops = props.composite.stops.map((stop) =>
      stop.position === "" ? stop.color : `${stop.color} ${stop.position}`,
    );
    const parts = [props.composite.direction, ...stops].filter((part) => part !== "");
    return {
      "--gradient-specimen-background":
        stops.length === 0 ? "transparent" : `linear-gradient(${parts.join(", ")})`,
    };
  };

  return (
    <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[2] })}>
      <div class={ROW}>
        <TextField
          label="Direction"
          value={props.composite.direction}
          placeholder="90deg"
          onPick={(value) => change({ direction: value })}
        />
      </div>
      <ul class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[2] })}>
        <For each={props.composite.stops}>
          {(stop, index) => (
            <li class={ROW}>
              <ColourField
                label={`Stop ${index() + 1}`}
                value={stop.color}
                steps={props.ladders.colors}
                onPick={(value) => changeStop(index(), { ...stop, color: value })}
              />
              <TextField
                label="Position"
                value={stop.position}
                placeholder="0%"
                onPick={(value) => changeStop(index(), { ...stop, position: value })}
              />
              <button
                type="button"
                class={cx(button({ tone: "secondary", size: "sm" }), STOP_BUTTON)}
                title="Remove this stop"
                aria-label={`Remove stop ${index() + 1}`}
                onClick={() => removeStop(index())}
              >
                <span
                  class={cx(
                    icon("trash", { size: "sm" }),
                    ui({
                      display: "inline-block",
                      verticalAlign: em(-0.125),
                      fontSize: tokens.icon.sm,
                    }),
                  )}
                  aria-hidden="true"
                />
              </button>
            </li>
          )}
        </For>
      </ul>
      <div class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[3] })}>
        <button
          type="button"
          class={cx(button({ tone: "secondary", size: "sm" }), STOP_BUTTON)}
          onClick={() => addStop()}
        >
          add a stop
        </button>
        <span
          class={ui({
            display: "block",
            height: tokens.spacing[10],
            width: tokens.spacing[36],
            borderRadius: tokens.radius.md,
            borderWidth: tokens.border.width,
            borderStyle: "solid",
            borderColor: tokens.color.border,
            backgroundImage: v("--gradient-specimen-background", "transparent"),
          })}
          style={specimen()}
          aria-hidden="true"
        />
      </div>
      <Show when={props.composite.stops.length === 0}>
        <p class={ui({ color: tokens.color.text_muted })}>
          A gradient with no stops paints nothing.
        </p>
      </Show>
    </div>
  );
}
