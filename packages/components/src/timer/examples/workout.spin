<script lang="ts">
import { icon } from "spin/icons";
import { button } from "@spinjs/components/primitives";
import { ch, rem, ui } from "@spinjs/components/styles";
import { tokens } from "spin/tokens";
import { timer } from "../timer.presentation.ts";

const machine = timer({
 startMs: "1800000",
 countdown: true,
});
</script>
<div {...machine.Root({ base: ui({ marginInline: "auto", width: "full", maxWidth: rem(20) }) })}>
 <div
  {...machine.Area({ base: ui({ borderRadius: tokens.radius.lg, borderWidth: tokens.border.width_2, borderStyle: "solid", borderColor: tokens.color.semantic.success, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[4] }) })}>
  <div
   class={ui({ marginBottom: tokens.spacing[3], display: "flex", alignItems: "center", justifyContent: "center", gap: tokens.spacing[2] })}><span class={ui({ display: "grid", height: tokens.spacing[8], width: tokens.spacing[8], placeItems: "center", borderRadius: tokens.radius.full, backgroundColor: tokens.color.semantic.success, color: tokens.color.on_semantic_success })}><span class={`${icon("dumbbell", { size: "sm" })} ${ui({ width: tokens.spacing[4], height: tokens.spacing[4] })}`}></span></span><span class={ui({ textStyle: "body-emphasized" })}>Workout — Round 1 / 4</span></div>
  <div
   class={`stat-value ${ui({ display: "flex", alignItems: "center", justifyContent: "center", fontVariantNumeric: "tabular-nums" })}`}>
   <template for={machine.getUnits()} as={unit} key={unit.type}>
    <div {...machine.Item({ type: unit.type }, {
      base: ui({ display: "flex", flexDirection: "column", alignItems: "center" }),
      hidden: ui({ display: "none" }),
      visible: ui({ display: "flex" }),
    })}>
     <span {...machine.ItemValue({ type: unit.type }, { base: ui({ minWidth: ch(2), textAlign: "center" }) })}>{machine.formattedTime[unit.type]}</span>
     <span {...machine.ItemLabel({ type: unit.type }, { base: ui({ textStyle: "caption", color: tokens.color.text_muted }) })}>{unit.label}</span>
    </div>
    <span aria-hidden="true" {...machine.Separator({ after: unit.type, last: unit.last }, {
      base: `stat-value ${ui({ color: tokens.color.text_muted })}`,
      hidden: ui({ display: "none" }),
      last: ui({ display: "none" }),
    })}>:</span>
   </template>
  </div>
  <div
   class={ui({ marginTop: tokens.spacing[1], textAlign: "center", textStyle: "caption", color: tokens.color.text_muted })}>45s work · 15s rest · 4 rounds</div>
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
