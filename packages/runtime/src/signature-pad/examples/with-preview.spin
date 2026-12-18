<script lang="ts">
import { button, label } from "@spinjs/spin/primitives";
import { ui } from "@spinjs/spin";
import { tokens } from "@spinjs/theme/tokens";
import { signaturePad } from "@spinjs/spin/machines";

const pad = signaturePad({});
</script>
<div {...pad.Root({ base: ui({ width: "full" }) })}>
  <label {...pad.Label({ base: `${label()} ${ui({ display: "block" })}` })}>Sign below</label>
  <div {...pad.Control({
    base: ui({ position: "relative", height: tokens.spacing[60], width: "full", touchAction: "none", overflow: "hidden", borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface, userSelect: "none", transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }),
    disabled: ui({ opacity: 0.5 }),
  })}>
    <svg {...pad.Segment()}>
      <template for={pad.paths} as={row} key={row}>
        <path {...pad.SegmentPath({ path: row })}></path>
      </template>
      <path show={pad.drawing}
        {...pad.SegmentPath({ path: pad.currentPath })}></path>
    </svg>
    <span show={pad.empty && !pad.drawing}
      {...pad.Guide({ base: ui({ pointerEvents: "none", position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", textStyle: "body", color: tokens.color.text_muted }) })}>Sign here</span>
    <button show={!pad.empty && !pad.drawing}
      {...pad.ClearTrigger("Clear signature", {
        base: `${button({ tone: "ghost", size: "sm" })} ${ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1, position: "absolute", right: tokens.spacing[2], top: tokens.spacing[2], transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate })}`,
      })}>Clear</button>
  </div>
  <input {...pad.HiddenInput()} />
</div>

<div show={!pad.empty} class={ui({ marginTop: tokens.spacing[4], display: "flex", flexDirection: "column", gap: tokens.spacing[2] })}>
  <strong class={ui({ fontWeight: 600 })}>Signature Preview</strong>
  <div class={ui({ position: "relative", height: tokens.spacing[24], width: "full", overflow: "hidden", borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_sunken })}>
    <svg {...pad.Preview()}>
      <template for={pad.paths} as={row} key={row}>
        <path {...pad.SegmentPath({ path: row })}></path>
      </template>
    </svg>
  </div>
</div>
