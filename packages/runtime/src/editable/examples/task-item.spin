<script lang="ts">
import { icon } from "@spinjs/spinnaret/runtime";
import { button, hide } from "@spinjs/spin/primitives";
import { ui } from "@spinjs/spin";
import { tokens } from "@spinjs/theme/tokens";
import { editable } from "@spinjs/spin/machines";

const edit = editable({ value: "Finalize statechart transition audit" });
</script>

<div {...edit.Root({ base: ui({ display: "flex", width: "full", maxWidth: tokens.breakpoint.md, alignItems: "center", gap: tokens.spacing[3], borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, paddingInline: tokens.spacing[3], paddingBlock: tokens.spacing[2] }) })}>
  <span class={`${icon("check-circle-2", { size: "sm" })} ${ui({ flexShrink: 0, color: tokens.color.primary })}`} aria-hidden="true"></span>
  <span {...edit.Label({ base: hide() })}>Task</span>
  <div {...edit.Area({ base: ui({ minWidth: 0, flex: 1 }) })}>
    <span show={!edit.editing} {...edit.Preview({ base: ui({ display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", cursor: "text", textStyle: "body" }), hidden: ui({ visibility: "invisible" }) })}>{edit.valueText}</span>
    <input show={edit.editing} {...edit.Input({ base: `field-bare ${ui({ width: "full" })}`, hidden: ui({ visibility: "invisible" }) })} />
  </div>
  <div {...edit.Control({ base: ui({ display: "flex", flexShrink: 0, alignItems: "center", gap: tokens.spacing[1] }) })}>
    <button {...edit.EditTrigger({ base: `${button({ tone: "secondary", size: "sm" })} ${ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1, display: "inline-flex" })}`, edit: ui({ display: "none" }) })}><span class={`${icon("edit", { size: "sm" })} ${ui({ textStyle: "caption" })}`} aria-hidden="true"></span></button>
    <button {...edit.SubmitTrigger({ base: `${button({ tone: "secondary", size: "sm" })} ${ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1, display: "inline-flex" })}`, preview: ui({ display: "none" }) })}><span class={`${icon("check", { size: "sm" })} ${ui({ textStyle: "caption" })}`} aria-hidden="true"></span></button>
    <button {...edit.CancelTrigger({ base: `${button({ tone: "secondary", size: "sm" })} ${ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1, display: "inline-flex" })}`, preview: ui({ display: "none" }) })}><span class={`${icon("close", { size: "sm" })} ${ui({ textStyle: "caption" })}`} aria-hidden="true"></span></button>
  </div>
</div>
