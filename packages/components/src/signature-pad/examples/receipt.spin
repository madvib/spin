<script lang="ts">
import { button, label } from "@spinjs/components/primitives";
import { ui } from "@spinjs/components/styles";
import { tokens } from "spin/tokens";
import { signaturePad } from "../signature-pad.presentation.ts";

const s = signaturePad({});
</script>
<div {...s.Root({ base: ui({ marginInline: "auto", width: "full", maxWidth: tokens.breakpoint.sm, borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[4], boxShadow: tokens.shadow.sm }) })}>
  <div
    class={ui({ marginBottom: tokens.spacing[3], display: "flex", alignItems: "center", justifyContent: "between", borderBottomWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, paddingBottom: tokens.spacing[3] })}>
    <div>
      <span class={ui({ display: "block", textStyle: "caption", color: tokens.color.text_muted })}>Merchant Receipt #4821</span>
      <span
        class={ui({ textStyle: "label" })}>Cloud Compute — Annual</span>
    </div>
    <span class={ui({ textStyle: "code" })}>$1,240.00</span>
  </div>
  <label {...s.Label({ base: `${label()} ${ui({ marginBottom: tokens.spacing[1], display: "block" })}` })}>Cardholder Signature</label>
  <div {...s.Control({
    base: ui({ position: "relative", height: tokens.spacing[36], width: "full", touchAction: "none", overflow: "hidden", borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface, userSelect: "none", transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }),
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
      {...s.Guide({ base: ui({ pointerEvents: "none", position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", textStyle: "caption", color: tokens.color.text_muted }) })}>Sign to authorize payment</span>
    <button show={!s.empty && !s.drawing}
      {...s.ClearTrigger("Clear signature", {
        base: `${button({ tone: "ghost", size: "sm" })} ${ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1, position: "absolute", right: tokens.spacing[2], top: tokens.spacing[2], transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate })}`,
      })}>Clear</button>
  </div>
  <input {...s.HiddenInput()} />
</div>
