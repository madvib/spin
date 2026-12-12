<script lang="ts">
import { hide } from "@spinjs/components/primitives";
import { ui } from "@spinjs/components/styles";
import { tokens } from "spin/tokens";
  import { editable } from "../editable.presentation.ts";

  const s = editable({ value: "Q4 Architecture Roadmap" });
</script>

<div {...s.Root({ base: ui({ width: "full", maxWidth: tokens.breakpoint.md }) })}>
  <span {...s.Label({ base: hide() })}>Document title</span>
  <div {...s.Area({ base: ui({ borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, paddingInline: tokens.spacing[3], paddingBlock: tokens.spacing[2] }) })}>
    <span show={!s.editing} {...s.Preview({ base: ui({ display: "block", cursor: "text", textStyle: "heading", states: { hover: { color: tokens.color.primary } } }), hidden: ui({ visibility: "invisible" }) })}>{s.valueText}</span>
    <input show={s.editing} {...s.Input({ base: `field-bare ${ui({ width: "full" })}`, hidden: ui({ visibility: "invisible" }) })} />
  </div>
</div>
