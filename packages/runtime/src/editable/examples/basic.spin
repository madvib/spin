<script lang="ts">
import { icon } from "@spinjs/spinnaret/runtime";
import { button, label } from "@spinjs/spin/primitives";
import { ui } from "@spinjs/spin";
import { tokens } from "@spinjs/theme/tokens";
import { editable } from "@spinjs/spin/machines";

const edit = editable({ value: "Ada Lovelace" });
</script>

<div {...edit.Root({ base: ui({ width: "full" }) })}>
  <div class={ui({ marginBottom: tokens.spacing[1], display: "flex", alignItems: "center", justifyContent: "between", gap: tokens.spacing[2] })}>
    <label {...edit.Label({ base: `${label()} ${ui({ transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate })}` })}>Display name</label>
  </div>

  <div {...edit.Area({ base: ui({ position: "relative", borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, transitionProperty: ["box-shadow"], transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }) })}>
    <span show={!edit.editing} {...edit.Preview({
      base: ui({ display: "block", minWidth: 0, cursor: "text", paddingInline: tokens.spacing[2], paddingBlock: tokens.spacing[1], textStyle: "body", transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate, states: { hover: { color: tokens.color.primary } } }),
      hidden: ui({ visibility: "invisible" }),
    })}>{edit.valueText}</span>
    <input show={edit.editing} {...edit.Input({
      base: `field-bare ${ui({ width: "full", paddingInline: tokens.spacing[2], paddingBlock: tokens.spacing[1], transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate, states: { placeholder: { color: tokens.color.text_muted } } })}`,
      hidden: ui({ visibility: "invisible" }),
    })} />
  </div>

  <div {...edit.Control({ base: ui({ marginTop: tokens.spacing[2], display: "flex", alignItems: "center", gap: tokens.spacing[1] }) })}>
    <button {...edit.EditTrigger({
      base: `${button({ tone: "secondary", size: "sm" })} ${ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1, display: "inline-flex" })}`,
      edit: ui({ display: "none" }),
    })}><span class={`${icon("edit", { size: "sm" })} ${ui({ textStyle: "caption" })}`} aria-hidden="true"></span></button>
    <button {...edit.SubmitTrigger({
      base: `${button({ tone: "secondary", size: "sm" })} ${ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1, display: "inline-flex" })}`,
      preview: ui({ display: "none" }),
    })}><span class={`${icon("check", { size: "sm" })} ${ui({ textStyle: "caption" })}`} aria-hidden="true"></span></button>
    <button {...edit.CancelTrigger({
      base: `${button({ tone: "secondary", size: "sm" })} ${ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1, display: "inline-flex" })}`,
      preview: ui({ display: "none" }),
    })}><span class={`${icon("close", { size: "sm" })} ${ui({ textStyle: "caption" })}`} aria-hidden="true"></span></button>
  </div>
</div>
