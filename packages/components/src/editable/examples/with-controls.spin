<script lang="ts">
import {button, label} from "@spinjs/components/primitives";
import { ui } from "@spinjs/components/styles";
import { tokens } from "spin/tokens";
  import { editable } from "../editable.presentation.ts";

  const s = editable({ value: "Release v0.1.0 candidate" });
</script>

<div {...s.Root({ base: ui({ width: "full", maxWidth: tokens.breakpoint.md }) })}>
  <label {...s.Label({ base: `${label()} ${ui({ display: "block" })}` })}>Release Tag</label>
  <div class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2] })}>
    <div {...s.Area({ base: ui({ minWidth: 0, flex: 1, borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised }) })}>
      <span show={!s.editing} {...s.Preview({ base: ui({ display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", cursor: "text", paddingInline: tokens.spacing[3], paddingBlock: tokens.spacing[1], textStyle: "body" }), hidden: ui({ visibility: "invisible" }) })}>{s.valueText}</span>
      <input show={s.editing} {...s.Input({ base: `field-bare ${ui({ width: "full", paddingInline: tokens.spacing[3], paddingBlock: tokens.spacing[1] })}`, hidden: ui({ visibility: "invisible" }) })} />
    </div>
    <div {...s.Control({ base: ui({ display: "flex", flexShrink: 0, alignItems: "center", gap: tokens.spacing[1] }) })}>
      <button {...s.EditTrigger({ base: `${button({ tone: "secondary", size: "sm" })} ${ui({ display: "inline-flex" })}`, edit: ui({ display: "none" }) })}>Edit</button>
      <button {...s.SubmitTrigger({ base: `${button({ size: "sm" })} ${ui({ display: "inline-flex" })}`, preview: ui({ display: "none" }) })}>Save</button>
      <button {...s.CancelTrigger({ base: `${button({ tone: "secondary", size: "sm" })} ${ui({ display: "inline-flex" })}`, preview: ui({ display: "none" }) })}>Cancel</button>
    </div>
  </div>
</div>
