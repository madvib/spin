<script lang="ts">
import { label, stat } from "@spinjs/spin/primitives";
import { add, pct, translate, translateX, ui } from "@spinjs/spin";
import { tokens } from "@spinjs/theme/tokens";
import { angleSlider } from "@spinjs/spin/machines";

const angle = angleSlider({ value: "121" });
</script>

<div {...angle.Root({ base: ui({ marginInline: "auto", display: "flex", width: "full", maxWidth: add(tokens.spacing[60], tokens.spacing[8], tokens.spacing[8]), flexDirection: "column", alignItems: "center" }) })}>
  <label {...angle.Label({ base: `${label()} ${ui({ marginBottom: tokens.spacing[2] })}` })}>Angle</label>
  <div class={ui({ position: "relative", width: "full", padding: tokens.spacing[8] })}>
    <div class={ui({ pointerEvents: "none", position: "absolute", inset: 0 })} aria-hidden="true">
      <span
        class={ui({ position: "absolute", translate: translate(pct(-50), pct(-50)), textStyle: "code", color: tokens.color.text_muted, left: pct(50), top: pct(5.3) })}>0°</span>
      <span
        class={ui({ position: "absolute", translate: translate(pct(-50), pct(-50)), textStyle: "code", color: tokens.color.text_muted, left: pct(81.6), top: pct(18.4) })}>45°</span>
      <span
        class={ui({ position: "absolute", translate: translate(pct(-50), pct(-50)), textStyle: "code", color: tokens.color.text_muted, left: pct(94.7), top: pct(50) })}>90°</span>
      <span
        class={ui({ position: "absolute", translate: translate(pct(-50), pct(-50)), textStyle: "code", color: tokens.color.text_muted, left: pct(81.6), top: pct(81.6) })}>135°</span>
      <span
        class={ui({ position: "absolute", translate: translate(pct(-50), pct(-50)), textStyle: "code", color: tokens.color.text_muted, left: pct(50), top: pct(94.7) })}>180°</span>
      <span
        class={ui({ position: "absolute", translate: translate(pct(-50), pct(-50)), textStyle: "code", color: tokens.color.text_muted, left: pct(18.4), top: pct(81.6) })}>225°</span>
      <span
        class={ui({ position: "absolute", translate: translate(pct(-50), pct(-50)), textStyle: "code", color: tokens.color.text_muted, left: pct(5.3), top: pct(50) })}>270°</span>
      <span
        class={ui({ position: "absolute", translate: translate(pct(-50), pct(-50)), textStyle: "code", color: tokens.color.text_muted, left: pct(18.4), top: pct(18.4) })}>315°</span>
    </div>
    <div {...angle.Control({ base: ui({ position: "relative", display: "flex", width: "full", aspectRatio: 1, alignItems: "center", justifyContent: "center", borderRadius: tokens.radius.full, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised }) })}>
      <span {...angle.Thumb({ needle: true }, { base: ui({ pointerEvents: "none", position: "absolute", insetBlock: 0, left: "1/2", width: 2, translate: translateX(pct(-50)) }), disabled: ui({ opacity: 0.5 }) })}>
        <span
          class={ui({ position: "absolute", insetInline: 0, top: 0, display: "block", height: pct(17), borderRadius: tokens.radius.full, backgroundColor: tokens.color.primary })}
          aria-hidden="true"></span>
      </span>
      <div {...angle.MarkerGroup({ base: ui({ pointerEvents: "none", position: "absolute", inset: 1 }) })}>
        <template for={angle.getMarkers()} as={row} key={row}>
          <span {...angle.Marker({ value: row, diameter: true }, { base: ui({ position: "absolute", insetBlock: 0, left: "1/2", width: 2, translate: translateX(pct(-50)) }) })}>
            <span {...angle.MarkerTick(row, {
              base: ui({ position: "absolute", insetInline: 0, top: pct(6), display: "block", height: pct(11), borderRadius: tokens.radius.full }),
              overValue: ui({ backgroundColor: tokens.color.border_strong }),
              underValue: ui({ backgroundColor: tokens.color.semantic.success }),
              atValue: ui({ backgroundColor: tokens.color.primary }),
            })}></span>
          </span>
        </template>
      </div>
      <span {...angle.ValueText({ base: ui({ display: "flex", flexDirection: "column", alignItems: "center" }) })}>
        <span
          class={stat().value}>{angle.value}°</span>
        <span class={ui({ textStyle: "caption", color: tokens.color.text_muted })}>degrees</span>
      </span>
    </div>
  </div>
  <input {...angle.HiddenInput()} />
</div>
