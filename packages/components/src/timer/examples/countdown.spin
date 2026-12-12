<script lang="ts">
import { button } from "@spinjs/components/primitives";
import { ch, rem, ui } from "@spinjs/components/styles";
import { tokens } from "spin/tokens";
import { timer } from "../timer.presentation.ts";

const machine = timer({
 startMs: "86400000",
 countdown: true,
});
</script>
<div {...machine.Root({ base: ui({ marginInline: "auto", width: "full", maxWidth: rem(20) }) })}>
 <div {...machine.Area({ base: ui({ display: "flex", flexDirection: "column", alignItems: "center" }) })}>
  <span
   class={ui({ marginBottom: tokens.spacing[2], textStyle: "label", color: tokens.color.semantic.error })}>Flash Sale Ends In</span>
  <div
   class={ui({ display: "flex", alignItems: "start", gap: tokens.spacing[2], textStyle: "title", fontVariantNumeric: "tabular-nums" })}>
   <template for={machine.getUnits()} as={unit} key={unit.type}>
    <div class={ui({ display: "flex", alignItems: "start", gap: tokens.spacing[2] })}>
     <div {...machine.Item({ type: unit.type }, {
       base: ui({ display: "flex", flexDirection: "column", alignItems: "center" }),
       hidden: ui({ display: "none" }),
       visible: ui({ display: "flex" }),
     })}>
      <span {...machine.ItemValue({ type: unit.type }, { base: ui({ minWidth: ch(2), textAlign: "center" }) })}>{machine.formattedTime[unit.type]}</span>
      <span {...machine.ItemLabel({ type: unit.type }, { base: ui({ textStyle: "caption", color: tokens.color.text_muted }) })}>{unit.label}</span>
     </div>
     <span aria-hidden="true" {...machine.Separator({ after: unit.type, last: unit.last }, {
       base: ui({ color: tokens.color.text_muted }),
       hidden: ui({ display: "none" }),
       last: ui({ display: "none" }),
     })}>:</span>
    </div>
   </template>
  </div>
  <div {...machine.Control({ base: ui({ marginTop: tokens.spacing[3], display: "flex", alignItems: "center", justifyContent: "center", gap: tokens.spacing[2] }) })}>
   <button
    {...machine.ActionTrigger({ action: "start" }, { base: button({ size: "sm" }), start: button({ tone: "secondary" }) })}>Start</button>
   <button
    {...machine.ActionTrigger({ action: "pause" }, { base: button({ size: "sm" }), pause: button({ tone: "secondary" }) })}>Pause</button>
   <button
    {...machine.ActionTrigger({ action: "resume" }, { base: button({ size: "sm" }), resume: button({ tone: "secondary" }) })}>Resume</button>
   <button
    {...machine.ActionTrigger({ action: "reset" }, { base: button({ size: "sm" }), reset: button({ tone: "secondary" }) })}>Reset</button>
  </div>
 </div>
</div>
