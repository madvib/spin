<script lang="ts">
import { neg, outset, ui } from "@spinjs/components/styles";
import { tokens } from "spin/tokens";
import { slider } from "../slider.presentation.ts";

const s = slider({
  value: [50],
  markers: [
    0,
    5,
    10,
    15,
    20,
    25,
    30,
    35,
    40,
    45,
    50,
    55,
    60,
    65,
    70,
    75,
    80,
    85,
    90,
    95,
    100,
  ],
});
</script>

<div {...s.Root({ base: ui({ marginInline: "auto", width: "full", maxWidth: tokens.breakpoint.md }) })}>
  <div {...s.ValueText({
    base: ui({ marginBottom: tokens.spacing[4], textStyle: "code", color: s.state === "focus" ? tokens.color.primary : tokens.color.text_muted }),
  })}>{s.valueText}</div>
  <div {...s.Control({ base: ui({ position: "relative", display: "flex", height: tokens.spacing[4], width: "full", touchAction: "none", alignItems: "center", userSelect: "none" }) })}>
    <div {...s.Track({ base: ui({ position: "relative", height: tokens.spacing[2], width: "full", overflow: "hidden", borderRadius: tokens.radius.full, backgroundColor: tokens.color.surface_sunken }) })}>
      <div {...s.Range({ base: ui({ position: "absolute", insetBlock: 0, borderRadius: tokens.radius.full, backgroundColor: tokens.color.primary }) })}></div>
    </div>
    <template for={s.getThumbIndexes()} as={row} key={row}>
      <span {...s.Thumb(row, {
        base: ui({ position: "absolute", top: "1/2", marginTop: neg(tokens.spacing[2]), marginLeft: neg(tokens.spacing[2]), height: tokens.spacing[4], width: tokens.spacing[4], borderRadius: tokens.radius.full, borderWidth: tokens.border.width_2, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface }),
        focused: ui({ boxShadow: outset(0, 0, 0, 2, tokens.color.border_strong) }),
        dragging: ui({ scale: 1.1 }),
        disabled: ui({ opacity: 0.5 }),
      })}></span>
      <input {...s.HiddenInput(row)} />
    </template>
  </div>
  <div {...s.MarkerGroup({ base: ui({ position: "relative", marginTop: tokens.spacing[2], height: tokens.spacing[8] }) })}>
    <template for={s.getMarkers()} as={row} key={row}>
      <span {...s.Marker(row, { base: ui({ position: "absolute", top: 0, display: "flex", width: 0, justifyContent: "center", paddingTop: tokens.spacing[4], textStyle: "caption", color: tokens.color.text_muted }) })}>
        <span
          class={ui({ position: "absolute", left: "1/2", top: 0, marginLeft: 0, height: tokens.spacing[2], width: 1, backgroundColor: row < (s.value[0] ?? 0) ? tokens.color.primary : tokens.color.border_strong })}
          aria-hidden="true" show={row % 10 === 0}></span>
        <span
          class={ui({ position: "absolute", left: "1/2", top: 0, marginLeft: 0, height: tokens.spacing[1], width: 1, backgroundColor: row < (s.value[0] ?? 0) ? tokens.color.primary : tokens.color.border_strong })}
          aria-hidden="true" show={row % 10 !== 0}></span>
        <span show={row % 10 === 0}>{row}</span>
      </span>
    </template>
  </div>
</div>
