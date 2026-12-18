<script lang="ts">
import { stat } from "@spinjs/spin/primitives";
import { pct, translate, ui } from "@spinjs/spin";
import { tokens } from "@spinjs/theme/tokens";
import { angleSlider } from "@spinjs/spin/machines";

const angle = angleSlider({ value: "121", ariaLabel: "Angle" });
</script>

<div {...angle.Root({ base: ui({ marginInline: "auto", display: "flex", width: "full", maxWidth: tokens.spacing[60], justifyContent: "center" }) })}>
  <div {...angle.Control({ base: ui({ position: "relative", display: "flex", width: "full", aspectRatio: 1, alignItems: "center", justifyContent: "center" }) })}>
    <svg class={ui({ position: "absolute", inset: 0, height: "full", width: "full", rotate: -90 })} viewBox="0 0 200 200"
      aria-hidden="true">
      <circle cx="100" cy="100" r="80" class={ui({ fill: "none", stroke: tokens.color.surface_sunken })}
        stroke-width="20" />
      <circle cx="100" cy="100" r="80" class={ui({ fill: "none", stroke: tokens.color.primary })}
        stroke-width="20" stroke-linecap="round"
        stroke-dasharray={502.65}
        stroke-dashoffset={502.65 * (1 - angle.value / 360)} />
    </svg>
    <span {...angle.Thumb({
      base: ui({ position: "absolute", height: tokens.spacing[7], width: tokens.spacing[7], translate: translate(pct(-50), pct(-50)), borderRadius: tokens.radius.full, borderWidth: tokens.border.width_2, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface }),
      disabled: ui({ opacity: 0.5 }),
    })}></span>
    <span {...angle.ValueText({ base: ui({ display: "flex", flexDirection: "column", alignItems: "center" }) })}>
      <span
        class={stat().value}>{angle.value}°</span>
      <span class={ui({ textStyle: "caption", color: tokens.color.text_muted })}>degrees</span>
    </span>
  </div>
  <input {...angle.HiddenInput()} />
</div>
