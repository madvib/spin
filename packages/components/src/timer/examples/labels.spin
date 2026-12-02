<script lang="ts">
import { timer } from "../timer.presentation.ts";

const machine = timer({
 targetMs: "5400000",
});
</script>
<div {...machine.Root({ base: "mx-auto w-full max-w-[20rem]" })}>
 <div {...machine.Area({ base: "flex flex-col items-center gap-3" })}>
  <span class="type-lead">Study Session</span>
  <div class="flex items-start gap-4">
   <template for={machine.getUnits()} as={unit} key={unit.type}>
    <div class="flex items-start gap-2"
     show={unit.type === "minutes" || unit.type === "seconds"}>
     <div {...machine.Item({ type: unit.type }, {
       base: "flex flex-col items-center",
       hidden: "hidden",
       visible: "flex",
     })}>
      <span {...machine.ItemValue({ type: unit.type }, { base: "stat-value tabular-nums" })}>{machine.formattedTime[unit.type]}</span>
      <span {...machine.ItemLabel({ type: unit.type }, { base: "type-caption text-muted" })}>{unit.label}</span>
     </div>
     <span aria-hidden="true" {...machine.Separator({ after: unit.type, last: unit.last }, {
       base: "stat-value text-muted",
       hidden: "hidden",
       last: "hidden",
     })}>:</span>
    </div>
   </template>
  </div>
  <div {...machine.Control({ base: "mt-3 flex items-center justify-center gap-2" })}>
   <button
    {...machine.ActionTrigger({ action: "start" }, { base: "s-sm", start: "secondary" })}>Start</button>
   <button
    {...machine.ActionTrigger({ action: "pause" }, { base: "s-sm", pause: "secondary" })}>Pause</button>
  <button
    {...machine.ActionTrigger({ action: "resume" }, { base: "s-sm", resume: "secondary" })}>Resume</button>
   <button
    {...machine.ActionTrigger({ action: "reset" }, { base: "s-sm", reset: "secondary" })}>Reset</button>
  </div>
 </div>
</div>
