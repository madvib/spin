import { For, Show } from "solid-js";
import type { JSX } from "solid-js";
import { animate, cx, neg, pct, rem, translateX, ui, vh } from "@spinjs/spinnaret/runtime";
import { button } from "minimal-ui/primitives";
import { tokens } from "minimal-ui/tokens";
import type { Specimen } from "../specimens.gen.ts";
import { FAMILY_DEMO, Family } from "./shared.tsx";
import { RADII, SHADOWS } from "./sections-sizing-spacing.tsx";
import { Figure, ValueRail } from "./bench.tsx";

export function BordersSection() {
  const chipBase = ui({
    borderRadius: tokens.radius.md,
    backgroundColor: tokens.color.surface,
    padding: tokens.spacing[4],
    textStyle: "code",
    color: tokens.color.text_muted,
  });
  const chip = `${chipBase} ${ui({ borderWidth: tokens.border.width })}`;
  const solidEdge = `${chip} ${ui({ borderStyle: "solid", borderColor: tokens.color.border })}`;
  const dashedEdge = `${chip} ${ui({ borderStyle: "dashed", borderColor: tokens.color.border })}`;
  const bottomEdge = `${chipBase} ${ui({ borderBottomWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border })}`;
  const lift = ui({
    height: tokens.spacing[8],
    width: tokens.spacing[16],
    borderRadius: tokens.radius.md,
    backgroundColor: tokens.color.surface_raised,
  });
  const stage = ui({
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: tokens.radius.sm,
    backgroundColor: tokens.color.surface_sunken,
    padding: tokens.spacing[4],
  });
  return (
    <>
      <Family
        title="Borders"
        blurb="Width, style, and ink on every side — or on one. The bottom rule is the rail's own: it bounds the header from the list it introduces."
      >
        <div class={FAMILY_DEMO}>
          <Figure cls={solidEdge} label="solid — the default edge">
            <span>edge</span>
          </Figure>
          <Figure cls={dashedEdge} label="dashed — the provisional edge">
            <span>edge</span>
          </Figure>
          <Figure cls={bottomEdge} label="bottom only — the rule under a header">
            <span>edge</span>
          </Figure>
        </div>
      </Family>
      <Family
        title="Radius"
        blurb="The corner's curve, from the small step to the pill. Shown on chips, because a corner needs an edge to round."
      >
        <ValueRail values={RADII}>
          {(cls) => <span class={`${chip} ${cls}`}>chip</span>}
        </ValueRail>
      </Family>
      <Family
        title="Shadow"
        blurb="The lift: a panel over a sunken stage, because a shadow with nothing behind it is a shadow on nothing. Each step up is a step further from the surface."
      >
        <ValueRail values={SHADOWS} box={stage}>
          {(cls) => <span class={`${lift} ${cls}`} />}
        </ValueRail>
      </Family>
      <Family
        title="Outline"
        blurb="Drawn outside the edge, so it never moves layout: the ring keyboard focus wears. The second box holds focus styling without holding focus — what the eye gets is the same ring."
      >
        <div class={FAMILY_DEMO}>
          <Figure
            cls={ui({ outlineWidth: tokens.border.width_2, outlineStyle: "solid", outlineColor: tokens.color.focus_ring, outlineOffset: tokens.spacing[1], borderRadius: tokens.radius.sm, backgroundColor: tokens.color.surface, padding: tokens.spacing[2], textStyle: "code" })}
            label="the focus ring, drawn still"
          >
            <span>focus</span>
          </Figure>
        </div>
      </Family>
    </>
  );
}


export const OPACITIES: readonly Specimen[] = [
  { name: "1", cls: ui({ opacity: 1 }) },
  { name: "0.5", cls: ui({ opacity: 0.5 }) },
  { name: "0.4", cls: ui({ opacity: 0.4 }) },
  { name: "0", cls: ui({ opacity: 0 }) },
];

export const CURSORS: readonly Specimen[] = [
  { name: "pointer", cls: ui({ cursor: "pointer" }) },
  { name: "grab", cls: ui({ cursor: "grab" }) },
  { name: "not-allowed", cls: ui({ cursor: "not-allowed" }) },
];

export function EffectsSection() {
  const slab = ui({
    display: "block",
    height: tokens.spacing[8],
    borderRadius: tokens.radius.sm,
    backgroundColor: tokens.color.accent,
  });
  const said = ui({
    borderRadius: tokens.radius.sm,
    backgroundColor: tokens.color.surface,
    borderWidth: tokens.border.width,
    borderStyle: "solid",
    borderColor: tokens.color.border,
    padding: tokens.spacing[2],
    textStyle: "code",
    color: tokens.color.text_muted,
  });
  const control = ui({
    display: "inline-flex",
    alignItems: "center",
    borderRadius: tokens.radius.md,
    borderWidth: tokens.border.width,
    borderStyle: "solid",
    borderColor: tokens.color.border,
    backgroundColor: tokens.color.surface,
    paddingInline: tokens.spacing[4],
    paddingBlock: tokens.spacing[2],
    textStyle: "body",
    cursor: "pointer",
    states: {
      hover: { borderColor: tokens.color.border_strong },
      focusVisible: {
        outlineWidth: tokens.border.width_2,
        outlineStyle: "solid",
        outlineColor: tokens.color.focus_ring,
      },
      disabled: { opacity: 0.4, cursor: "not-allowed" },
    },
  });
  return (
    <>
      <Family
        title="Opacity"
        blurb="A fill at partial alpha over the sunken stage, so partial reads as partial. One is the control, zero is gone but still laid out — the box holds its room either way."
      >
        <ValueRail values={OPACITIES}>
          {(cls) => <span class={`${slab} ${cls}`} />}
        </ValueRail>
      </Family>
      <Family
        title="Cursor"
        blurb="What the pointer becomes over the box: the hand for actions, the grab for things that move, the refusal for things that cannot. Said in words, because the pointer itself cannot be shown."
      >
        <ValueRail values={CURSORS}>
          {(cls) => <span class={`${said} ${cls}`}>hover me</span>}
        </ValueRail>
      </Family>
      <Family
        title="States"
        blurb="What a control does when the reader reaches it: the edge answers on hover, the ring draws on keyboard focus, and the disabled control fades and refuses the pointer. All three are live — tab to the middle one."
      >
        <div class={FAMILY_DEMO}>
          <Figure cls="" label="hover — the edge answers">
            <span class={control} tabindex="0">hover me</span>
          </Figure>
          <Figure cls="" label="focus-visible — the ring draws for keyboards">
            <span class={control} tabindex="0">tab to me</span>
          </Figure>
          <Figure cls="" label="disabled — faded, pointer refused">
            <span class={control} aria-disabled="true">cannot</span>
          </Figure>
        </div>
      </Family>
    </>
  );
}


export const DURATIONS: readonly Specimen[] = [
  { name: "fast", cls: ui({ transitionDuration: tokens.motion.duration.fast }) },
  { name: "base", cls: ui({ transitionDuration: tokens.motion.duration.base }) },
  { name: "slow", cls: ui({ transitionDuration: tokens.motion.duration.slow }) },
];

export const EASINGS: readonly Specimen[] = [
  { name: "linear", cls: ui({ transitionTimingFunction: tokens.motion.easing.linear }) },
  { name: "standard", cls: ui({ transitionTimingFunction: tokens.motion.easing.standard }) },
  { name: "decelerate", cls: ui({ transitionTimingFunction: tokens.motion.easing.decelerate }) },
  { name: "accelerate", cls: ui({ transitionTimingFunction: tokens.motion.easing.accelerate }) },
];

