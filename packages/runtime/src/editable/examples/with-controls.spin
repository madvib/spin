<script lang="ts">
import { button, label } from "@spinjs/spin/primitives";
import { ui } from "@spinjs/spin";
import { tokens } from "@spinjs/theme/tokens";
import { editable } from "@spinjs/spin/machines";

const edit = editable({ value: "Release v0.1.0 candidate" });
</script>

<div {...edit.Root({ base: ui({ width: "full", maxWidth: tokens.breakpoint.md }) })}>
  <label {...edit.Label({ base: `${label()} ${ui({ display: "block" })}` })}>Release Tag</label>
  <div class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2] })}>
    <div {...edit.Area({ base: ui({ minWidth: 0, flex: 1, borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised }) })}>
      <span show={!edit.editing} {...edit.Preview({ base: ui({ display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", cursor: "text", paddingInline: tokens.spacing[3], paddingBlock: tokens.spacing[1], textStyle: "body" }), hidden: ui({ visibility: "invisible" }) })}>{edit.valueText}</span>
      <input show={edit.editing} {...edit.Input({ base: `field-bare ${ui({ width: "full", paddingInline: tokens.spacing[3], paddingBlock: tokens.spacing[1] })}`, hidden: ui({ visibility: "invisible" }) })} />
    </div>
    <div {...edit.Control({ base: ui({ display: "flex", flexShrink: 0, alignItems: "center", gap: tokens.spacing[1] }) })}>
      <button {...edit.EditTrigger({ base: `${button({ tone: "secondary", size: "sm" })} ${ui({ display: "inline-flex" })}`, edit: ui({ display: "none" }) })}>Edit</button>
      <button {...edit.SubmitTrigger({ base: `${button({ size: "sm" })} ${ui({ display: "inline-flex" })}`, preview: ui({ display: "none" }) })}>Save</button>
      <button {...edit.CancelTrigger({ base: `${button({ tone: "secondary", size: "sm" })} ${ui({ display: "inline-flex" })}`, preview: ui({ display: "none" }) })}>Cancel</button>
    </div>
  </div>
</div>
