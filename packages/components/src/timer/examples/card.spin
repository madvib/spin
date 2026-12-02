<script lang="ts">
import { timer } from "../timer.presentation.ts";

const machine = timer({
 targetMs: "2700000",
});
</script>
<div {...machine.Root({ base: "mx-auto w-full max-w-[20rem]" })}>
 <div
  {...machine.Area({ base: "rounded-lg border bg-surface-raised p-4" })}>
  <div
   class="mb-3 flex items-center gap-2"><span class="i-lucide-clock text-primary"></span><span class="type-label">Meeting Timer</span></div>
  <div class="flex items-center justify-center gap-1">
   <template for={machine.getUnits()} as={unit} key={unit.type}>
    <div {...machine.Item({ type: unit.type }, {
      base: "flex flex-col items-center",
      hidden: "hidden",
      visible: "flex",
    })}>
     <span
      {...machine.ItemValue({ type: unit.type }, { base: "rounded-md border bg-surface px-3 py-2 stat-value tabular-nums" })}>{machine.formattedTime[unit.type]}</span>
    </div>
    <span aria-hidden="true"
     {...machine.Separator({ after: unit.type, last: unit.last }, {
       base: "mx-1 text-muted",
       hidden: "hidden",
       last: "hidden",
     })}>:</span>
   </template>
  </div>
  <div class="mt-3 h-2 w-full overflow-hidden rounded-full bg-surface">
   <div {...machine.Progress({
     base: "h-full rounded-full",
     running: "bg-primary",
     paused: "bg-primary",
     idle: "bg-primary",
   })}></div>
  </div>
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
