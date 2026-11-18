<script lang="ts">
import { timer } from "../timer.presentation.ts";

const machine = timer({
 startMs: "1800000",
 countdown: true,
});
</script>
<div {...machine.Root({ base: "mx-auto w-full max-w-[20rem]" })}>
 <div
  {...machine.Area({ base: "rounded-lg border-2 border-solid border-semantic-success bg-surface-raised p-4" })}>
  <div
   class="mb-3 flex items-center justify-center gap-2"><span class="grid h-8 w-8 place-items-center rounded-full bg-semantic-success text-on-semantic-success"><span class="i-lucide-dumbbell"></span></span><span class="type-body-emphasized">Workout — Round 1 / 4</span></div>
  <div
   class="flex items-center justify-center stat-value tabular-nums">
   <template for={machine.getUnits()} as={unit} key={unit.type}>
    <div {...machine.Item({ type: unit.type }, {
      base: "flex flex-col items-center",
      hidden: "hidden",
      visible: "flex",
    })}>
     <span {...machine.ItemValue({ type: unit.type }, { base: "min-w-[2ch] text-center" })}>{machine.formattedTime[unit.type]}</span>
     <span {...machine.ItemLabel({ type: unit.type }, { base: "type-caption text-muted" })}>{unit.label}</span>
    </div>
    <span aria-hidden="true" {...machine.Separator({ after: unit.type, last: unit.last }, {
      base: "stat-value text-muted",
      hidden: "hidden",
      last: "hidden",
    })}>:</span>
   </template>
  </div>
  <div
   class="mt-1 text-center type-caption text-muted">45s work · 15s rest · 4 rounds</div>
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
