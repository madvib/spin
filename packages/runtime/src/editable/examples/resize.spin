<script lang="ts">
import { label } from "@spinjs/spin/primitives";
import { icon } from "@spinjs/spinnaret/runtime";
import { ui } from "@spinjs/spin";
import { tokens } from "@spinjs/theme/tokens";
import { editable } from "@spinjs/spin/machines";

const edit = editable({
  value: "Short text",
  placeholder: "Type a longer message…",
  autoResize: true,
});
</script>

<div {...edit.Root({ base: ui({ width: "fit", maxWidth: "full" }) })}>
  <div class={ui({ marginBottom: tokens.spacing[1], display: "flex", alignItems: "center", gap: tokens.spacing[2] })}>
    <span class={`${icon("align-left", { size: "sm" })} ${ui({ color: tokens.color.text_muted })}`} aria-hidden="true"></span>
    <label {...edit.Label({ base: `${label()} ${ui({ transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate })}` })}>Short text</label>
  </div>

  <div {...edit.Area({ base: ui({ position: "relative", display: "grid", borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, transitionProperty: ["box-shadow"], transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }) })}>
    <span {...edit.Preview({
      base: ui({ gridColumn: 1, gridRow: 1, display: "block", minWidth: 0, cursor: "text", paddingInline: tokens.spacing[2], paddingBlock: tokens.spacing[1], textStyle: "body", transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate, states: { hover: { color: tokens.color.primary } } }),
      edit: ui({ visibility: "invisible" }),
    })}>{edit.valueText}</span>
    <input show={edit.editing} {...edit.Input({ base: `field-bare ${ui({ gridColumn: 1, gridRow: 1, minWidth: 0, backgroundColor: "transparent", paddingInline: tokens.spacing[2], paddingBlock: tokens.spacing[1], outlineWidth: tokens.focus.width, outlineStyle: "solid", outlineColor: "transparent", transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate, states: { placeholder: { color: tokens.color.text_muted } } })}` })} />
  </div>

  <p class={ui({ color: tokens.color.text_muted })}>Click to edit • The field grows as you type</p>
</div>
