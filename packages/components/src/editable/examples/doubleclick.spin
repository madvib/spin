<script lang="ts">
import { label } from "@spinjs/components/primitives";
import { icon } from "spin/icons";
import { ui } from "@spinjs/components/styles";
import { tokens } from "spin/tokens";
  import { editable } from "../editable.presentation.ts";

  const s = editable({ value: "Double-click me to edit", placeholder: "Double-click to edit…", activationMode: "dblclick" });
</script>

<div {...s.Root({ base: ui({ width: "full" }) })}>
  <div class={ui({ marginBottom: tokens.spacing[1], display: "flex", alignItems: "center", gap: tokens.spacing[2] })}>
    <span class={`${icon("mouse-pointer-2", { size: "sm" })} ${ui({ color: tokens.color.text_muted })}`} aria-hidden="true"></span>
    <label {...s.Label({ base: `${label()} ${ui({ transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate })}` })}>Double-click me to edit</label>
  </div>

  <div {...s.Area({ base: ui({ position: "relative", borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, transitionProperty: ["box-shadow"], transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }) })}>
    <span show={!s.editing} {...s.Preview({ base: ui({ display: "block", minWidth: 0, cursor: "text", paddingInline: tokens.spacing[2], paddingBlock: tokens.spacing[1], textStyle: "body", transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate, states: { hover: { color: tokens.color.primary } } }) })}>{s.valueText}</span>
    <input show={s.editing} {...s.Input({ base: `field-bare ${ui({ width: "full", paddingInline: tokens.spacing[2], paddingBlock: tokens.spacing[1], transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate, states: { placeholder: { color: tokens.color.text_muted } } })}` })} />
  </div>

  <p class={ui({ color: tokens.color.text_muted })}>Double-click the text above to start editing</p>
</div>
