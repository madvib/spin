<script lang="ts">
import { label } from "@spinjs/spin/primitives";
import { ui } from "@spinjs/spin";
import { tokens } from "@spinjs/theme/tokens";
import { editable } from "@spinjs/spin/machines";

const edit = editable({ value: "Click to edit inline note" });
</script>

<div {...edit.Root({ base: ui({ width: "full", maxWidth: tokens.breakpoint.md }) })}>
  <label {...edit.Label({ base: `${label()} ${ui({ marginBottom: tokens.spacing[1], display: "block" })}` })}>Inline Note</label>
  <div {...edit.Area({ base: ui({ position: "relative", borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised }) })}>
    <span show={!edit.editing} {...edit.Preview({ base: ui({ display: "block", minWidth: 0, cursor: "text", paddingInline: tokens.spacing[3], paddingBlock: tokens.spacing[1], textStyle: "body", states: { hover: { color: tokens.color.primary } } }), hidden: ui({ visibility: "invisible" }) })}>{edit.valueText}</span>
    <input show={edit.editing} {...edit.Input({ base: `field-bare ${ui({ width: "full", paddingInline: tokens.spacing[3], paddingBlock: tokens.spacing[1] })}`, hidden: ui({ visibility: "invisible" }) })} />
  </div>
</div>
