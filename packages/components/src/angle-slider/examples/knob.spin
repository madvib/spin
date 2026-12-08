<script lang="ts">
import { pct, rem, translate, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";
import { angleSlider } from "../angle-slider.presentation.ts";

const s = angleSlider({ value: "121", ariaLabel: "Angle" });
</script>

<div {...s.Root({ base: ui({ marginInline: "auto", display: "flex", width: "full", maxWidth: rem(20), flexDirection: "column", alignItems: "center", gap: tokens.spacing[4] }) })}>
  <div {...s.Control({ base: ui({ position: "relative", display: "flex", height: rem(15), width: rem(15), alignItems: "center", justifyContent: "center" }) })}>
    <svg class={ui({ position: "absolute", inset: 0, height: "full", width: "full", rotate: -90 })} viewBox="0 0 200 200"
      aria-hidden="true">
      <circle cx="100" cy="100" r="80" class={ui({ fill: "none", stroke: tokens.color.surface_sunken })}
        stroke-width="20" />
      <circle cx="100" cy="100" r="80" class={ui({ fill: "none", stroke: tokens.color.primary })}
        stroke-width="20" stroke-linecap="round"
        stroke-dasharray={502.65}
        stroke-dashoffset={502.65 * (1 - s.value / 360)} />
    </svg>
    <span {...s.Thumb({
      base: ui({ position: "absolute", height: rem(1.75), width: rem(1.75), translate: translate(pct(-50), pct(-50)), borderRadius: tokens.radius.full, borderWidth: tokens.border.width_2, borderStyle: "solid", borderColor: tokens.color.border, borderStyle: "solid", borderColor: tokens.color.primary, backgroundColor: tokens.color.surface }),
      disabled: ui({ opacity: 0.5 }),
    })}></span>
    <span {...s.ValueText({ base: ui({ display: "flex", flexDirection: "column", alignItems: "center" }) })}>
      <span
        class={`stat-value ${ui({ fontVariantNumeric: "tabular-nums" })}`}>{s.value}°</span>
      <span class={ui({ textStyle: "caption", color: tokens.color.text_muted })}>degrees</span>
    </span>
  </div>
  <input {...s.HiddenInput()} />
</div>
