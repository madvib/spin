/** Transition editor: duration/easing/property fields plus a pressed specimen button. */
import { createSignal } from "solid-js";
import type { Composite, CompositeLadders } from "../../lib/tokens.ts";
import { StepField, TextField } from "./CompositeEditor.tsx";

import { cx, rem, ui, v } from "@spinjs/spinnaret/runtime";
import { tokens } from "studio-ui/tokens";
import { button } from "studio-ui/primitives";

const ROW = ui({ display: "flex", alignItems: "end", gap: tokens.spacing[3], flexWrap: "wrap" });
type Transition = Extract<Composite, { type: "transition" }>;

export default function TransitionEditor(props: {
  composite: Transition;
  ladders: CompositeLadders;
  /** Called with the composite as the parts now stand. */
  onCommit: (composite: Transition) => boolean;
}) {
  const change = (part: Partial<Transition>): boolean =>
    props.onCommit({ ...props.composite, ...part });
  /** Whether the specimen has been pressed — the state the transition shows. */
  const [pressed, setPressed] = createSignal(false);

  // The specimen's transition and pressed width reach it only as custom
  // properties; empty parts fall back to the CSS initials (all / 0s / ease).
  const transition = (): Record<string, string> => ({
    "--transition-specimen-property":
      props.composite.property === "" ? "all" : props.composite.property,
    "--transition-specimen-duration":
      props.composite.duration === "" ? "0s" : props.composite.duration,
    "--transition-specimen-easing":
      props.composite.easing === "" ? "ease" : props.composite.easing,
    "--transition-specimen-delay":
      props.composite.delay === "" ? "0s" : props.composite.delay,
  });

  return (
    <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[2] })}>
      <div class={ROW}>
        <StepField
          label="Duration"
          value={props.composite.duration}
          steps={props.ladders.durations}
          onPick={(value) => change({ duration: value })}
        />
        <StepField
          label="Easing"
          value={props.composite.easing}
          steps={props.ladders.easings}
          onPick={(value) => change({ easing: value })}
        />
        <TextField
          label="Property"
          value={props.composite.property}
          placeholder="all"
          onPick={(value) => change({ property: value })}
        />
      </div>
      <div class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[3] })}>
        <button
          type="button"
          class={cx(
            button({ tone: "secondary", size: "sm" }),
            ui({
              textStyle: "caption",
              transitionProperty: v("--transition-specimen-property", 0),
              transitionDuration: v(
                "--transition-specimen-duration",
                tokens.motion.duration.fast,
              ),
              transitionTimingFunction: v(
                "--transition-specimen-easing",
                tokens.motion.easing.standard,
              ),
              transitionDelay: v("--transition-specimen-delay", tokens.motion.duration.fast),
            }),
            pressed() && ui({ width: rem(9) }),
            !pressed() && ui({ width: rem(5.5) }),
          )}
          style={transition()}
          aria-pressed={pressed()}
          aria-label="Take the transition this token holds"
          onClick={() => setPressed(!pressed())}
        >
          {pressed() ? "← Reset" : "Test →"}
        </button>
      </div>
    </div>
  );
}
