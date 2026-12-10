<script lang="ts">
import { icon } from "spin/icons";
import {button, label} from "@spinjs/components/primitives";
import { cx, outset, rem, ui } from "@spinjs/components/styles";
import { tokens } from "spin/tokens";
import { numberInput } from "../number-input.presentation.ts";

const s = numberInput({
  defaultValue: "100",
  step: "10",
  min: "0",
  max: "1000",
  allowMouseWheel: true,
});
</script>

<div {...s.Root({ base: ui({ width: "full" }) })}>
  <div class={ui({ marginBottom: tokens.spacing[1], display: "flex", alignItems: "center", justifyContent: "between", gap: tokens.spacing[2] })}>
    <label {...s.Label({
      base: `${label()} ${ui({ display: "block", transitionProperty: ["opacity"], transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate })}`,
      disabled: ui({ opacity: 0.5 }),
    })}>Volume Level</label>
    <span {...s.ValueText({ base: ui({ textStyle: "caption", color: tokens.color.text_muted, fontVariantNumeric: "tabular-nums", transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast }) })}>{s.value}</span>
  </div>

  <div {...s.Control({ base: ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2] }) })}>
    <button {...s.DecrementTrigger({
      base: cx(button({ tone: "secondary", size: "sm" }), ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1 })),
      disabled: ui({ cursor: "not-allowed", opacity: 0.5 }),
    })}><span aria-hidden="true"><span class={`${icon("minus", { size: "sm" })} ${ui({ textStyle: "caption" })}`} aria-hidden="true"></span></span></button>
    <input {...s.Input({
      base: ui({ width: rem(5), fontVariantNumeric: "tabular-nums" }),
      disabled: ui({ opacity: 0.5 }),
      focused: ui({ boxShadow: outset(0, 0, 0, 2, tokens.color.border_strong) }),
      invalid: ui({ borderColor: tokens.color.border_strong, color: tokens.color.primary }),
    })} />
    <button {...s.IncrementTrigger({
      base: cx(button({ tone: "secondary", size: "sm" }), ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1 })),
      disabled: ui({ cursor: "not-allowed", opacity: 0.5 }),
    })}><span aria-hidden="true"><span class={`${icon("plus", { size: "sm" })} ${ui({ textStyle: "caption" })}`} aria-hidden="true"></span></span></button>
  </div>

  <div class={ui({ marginTop: tokens.spacing[2], display: "flex", alignItems: "center", gap: tokens.spacing[1], textStyle: "caption", color: tokens.color.text_muted })}>
    <span class={`${icon("mouse-pointer", { size: "sm" })} ${ui({ textStyle: "caption" })}`} aria-hidden="true"></span>
    <span>Focus and use mouse wheel to change</span>
  </div>
</div>
