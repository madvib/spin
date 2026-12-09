<script lang="ts">
import { button, label } from "@spinjs/components/primitives";
import { ui } from "@spinjs/components/styles";
import { tokens } from "spin/tokens";
import { signaturePad } from "../signature-pad.presentation.ts";

const s = signaturePad({});
</script>
<div {...s.Root({ base: ui({ width: "full" }) })}>
  <label {...s.Label({ base: `${label()} ${ui({ display: "block" })}` })}>Sign below</label>
  <div {...s.Control({
    base: ui({ position: "relative", height: tokens.spacing[60], width: "full", touchAction: "none", overflow: "hidden", borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface, userSelect: "none", transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }),
    disabled: ui({ opacity: 0.5 }),
  })}>
    <svg {...s.Segment()}>
      <template for={s.paths} as={row} key={row}>
        <path {...s.SegmentPath({ path: row })}></path>
      </template>
      <path show={s.drawing}
        {...s.SegmentPath({ path: s.currentPath })}></path>
    </svg>
    <span show={s.empty && !s.drawing}
      {...s.Guide({ base: ui({ pointerEvents: "none", position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", textStyle: "body", color: tokens.color.text_muted }) })}>Sign here</span>
    <button show={!s.empty && !s.drawing}
      {...s.ClearTrigger("Clear signature", {
        base: `${button({ tone: "ghost", size: "sm" })} ${ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1, position: "absolute", right: tokens.spacing[2], top: tokens.spacing[2], transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate })}`,
      })}>Clear</button>
  </div>
  <input {...s.HiddenInput()} />
</div>

<div show={!s.empty} class={ui({ marginTop: tokens.spacing[4], display: "flex", flexDirection: "column", gap: tokens.spacing[2] })}>
  <strong class={ui({ fontWeight: 600 })}>Signature Preview</strong>
  <div class={ui({ position: "relative", height: tokens.spacing[24], width: "full", overflow: "hidden", borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_sunken })}>
    <svg {...s.Preview()}>
      <template for={s.paths} as={row} key={row}>
        <path {...s.SegmentPath({ path: row })}></path>
      </template>
    </svg>
  </div>
</div>
