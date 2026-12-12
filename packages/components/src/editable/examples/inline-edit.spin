<script lang="ts">
import { label } from "@spinjs/components/primitives";
import { ui } from "@spinjs/components/styles";
import { tokens } from "spin/tokens";
  import { editable } from "../editable.presentation.ts";

  const s = editable({ value: "Click to edit inline note" });
</script>

<div {...s.Root({ base: ui({ width: "full", maxWidth: tokens.breakpoint.md }) })}>
  <label {...s.Label({ base: `${label()} ${ui({ marginBottom: tokens.spacing[1], display: "block" })}` })}>Inline Note</label>
  <div {...s.Area({ base: ui({ position: "relative", borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised }) })}>
    <span show={!s.editing} {...s.Preview({ base: ui({ display: "block", minWidth: 0, cursor: "text", paddingInline: tokens.spacing[3], paddingBlock: tokens.spacing[1], textStyle: "body", states: { hover: { color: tokens.color.primary } } }), hidden: ui({ visibility: "invisible" }) })}>{s.valueText}</span>
    <input show={s.editing} {...s.Input({ base: `field-bare ${ui({ width: "full", paddingInline: tokens.spacing[3], paddingBlock: tokens.spacing[1] })}`, hidden: ui({ visibility: "invisible" }) })} />
  </div>
</div>
