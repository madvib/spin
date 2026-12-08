<script lang="ts">
import { ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";
  import { editable } from "../editable.presentation.ts";

  const s = editable({ value: "Principal Systems Architect" });
</script>

<div {...s.Root({ base: ui({ width: "full", maxWidth: tokens.breakpoint.md, borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[4] }) })}>
  <div class={ui({ display: "flex", alignItems: "center", justifyContent: "between", gap: tokens.spacing[2] })}>
    <label {...s.Label({ base: ui({ textTransform: "uppercase" }) })}>Role Title</label>
    <div {...s.Control({ base: ui({ display: "flex", alignItems: "center", gap: tokens.spacing[1] }) })}>
      <button {...s.EditTrigger({ base: `button-secondary button-icon-only button-sm ${ui({ display: "inline-flex" })}`, edit: ui({ display: "none" }) })}><span class={`i-lucide-pencil ${ui({ textStyle: "caption" })}`} aria-hidden="true"></span></button>
      <button {...s.SubmitTrigger({ base: `button-secondary button-icon-only button-sm ${ui({ display: "inline-flex" })}`, preview: ui({ display: "none" }) })}><span class={`i-lucide-check ${ui({ textStyle: "caption" })}`} aria-hidden="true"></span></button>
      <button {...s.CancelTrigger({ base: `button-secondary button-icon-only button-sm ${ui({ display: "inline-flex" })}`, preview: ui({ display: "none" }) })}><span class={`i-lucide-x ${ui({ textStyle: "caption" })}`} aria-hidden="true"></span></button>
    </div>
  </div>
  <div {...s.Area({ base: ui({ marginTop: tokens.spacing[1], borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, borderStyle: "solid", borderColor: "transparent" }) })}>
    <span show={!s.editing} {...s.Preview({ base: ui({ display: "block", cursor: "text", paddingBlock: tokens.spacing[1], textStyle: "body-emphasized" }) })}>{s.valueText}</span>
    <input show={s.editing} {...s.Input({ base: `field-bare ${ui({ width: "full", paddingBlock: tokens.spacing[1] })}` })} />
  </div>
</div>
