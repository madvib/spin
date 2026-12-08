<script lang="ts">
import { outset, rem, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";
import { numberInput } from "../number-input.presentation.ts";

const s = numberInput({ defaultValue: "42", step: "1" });
</script>

<div {...s.Root({ base: ui({ width: tokens.spacing[64], maxWidth: "full" }) })}>
  <div class={ui({ marginBottom: tokens.spacing[1], display: "flex", alignItems: "center", justifyContent: "between", gap: tokens.spacing[2] })}>
    <label {...s.Label({
      base: ui({ transitionProperty: ["opacity"], transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }),
      disabled: ui({ opacity: 0.5 }),
    })}>Interactive Value</label>
    <span {...s.ValueText({ base: ui({ textStyle: "caption", color: tokens.color.text_muted, fontVariantNumeric: "tabular-nums", transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast }) })}>{s.value}</span>
  </div>

  <div {...s.Control({ base: ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2] }) })}>
    <button {...s.DecrementTrigger({
      base: "button-secondary button-icon-only button-sm",
      disabled: ui({ cursor: "not-allowed", opacity: 0.5 }),
    })}><span aria-hidden="true"><span class={`i-lucide-minus ${ui({ textStyle: "caption" })}`} aria-hidden="true"></span></span></button>
    <input {...s.Input({
      base: ui({ width: rem(5), fontVariantNumeric: "tabular-nums" }),
      disabled: ui({ opacity: 0.5 }),
      focused: ui({ boxShadow: outset(0, 0, 0, 2, tokens.color.border_strong) }),
      invalid: ui({ borderColor: tokens.color.border_strong, color: tokens.color.primary }),
    })} />
    <button {...s.IncrementTrigger({
      base: "button-secondary button-icon-only button-sm",
      disabled: ui({ cursor: "not-allowed", opacity: 0.5 }),
    })}><span aria-hidden="true"><span class={`i-lucide-plus ${ui({ textStyle: "caption" })}`} aria-hidden="true"></span></span></button>
  </div>

  <div {...s.Scrubber({
    base: ui({ position: "relative", marginTop: tokens.spacing[2], height: rem(1.25), userSelect: "none", touchAction: "none", borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }),
    disabled: ui({ opacity: 0.5 }),
    scrubbing: ui({ borderColor: tokens.color.border_strong, backgroundColor: tokens.color.surface }),
  })}>
    <span
      class={ui({ pointerEvents: "none", position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", gap: tokens.spacing[1], textStyle: "caption", color: tokens.color.text_muted, transitionProperty: ["opacity"], transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate })}
      aria-hidden="true"><span class={`i-lucide-chevron-left ${ui({ textStyle: "caption" })}`} aria-hidden="true"></span><span class={`i-lucide-chevron-right ${ui({ textStyle: "caption" })}`} aria-hidden="true"></span></span>
    <span {...s.Cursor({
      base: ui({ pointerEvents: "none", position: "fixed", zIndex: 50, height: tokens.spacing[5], width: tokens.spacing[5], borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, textAlign: "center", textStyle: "caption", boxShadow: tokens.shadow.lg, transitionProperty: ["opacity"], transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }),
    })}><span aria-hidden="true"><span class={`i-lucide-move-horizontal ${ui({ textStyle: "caption" })}`} aria-hidden="true"></span></span></span>
  </div>

  <div class={ui({ textStyle: "caption", color: tokens.color.text_muted })}>Drag the icon to scrub the value</div>
</div>
