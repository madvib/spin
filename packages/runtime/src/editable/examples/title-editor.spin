<script lang="ts">
import { hide } from "@spinjs/spin/primitives";
import { ui } from "@spinjs/spin";
import { tokens } from "@spinjs/theme/tokens";
import { editable } from "@spinjs/spin/machines";

const edit = editable({ value: "Q4 Architecture Roadmap" });
</script>

<div {...edit.Root({ base: ui({ width: "full", maxWidth: tokens.breakpoint.md }) })}>
  <span {...edit.Label({ base: hide() })}>Document title</span>
  <div {...edit.Area({ base: ui({ borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, paddingInline: tokens.spacing[3], paddingBlock: tokens.spacing[2] }) })}>
    <span show={!edit.editing} {...edit.Preview({ base: ui({ display: "block", cursor: "text", textStyle: "heading", states: { hover: { color: tokens.color.primary } } }), hidden: ui({ visibility: "invisible" }) })}>{edit.valueText}</span>
    <input show={edit.editing} {...edit.Input({ base: `field-bare ${ui({ width: "full" })}`, hidden: ui({ visibility: "invisible" }) })} />
  </div>
</div>
