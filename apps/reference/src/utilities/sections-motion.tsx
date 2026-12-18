import { For, Show } from "solid-js";
import type { JSX } from "solid-js";
import { animate, cx, neg, pct, rem, translateX, ui, vh } from "@spinjs/spinnaret/runtime";
import { button } from "minimal-ui/primitives";
import { tokens } from "minimal-ui/tokens";
import { FAMILY_DEMO, Family, NOTE_BOX } from "./shared.tsx";
import { Figure, ValueRail } from "./bench.tsx";
import { DURATIONS, EASINGS } from "./sections-borders-effects.tsx";
export function TransitionsSection() {
  const moverBase = ui({
    display: "block",
    height: tokens.spacing[8],
    width: tokens.spacing[8],
    borderRadius: tokens.radius.sm,
    backgroundColor: tokens.color.accent,
  });
  const mover = `${moverBase} ${ui({
    transitionProperty: "default",
    transitionDuration: tokens.motion.duration.base,
    transitionTimingFunction: tokens.motion.easing.standard,
    states: { hover: { translate: translateX(tokens.spacing[8]) } },
  })}`;
  const tinter = `${moverBase} ${ui({
    transitionProperty: "colors",
    transitionDuration: tokens.motion.duration.base,
    transitionTimingFunction: tokens.motion.easing.standard,
    states: { hover: { backgroundColor: tokens.color.primary } },
  })}`;
  const still = `${moverBase} ${ui({
    transitionProperty: "none",
    transitionDuration: tokens.motion.duration.base,
    transitionTimingFunction: tokens.motion.easing.standard,
    states: { hover: { translate: translateX(tokens.spacing[8]) } },
  })}`;
  const loop = ui({
    display: "block",
    height: tokens.spacing[16],
    width: tokens.spacing[16],
    borderRadius: tokens.radius.sm,
    backgroundColor: tokens.color.surface_raised,
    animation: animate("spin", tokens.motion.duration.loop, tokens.motion.easing.linear),
  });
  return (
    <>
      <Family
        title="Property"
        blurb="What moves when the state changes: everything by default, colours only for a tint, and nothing when the change should land at once. Hover each box — the movement, or its absence, is the demonstration."
      >
        <div class={FAMILY_DEMO}>
          <Figure cls="" label="default — the box travels">
            <span class={mover} />
          </Figure>
          <Figure cls="" label="colors — the box tints in place">
            <span class={tinter} />
          </Figure>
          <Figure cls="" label="none — the box jumps">
            <span class={still} />
          </Figure>
        </div>
      </Family>
      <Family
        title="Duration"
        blurb="How long the travel takes: the fast step for small acknowledgements, the base for ordinary movement, the slow for the things a reader should notice arriving."
      >
        <ValueRail values={DURATIONS}>
          {(cls) => (
            <span
              class={`${moverBase} ${ui({
                transitionProperty: "default",
                transitionTimingFunction: tokens.motion.easing.standard,
                states: { hover: { translate: translateX(tokens.spacing[8]) } },
              })} ${cls}`}
            />
          )}
        </ValueRail>
        <p class={NOTE_BOX}>
          The rail shows the durations as paint; hover any box and the travel takes that long. Each box moves the same distance on the same curve — only the clock changes.
        </p>
      </Family>
      <Family
        title="Easing"
        blurb="The curve the travel follows: linear at one unchanging speed, standard easing in and out, decelerate arriving softly, accelerate leaving in a hurry."
      >
        <ValueRail values={EASINGS}>
          {(cls) => (
            <span
              class={`${moverBase} ${ui({
                transitionProperty: "default",
                transitionDuration: tokens.motion.duration.base,
                states: { hover: { translate: translateX(tokens.spacing[8]) } },
              })} ${cls}`}
            />
          )}
        </ValueRail>
      </Family>
      <Family
        title="Loop"
        blurb="The endless animation: it spins on the loop duration, the period of movement that never finishes, and it never rests. What the easings start, the loop does forever."
      >
        <div class={FAMILY_DEMO}>
          <Figure cls="" label="spin — forever, on the loop">
            <span class={loop} />
          </Figure>
        </div>
      </Family>
    </>
  );
}

