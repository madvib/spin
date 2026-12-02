<script lang="ts">
import { timer } from "../timer.presentation.ts";

const machine = timer({
 targetMs: "300000",
});
</script>
<div {...machine.Root({ base: "mx-auto w-full max-w-[20rem]" })}>
 <div {...machine.Area({ base: "text-center" })}>
  <div class="inline-flex items-center stat-value tabular-nums">
   <template for={machine.getUnits()} as={unit} key={unit.type}>
    <div class="flex items-center"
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
 </div>
</div>
