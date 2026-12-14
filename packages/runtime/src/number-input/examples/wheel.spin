<script lang="ts">
import { icon } from "@spinjs/spinnaret/runtime";
import {button, field, label} from "@spinjs/runtime/primitives";
import { cx, outset, rem, ui } from "@spinjs/runtime";
import { tokens } from "@spinjs/theme/tokens";
import { numberInput } from "@spinjs/runtime/number-input";

const s = numberInput({
  defaultValue: "100",
  step: "10",
  min: "0",
  max: "1000",
  allowMouseWheel: true,
});
</script>

<div {...s.Root({ base: ui({ width: rem(12), maxWidth: "full" }) })}>
  <label {...s.Label({
    base: `${label()} ${ui({ display: "block", marginBottom: tokens.spacing[1], transitionProperty: ["opacity"], transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate })}`,
    disabled: ui({ opacity: 0.5 }),
  })}>Volume Level</label>

  <div {...s.Control({
    base: ui({ display: "flex", alignItems: "stretch", height: tokens.height.control, width: "full", overflow: "hidden", borderRadius: tokens.radius.control, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border_strong, backgroundColor: tokens.color.field, textStyle: "body-sm", transitionProperty: "all", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate, states: { focusWithin: { boxShadow: outset(0, 0, 0, 2, tokens.color.border_strong) } } }),
    disabled: ui({ opacity: 0.5 }),
  })}>
    <button {...s.DecrementTrigger({
      base: cx(button({ tone: "ghost", size: "icon" }), ui({ height: "full", paddingInline: 0, flexShrink: 0 })),
      disabled: ui({ cursor: "not-allowed", opacity: 0.5 }),
    })}><span aria-hidden="true"><span class={`${icon("minus", { size: "sm" })} ${ui({ textStyle: "caption" })}`} aria-hidden="true"></span></span></button>
    <input {...s.Input({
      base: cx(field({ bare: "true" }), ui({ flex: 1, minWidth: 0, height: "full", paddingInline: tokens.spacing[1], textAlign: "center", cursor: "text", fontVariantNumeric: "tabular-nums" })),
      disabled: ui({ opacity: 0.5 }),
      focused: ui({ boxShadow: "none" }),
      invalid: ui({ color: tokens.color.semantic.error }),
    })} />
    <button {...s.IncrementTrigger({
      base: cx(button({ tone: "ghost", size: "icon" }), ui({ height: "full", paddingInline: 0, flexShrink: 0 })),
      disabled: ui({ cursor: "not-allowed", opacity: 0.5 }),
    })}><span aria-hidden="true"><span class={`${icon("plus", { size: "sm" })} ${ui({ textStyle: "caption" })}`} aria-hidden="true"></span></span></button>
  </div>

  <div class={ui({ marginTop: tokens.spacing[2], display: "flex", alignItems: "center", gap: tokens.spacing[1], textStyle: "caption", color: tokens.color.text_muted })}>
    <span class={`${icon("mouse-pointer", { size: "sm" })} ${ui({ textStyle: "caption" })}`} aria-hidden="true"></span>
    <span>Focus and use mouse wheel to change</span>
  </div>
</div>
