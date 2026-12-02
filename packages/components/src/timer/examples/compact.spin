<script lang="ts">
import { timer } from "../timer.presentation.ts";

const machine = timer({
 targetMs: "900000",
});
</script>
<div {...machine.Root({ base: "mx-auto w-full max-w-[20rem]" })}>
 <div {...machine.Area({ base: "flex items-center gap-3" })}>
  <div class="flex items-center gap-1 type-code tabular-nums">
   <template for={machine.getUnits()} as={unit} key={unit.type}>
    <div class="flex items-center gap-1"
     show={unit.type === "minutes" || unit.type === "seconds"}>
     <div {...machine.Item({ type: unit.type }, {
       base: "flex flex-col items-center",
       hidden: "hidden",
       visible: "flex",
     })}>
      <span {...machine.ItemValue({ type: unit.type }, { base: "min-w-[2ch] text-center" })}>{machine.formattedTime[unit.type]}</span>
     </div><span aria-hidden="true" {...machine.Separator({ after: unit.type, last: unit.last }, {
       base: "text-muted",
       hidden: "hidden",
       last: "hidden",
     })}>:</span>
    </div>
   </template>
  </div>
  <div {...machine.Control({ base: "flex items-center gap-1" })}>
   <button aria-label="Start"
    {...machine.ActionTrigger({ action: "start" }, { base: "grid h-7 w-7 place-items-center", start: "ghost icon s-sm" })}><span class="i-lucide-play type-caption"></span></button>
   <button aria-label="Pause"
    {...machine.ActionTrigger({ action: "pause" }, { base: "grid h-7 w-7 place-items-center", pause: "ghost icon s-sm" })}><span class="i-lucide-pause type-caption"></span></button>
   <button aria-label="Resume"
    {...machine.ActionTrigger({ action: "resume" }, { base: "grid h-7 w-7 place-items-center", resume: "ghost icon s-sm" })}><span class="i-lucide-play type-caption"></span></button>
  </div>
 </div>
</div>
