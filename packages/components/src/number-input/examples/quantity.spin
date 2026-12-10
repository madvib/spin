<script lang="ts">
import { icon } from "spin/icons";
import {button, label} from "@spinjs/components/primitives";
import { cx, outset, ui } from "@spinjs/components/styles";
import { tokens } from "spin/tokens";
import { numberInput } from "../number-input.presentation.ts";

const s = numberInput({ defaultValue: "1", step: "1", min: "0" });
</script>

<div {...s.Root({ base: ui({ width: "full" }) })}>
  <div class={ui({ marginBottom: tokens.spacing[1], display: "flex", alignItems: "center", justifyContent: "between", gap: tokens.spacing[2] })}>
    <label {...s.Label({
      base: `${label()} ${ui({ display: "block", transitionProperty: ["opacity"], transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate })}`,
      disabled: ui({ opacity: 0.5 }),
    })}>Amount</label>
    <span {...s.ValueText({ base: ui({ textStyle: "caption", color: tokens.color.text_muted, fontVariantNumeric: "tabular-nums", transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast }) })}>{s.value}</span>
  </div>

  <div {...s.Control({
    base: ui({ position: "relative", display: "inline-flex", height: tokens.spacing[7], width: "full", alignItems: "center", overflow: "hidden", borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, textStyle: "body", whiteSpace: "nowrap", transitionProperty: "all", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate, states: { focusWithin: { boxShadow: outset(0, 0, 0, 2, tokens.color.border_strong) } } }),
    disabled: ui({ opacity: 0.5 }),
  })}>
    <button {...s.DecrementTrigger({
      base: cx(button({ tone: "secondary", size: "sm" }), ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1 })),
      disabled: ui({ cursor: "not-allowed", opacity: 0.5 }),
    })}><span aria-hidden="true"><span class={`${icon("minus", { size: "sm" })} ${ui({ textStyle: "caption" })}`} aria-hidden="true"></span></span></button>
    <input {...s.Input({
      base: `field-bare ${ui({ height: "full", width: "full", flexGrow: 1, textAlign: "center", fontVariantNumeric: "tabular-nums" })}`,
      disabled: ui({ opacity: 0.5 }),
      focused: ui({ boxShadow: "none" }),
    })} />
    <button {...s.IncrementTrigger({
      base: cx(button({ tone: "secondary", size: "sm" }), ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1 })),
      disabled: ui({ cursor: "not-allowed", opacity: 0.5 }),
    })}><span aria-hidden="true"><span class={`${icon("plus", { size: "sm" })} ${ui({ textStyle: "caption" })}`} aria-hidden="true"></span></span></button>
  </div>

  <div class={ui({ textStyle: "caption", color: tokens.color.text_muted })}>Enter number of items</div>
</div>
