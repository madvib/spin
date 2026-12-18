<script lang="ts">
import { label } from "@spinjs/spin/primitives";
import { icon } from "@spinjs/spinnaret/runtime";
import { ui } from "@spinjs/spin";
import { tokens } from "@spinjs/theme/tokens";
import { editable } from "@spinjs/spin/machines";

const edit = editable({
  value: "Design review notes",
  placeholder: "Type a note…",
  activationMode: "dblclick",
});
</script>

<div {...edit.Root({ base: ui({ width: "full" }) })}>
  <div class={ui({ marginBottom: tokens.spacing[1], display: "flex", alignItems: "center", gap: tokens.spacing[2] })}>
    <span class={`${icon("mouse-pointer-2", { size: "sm" })} ${ui({ color: tokens.color.text_muted })}`} aria-hidden="true"></span>
    <label {...edit.Label({ base: `${label()} ${ui({ transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate })}` })}>Double-click to edit</label>
  </div>

  <div {...edit.Area({ base: ui({ position: "relative", borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, transitionProperty: ["box-shadow"], transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }) })}>
    <span show={!edit.editing} {...edit.Preview({ base: ui({ display: "block", minWidth: 0, cursor: "text", paddingInline: tokens.spacing[2], paddingBlock: tokens.spacing[1], textStyle: "body", transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate, states: { hover: { color: tokens.color.primary } } }), hidden: ui({ visibility: "invisible" }) })}>{edit.valueText}</span>
    <input show={edit.editing} {...edit.Input({ base: `field-bare ${ui({ width: "full", paddingInline: tokens.spacing[2], paddingBlock: tokens.spacing[1], transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate, states: { placeholder: { color: tokens.color.text_muted } } })}`, hidden: ui({ visibility: "invisible" }) })} />
  </div>
</div>
