<script lang="ts">
import { icon } from "@spinjs/spinnaret/runtime";
import { button, label } from "@spinjs/spin/primitives";
import { ui } from "@spinjs/spin";
import { tokens } from "@spinjs/theme/tokens";
import { editable } from "@spinjs/spin/machines";

const edit = editable({ value: "Principal Systems Architect" });
</script>

<div {...edit.Root({ base: ui({ width: "full", maxWidth: tokens.breakpoint.md, borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[4] }) })}>
  <div class={ui({ display: "flex", alignItems: "center", justifyContent: "between", gap: tokens.spacing[2] })}>
    <label {...edit.Label({ base: `${label()} ${ui({ textTransform: "uppercase" })}` })}>Role Title</label>
    <div {...edit.Control({ base: ui({ display: "flex", alignItems: "center", gap: tokens.spacing[1] }) })}>
      <button {...edit.EditTrigger({ base: `${button({ tone: "secondary", size: "sm" })} ${ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1, display: "inline-flex" })}`, edit: ui({ display: "none" }) })}><span class={`${icon("edit", { size: "sm" })} ${ui({ textStyle: "caption" })}`} aria-hidden="true"></span></button>
      <button {...edit.SubmitTrigger({ base: `${button({ tone: "secondary", size: "sm" })} ${ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1, display: "inline-flex" })}`, preview: ui({ display: "none" }) })}><span class={`${icon("check", { size: "sm" })} ${ui({ textStyle: "caption" })}`} aria-hidden="true"></span></button>
      <button {...edit.CancelTrigger({ base: `${button({ tone: "secondary", size: "sm" })} ${ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1, display: "inline-flex" })}`, preview: ui({ display: "none" }) })}><span class={`${icon("close", { size: "sm" })} ${ui({ textStyle: "caption" })}`} aria-hidden="true"></span></button>
    </div>
  </div>
  <div {...edit.Area({ base: ui({ marginTop: tokens.spacing[1], borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: "transparent" }) })}>
    <span show={!edit.editing} {...edit.Preview({ base: ui({ display: "block", cursor: "text", paddingBlock: tokens.spacing[1], textStyle: "body-emphasized" }), hidden: ui({ visibility: "invisible" }) })}>{edit.valueText}</span>
    <input show={edit.editing} {...edit.Input({ base: `field-bare ${ui({ width: "full", paddingBlock: tokens.spacing[1] })}`, hidden: ui({ visibility: "invisible" }) })} />
  </div>
</div>
