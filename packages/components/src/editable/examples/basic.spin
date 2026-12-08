<script lang="ts">
import { ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";
  import { editable } from "../editable.presentation.ts";

  const s = editable({ value: "Ada Lovelace" });
</script>

<div {...s.Root({ base: ui({ width: "full" }) })}>
  <div class={ui({ marginBottom: tokens.spacing[1], display: "flex", alignItems: "center", justifyContent: "between", gap: tokens.spacing[2] })}>
    <label {...s.Label({ base: ui({ transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }) })}>Display name</label>
  </div>

  <div {...s.Area({ base: ui({ position: "relative", borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, transitionProperty: ["box-shadow"], transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }) })}>
    <span show={!s.editing} {...s.Preview({
      base: ui({ display: "block", minWidth: 0, cursor: "text", paddingInline: tokens.spacing[2], paddingBlock: tokens.spacing[1], textStyle: "body", transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate, states: { hover: { color: tokens.color.primary } } }),
    })}>{s.valueText}</span>
    <input show={s.editing} {...s.Input({
      base: `field-bare ${ui({ width: "full", paddingInline: tokens.spacing[2], paddingBlock: tokens.spacing[1], transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate, states: { placeholder: { color: tokens.color.text_muted } } })}`,
    })} />
  </div>

  <div {...s.Control({ base: ui({ marginTop: tokens.spacing[2], display: "flex", alignItems: "center", gap: tokens.spacing[1] }) })}>
    <button {...s.EditTrigger({
      base: `button-secondary button-icon-only button-sm ${ui({ display: "inline-flex" })}`,
      edit: ui({ display: "none" }),
    })}><span class={`i-lucide-pencil ${ui({ textStyle: "caption" })}`} aria-hidden="true"></span></button>
    <button {...s.SubmitTrigger({
      base: `button-secondary button-icon-only button-sm ${ui({ display: "inline-flex" })}`,
      preview: ui({ display: "none" }),
    })}><span class={`i-lucide-check ${ui({ textStyle: "caption" })}`} aria-hidden="true"></span></button>
    <button {...s.CancelTrigger({
      base: `button-secondary button-icon-only button-sm ${ui({ display: "inline-flex" })}`,
      preview: ui({ display: "none" }),
    })}><span class={`i-lucide-x ${ui({ textStyle: "caption" })}`} aria-hidden="true"></span></button>
  </div>
</div>
