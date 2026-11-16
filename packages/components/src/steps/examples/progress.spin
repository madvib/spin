<script lang="ts">
import { steps } from "../steps.presentation.ts";

const machine = steps({
 count: 4,
 titles: ["Build", "Test", "Rollout", "Verify"],
 step: 0,
});
</script>

<div class="w-full" {...machine.getRootProps()}>
 <ol class="row-list items-start gap-4" {...machine.getListProps()}>
  <template for={machine.getItems()} as={row} key={row}>
   <li class="relative flex min-w-0 items-center not-last:flex-1"
    {...machine.getItemProps(row)}>
    <button
     class="bare flex shrink-0 items-center gap-3 bg-transparent text-left"
     {...machine.getTriggerProps(row)}
    ><span
      class="relative grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 border-solid type-label"
      {...machine.getIndicatorProps(row)}
     ><span aria-hidden="true" show={machine.getItemState(row).completed}><span class="i-lucide-check type-code"></span></span><span aria-hidden="true" show={machine.getItemState(row).completed === false}>{row + 1}</span></span><span class="type-label">{machine.getItemTitle(row)}</span></button><span show={row < machine.count - 1} aria-hidden="true" class="mx-3 h-1 flex-1 bg-border" {...machine.getSeparatorProps(row)}></span>
   </li>
  </template>
 </ol>

 <div
  class="mt-3 h-2 w-full overflow-hidden rounded-full bg-surface-sunken"
  {...machine.getProgressProps()}
 >
  <div
   class="h-full rounded-full bg-primary transition-all duration-fast ease-decelerate"
   {...machine.getProgressFillProps()}></div>
 </div>

 <div
  class="mt-3 text-center type-caption text-muted">Step {machine.value + 1} of {machine.count}</div>

 <div class="mt-3 flex items-center justify-center gap-2">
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
