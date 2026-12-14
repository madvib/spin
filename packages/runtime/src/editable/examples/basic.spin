<script lang="ts">
import { icon } from "@spinjs/spinnaret/runtime";
import {button, label} from "@spinjs/runtime/primitives";
import { ui } from "@spinjs/runtime";
import { tokens } from "@spinjs/theme/tokens";
  import { editable } from "@spinjs/runtime/editable";

  const s = editable({ value: "Ada Lovelace" });
</script>

<div {...s.Root({ base: ui({ width: "full" }) })}>
  <div class={ui({ marginBottom: tokens.spacing[1], display: "flex", alignItems: "center", justifyContent: "between", gap: tokens.spacing[2] })}>
    <label {...s.Label({ base: `${label()} ${ui({ transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate })}` })}>Display name</label>
  </div>

  <div {...s.Area({ base: ui({ position: "relative", borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, transitionProperty: ["box-shadow"], transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }) })}>
    <span show={!s.editing} {...s.Preview({
      base: ui({ display: "block", minWidth: 0, cursor: "text", paddingInline: tokens.spacing[2], paddingBlock: tokens.spacing[1], textStyle: "body", transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate, states: { hover: { color: tokens.color.primary } } }),
      hidden: ui({ visibility: "invisible" }),
    })}>{s.valueText}</span>
    <input show={s.editing} {...s.Input({
      base: `field-bare ${ui({ width: "full", paddingInline: tokens.spacing[2], paddingBlock: tokens.spacing[1], transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate, states: { placeholder: { color: tokens.color.text_muted } } })}`,
      hidden: ui({ visibility: "invisible" }),
    })} />
  </div>

  <div {...s.Control({ base: ui({ marginTop: tokens.spacing[2], display: "flex", alignItems: "center", gap: tokens.spacing[1] }) })}>
    <button {...s.EditTrigger({
      base: `${button({ tone: "secondary", size: "sm" })} ${ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1, display: "inline-flex" })}`,
      edit: ui({ display: "none" }),
    })}><span class={`${icon("edit", { size: "sm" })} ${ui({ textStyle: "caption" })}`} aria-hidden="true"></span></button>
    <button {...s.SubmitTrigger({
      base: `${button({ tone: "secondary", size: "sm" })} ${ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1, display: "inline-flex" })}`,
      preview: ui({ display: "none" }),
    })}><span class={`${icon("check", { size: "sm" })} ${ui({ textStyle: "caption" })}`} aria-hidden="true"></span></button>
    <button {...s.CancelTrigger({
      base: `${button({ tone: "secondary", size: "sm" })} ${ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1, display: "inline-flex" })}`,
      preview: ui({ display: "none" }),
    })}><span class={`${icon("close", { size: "sm" })} ${ui({ textStyle: "caption" })}`} aria-hidden="true"></span></button>
  </div>
</div>
