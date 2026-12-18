<script lang="ts">
import { icon } from "@spinjs/spinnaret/runtime";
import { button, field, label } from "@spinjs/spin/primitives";
import { cx, outset, rem, ui } from "@spinjs/spin";
import { tokens } from "@spinjs/theme/tokens";
import { numberInput } from "@spinjs/spin/machines";

const num = numberInput({
  defaultValue: "5",
  step: "1",
  min: "0",
  max: "10",
  clampValueOnBlur: true,
});
</script>

<div {...num.Root({ base: ui({ width: rem(12), maxWidth: "full" }) })}>
  <label {...num.Label({
    base: `${label()} ${ui({ display: "block", marginBottom: tokens.spacing[1], transitionProperty: ["opacity"], transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate })}`,
    disabled: ui({ opacity: 0.5 }),
  })}>Rating (0-10)</label>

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

  <div class={ui({ marginTop: tokens.spacing[2], display: "flex", justifyContent: "between", textStyle: "caption", color: tokens.color.text_muted })}>
    <span>Min: 0</span>
    <span>Max: 10</span>
  </div>
</div>
