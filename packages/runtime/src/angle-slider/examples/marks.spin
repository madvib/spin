<script lang="ts">
import { stat } from "@spinjs/runtime/primitives";
import { pct, translateX, ui } from "@spinjs/runtime";
import { tokens } from "@spinjs/theme/tokens";
import { angleSlider } from "@spinjs/runtime/angle-slider";

const s = angleSlider({ value: "45", step: "10", ariaLabel: "Angle" });
</script>

<div {...s.Root({ base: ui({ marginInline: "auto", display: "flex", width: "full", maxWidth: tokens.spacing[60], justifyContent: "center" }) })}>
  <div {...s.Control({ base: ui({ position: "relative", display: "flex", width: "full", aspectRatio: 1, alignItems: "center", justifyContent: "center", borderRadius: tokens.radius.full, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised }) })}>
    <span {...s.Thumb({ needle: true }, { base: ui({ pointerEvents: "none", position: "absolute", insetBlock: 0, left: "1/2", width: 2, translate: translateX(pct(-50)) }), disabled: ui({ opacity: 0.5 }) })}>
      <span
        class={ui({ position: "absolute", insetInline: 0, top: 0, display: "block", height: pct(17), borderRadius: tokens.radius.full, backgroundColor: tokens.color.primary })}
        aria-hidden="true"></span>
    </span>
    <div {...s.MarkerGroup({ base: ui({ pointerEvents: "none", position: "absolute", inset: 1 }) })}>
      <template for={s.getMarkers()} as={row} key={row}>
        <span {...s.Marker({ value: row, diameter: true }, { base: ui({ position: "absolute", insetBlock: 0, left: "1/2", width: 2, translate: translateX(pct(-50)) }) })}>
          <span {...s.MarkerTick(row, {
            base: ui({ position: "absolute", insetInline: 0, top: pct(6), display: "block", height: pct(11), borderRadius: tokens.radius.full }),
            overValue: ui({ backgroundColor: tokens.color.border_strong }),
            underValue: ui({ backgroundColor: tokens.color.semantic.success }),
            atValue: ui({ backgroundColor: tokens.color.primary }),
          })}></span>
        </span>
      </template>
    </div>
    <span {...s.ValueText({ base: ui({ display: "flex", flexDirection: "column", alignItems: "center" }) })}>
      <span
        class={stat().value}>{s.value}°</span>
      <span class={ui({ textStyle: "caption", color: tokens.color.text_muted })}>degrees</span>
    </span>
  </div>
  <input {...s.HiddenInput()} />
</div>
