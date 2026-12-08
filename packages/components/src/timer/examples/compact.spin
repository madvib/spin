<script lang="ts">
import { ch, rem, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";
import { timer } from "../timer.presentation.ts";

const machine = timer({
 targetMs: "900000",
});
</script>
<div {...machine.Root({ base: ui({ marginInline: "auto", width: "full", maxWidth: rem(20) }) })}>
 <div {...machine.Area({ base: ui({ display: "flex", alignItems: "center", gap: tokens.spacing[3] }) })}>
  <div class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[1], textStyle: "code", fontVariantNumeric: "tabular-nums" })}>
   <template for={machine.getUnits()} as={unit} key={unit.type}>
    <div class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[1] })}
     show={unit.type === "minutes" || unit.type === "seconds"}>
     <div {...machine.Item({ type: unit.type }, {
       base: ui({ display: "flex", flexDirection: "column", alignItems: "center" }),
       hidden: ui({ display: "none" }),
       visible: ui({ display: "flex" }),
     })}>
      <span {...machine.ItemValue({ type: unit.type }, { base: ui({ minWidth: ch(2), textAlign: "center" }) })}>{machine.formattedTime[unit.type]}</span>
     </div><span aria-hidden="true" {...machine.Separator({ after: unit.type, last: unit.last }, {
       base: ui({ color: tokens.color.text_muted }),
       hidden: ui({ display: "none" }),
       last: ui({ display: "none" }),
     })}>:</span>
    </div>
   </template>
  </div>
  <div {...machine.Control({ base: ui({ display: "flex", alignItems: "center", gap: tokens.spacing[1] }) })}>
   <button aria-label="Start"
    {...machine.ActionTrigger({ action: "start" }, { base: ui({ display: "grid", height: tokens.spacing[7], width: tokens.spacing[7], placeItems: "center" }), start: "button-ghost icon button-sm" })}><span class={`i-lucide-play ${ui({ textStyle: "caption" })}`}></span></button>
   <button aria-label="Pause"
    {...machine.ActionTrigger({ action: "pause" }, { base: ui({ display: "grid", height: tokens.spacing[7], width: tokens.spacing[7], placeItems: "center" }), pause: "button-ghost icon button-sm" })}><span class={`i-lucide-pause ${ui({ textStyle: "caption" })}`}></span></button>
   <button aria-label="Resume"
    {...machine.ActionTrigger({ action: "resume" }, { base: ui({ display: "grid", height: tokens.spacing[7], width: tokens.spacing[7], placeItems: "center" }), resume: "button-ghost icon button-sm" })}><span class={`i-lucide-play ${ui({ textStyle: "caption" })}`}></span></button>
  </div>
 </div>
</div>
