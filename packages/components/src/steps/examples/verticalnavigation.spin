<script lang="ts">
import { steps } from "../steps.presentation.ts";

const machine = steps({
 count: 4,
 titles: ["Build", "Test", "Rollout", "Verify"],
 step: 0,
 orientation: "vertical",
});
</script>

<div class="w-full" {...machine.getRootProps()}>
 <ol class="flow-list flex flex-col gap-1" {...machine.getListProps()}>
  <template for={machine.getItems()} as={row} key={row}>
   <li class="relative flex min-w-0 flex-col items-start"
    {...machine.getItemProps(row)}>
    <button
     class="bare flex shrink-0 items-center gap-3 bg-transparent text-left"
     {...machine.getTriggerProps(row)}
    ><span
      class="relative grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 border-solid type-label"
      {...machine.getIndicatorProps(row)}
     ><span aria-hidden="true" show={machine.getItemState(row).completed}><span class="i-lucide-check type-code"></span></span><span aria-hidden="true" show={machine.getItemState(row).completed === false}>{row + 1}</span></span><span class="type-label">{machine.getItemTitle(row)}</span></button><span show={row < machine.count - 1} aria-hidden="true" class="ml-4 my-1 h-5 w-1 rounded-full bg-border" {...machine.getSeparatorProps(row)}></span>
   </li>
  </template>
 </ol>

 <div class="mt-4 flex items-center gap-2">
  <button
   class="secondary s-sm disabled:opacity-50"
   {...machine.getPrevTriggerProps()}>Prev step</button>
  <button
   class="secondary s-sm disabled:opacity-50"
   {...machine.getNextTriggerProps()}>Next step</button>
 </div>
</div>

<style>
[data-part="indicator"][data-state="upcoming"] {
  @apply border bg-surface-raised text-muted;
}

[data-part="indicator"][data-state="complete"], [data-part="indicator"][data-state="current"] {
  @apply border-primary bg-primary text-on-primary;
}

[data-part="separator"][data-state="complete"] {
  @apply bg-primary;
}
</style>
