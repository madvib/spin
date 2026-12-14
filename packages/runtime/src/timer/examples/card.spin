<script lang="ts">
import { icon } from "@spinjs/spinnaret/runtime";
import { button } from "@spinjs/runtime/primitives";
import { rem, ui } from "@spinjs/runtime";
import { tokens } from "@spinjs/theme/tokens";
import { timer } from "@spinjs/runtime/timer";

const machine = timer({
 targetMs: "2700000",
});
</script>
<div {...machine.Root({ base: ui({ marginInline: "auto", width: "full", maxWidth: rem(20) }) })}>
 <div
  {...machine.Area({ base: ui({ borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[4] }) })}>
  <div
   class={ui({ marginBottom: tokens.spacing[3], display: "flex", alignItems: "center", gap: tokens.spacing[2] })}><span class={`${icon("clock", { size: "sm" })} ${ui({ color: tokens.color.primary, width: tokens.spacing[4], height: tokens.spacing[4] })}`}></span><span class={ui({ textStyle: "label" })}>Meeting Timer</span></div>
  <div class={ui({ display: "flex", alignItems: "center", justifyContent: "center", gap: tokens.spacing[1] })}>
   <template for={machine.getUnits()} as={unit} key={unit.type}>
    <div {...machine.Item({ type: unit.type }, {
      base: ui({ display: "flex", flexDirection: "column", alignItems: "center" }),
      hidden: ui({ display: "none" }),
      visible: ui({ display: "flex" }),
    })}>
     <span
      {...machine.ItemValue({ type: unit.type }, { base: ui({ textStyle: "title", borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface, paddingInline: tokens.spacing[3], paddingBlock: tokens.spacing[2], fontVariantNumeric: "tabular-nums" }) })}>{machine.formattedTime[unit.type]}</span>
    </div>
    <span aria-hidden="true"
     {...machine.Separator({ after: unit.type, last: unit.last }, {
       base: ui({ marginInline: tokens.spacing[1], color: tokens.color.text_muted }),
       hidden: ui({ display: "none" }),
       last: ui({ display: "none" }),
     })}>:</span>
   </template>
  </div>
  <div class={ui({ marginTop: tokens.spacing[3], height: tokens.spacing[2], width: "full", overflow: "hidden", borderRadius: tokens.radius.full, backgroundColor: tokens.color.surface })}>
   <div {...machine.Progress({
     base: ui({ height: "full", borderRadius: tokens.radius.full }),
     running: ui({ backgroundColor: tokens.color.primary }),
     paused: ui({ backgroundColor: tokens.color.primary }),
     idle: ui({ backgroundColor: tokens.color.primary }),
   })}></div>
  </div>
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
