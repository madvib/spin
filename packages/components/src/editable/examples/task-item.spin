<script lang="ts">
import { ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";
  import { editable } from "../editable.presentation.ts";

  const s = editable({ value: "Finalize statechart transition audit" });
</script>

<div {...s.Root({ base: ui({ display: "flex", width: "full", maxWidth: tokens.breakpoint.md, alignItems: "center", gap: tokens.spacing[3], borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, paddingInline: tokens.spacing[3], paddingBlock: tokens.spacing[2] }) })}>
  <span class={`i-lucide-check-circle-2 ${ui({ flexShrink: 0, color: tokens.color.primary })}`} aria-hidden="true"></span>
  <span {...s.Label({ base: "visually-hidden" })}>Task</span>
  <div {...s.Area({ base: ui({ minWidth: 0, flex: 1 }) })}>
    <span show={!s.editing} {...s.Preview({ base: ui({ display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", cursor: "text", textStyle: "body" }) })}>{s.valueText}</span>
    <input show={s.editing} {...s.Input({ base: `field-bare ${ui({ width: "full" })}` })} />
  </div>
  <div {...s.Control({ base: ui({ display: "flex", flexShrink: 0, alignItems: "center", gap: tokens.spacing[1] }) })}>
    <button {...s.EditTrigger({ base: `button-secondary button-icon-only button-sm ${ui({ display: "inline-flex" })}`, edit: ui({ display: "none" }) })}><span class={`i-lucide-pencil ${ui({ textStyle: "caption" })}`} aria-hidden="true"></span></button>
    <button {...s.SubmitTrigger({ base: `button-secondary button-icon-only button-sm ${ui({ display: "inline-flex" })}`, preview: ui({ display: "none" }) })}><span class={`i-lucide-check ${ui({ textStyle: "caption" })}`} aria-hidden="true"></span></button>
    <button {...s.CancelTrigger({ base: `button-secondary button-icon-only button-sm ${ui({ display: "inline-flex" })}`, preview: ui({ display: "none" }) })}><span class={`i-lucide-x ${ui({ textStyle: "caption" })}`} aria-hidden="true"></span></button>
  </div>
</div>
