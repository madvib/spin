<script lang="ts">
import { icon } from "@spinjs/spinnaret/runtime";
import { button, field, label } from "@spinjs/spin/primitives";
import { cx, outset, rem, ui } from "@spinjs/spin";
import { tokens } from "@spinjs/theme/tokens";
import { numberInput } from "@spinjs/spin/machines";

const num = numberInput({ defaultValue: "42", step: "1" });
</script>

<div {...num.Root({ base: ui({ width: rem(12), maxWidth: "full" }) })}>
  <label {...num.Label({
    base: `${label()} ${ui({ display: "block", marginBottom: tokens.spacing[1], transitionProperty: ["opacity"], transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate })}`,
    disabled: ui({ opacity: 0.5 }),
  })}>Interactive Value</label>

  <div {...num.Control({
    base: ui({ display: "flex", alignItems: "stretch", height: tokens.height.control, width: "full", overflow: "hidden", borderRadius: tokens.radius.control, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border_strong, backgroundColor: tokens.color.field, textStyle: "body-sm", transitionProperty: "all", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate, states: { focusWithin: { boxShadow: outset(0, 0, 0, 2, tokens.color.border_strong) } } }),
    disabled: ui({ opacity: 0.5 }),
  })}>
    <button {...num.DecrementTrigger({
      base: cx(button({ tone: "ghost", size: "icon" }), ui({ height: "full", paddingInline: 0, flexShrink: 0 })),
      disabled: ui({ cursor: "not-allowed", opacity: 0.5 }),
    })}><span aria-hidden="true"><span class={`${icon("minus", { size: "sm" })} ${ui({ textStyle: "caption" })}`} aria-hidden="true"></span></span></button>
    <input {...num.Input({
      base: cx(field({ bare: "true" }), ui({ flex: 1, minWidth: 0, height: "full", paddingInline: tokens.spacing[1], textAlign: "center", cursor: "text", fontVariantNumeric: "tabular-nums" })),
      disabled: ui({ opacity: 0.5 }),
      focused: ui({ boxShadow: "none" }),
      invalid: ui({ color: tokens.color.semantic.error }),
    })} />
    <button {...num.IncrementTrigger({
      base: cx(button({ tone: "ghost", size: "icon" }), ui({ height: "full", paddingInline: 0, flexShrink: 0 })),
      disabled: ui({ cursor: "not-allowed", opacity: 0.5 }),
    })}><span aria-hidden="true"><span class={`${icon("plus", { size: "sm" })} ${ui({ textStyle: "caption" })}`} aria-hidden="true"></span></span></button>
  </div>

  <div {...num.Scrubber({
    base: ui({ position: "relative", width: "full", marginTop: tokens.spacing[2], height: rem(1.25), userSelect: "none", touchAction: "none", borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }),
    disabled: ui({ opacity: 0.5 }),
    scrubbing: ui({ borderColor: tokens.color.border_strong, backgroundColor: tokens.color.surface }),
  })}>
    <span
      class={ui({ pointerEvents: "none", position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "between", paddingInline: tokens.spacing[2], textStyle: "caption", color: tokens.color.text_muted, transitionProperty: ["opacity"], transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate })}
      aria-hidden="true"><span class={`${icon("chevron-left", { size: "sm" })} ${ui({ textStyle: "caption" })}`} aria-hidden="true"></span><span class={`${icon("move-horizontal", { size: "sm" })} ${ui({ textStyle: "caption" })}`} aria-hidden="true"></span><span class={`${icon("chevron-right", { size: "sm" })} ${ui({ textStyle: "caption" })}`} aria-hidden="true"></span></span>
    <span {...num.Cursor({
      base: ui({ pointerEvents: "none", position: "fixed", zIndex: 50, height: tokens.spacing[5], width: tokens.spacing[5], borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, textAlign: "center", textStyle: "caption", boxShadow: tokens.shadow.lg, transitionProperty: ["opacity"], transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }),
    })}><span aria-hidden="true"><span class={`${icon("move-horizontal", { size: "sm" })} ${ui({ textStyle: "caption" })}`} aria-hidden="true"></span></span></span>
  </div>

  <div class={ui({ marginTop: tokens.spacing[1], textStyle: "caption", color: tokens.color.text_muted })}>Drag sideways to scrub the value</div>
</div>
