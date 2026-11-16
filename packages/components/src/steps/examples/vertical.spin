<script lang="ts">
import { steps } from "../steps.presentation.ts";

const machine = steps({
 count: 4,
 titles: ["Profile", "Settings", "Sync", "Complete"],
 step: 1,
 orientation: "vertical",
});
</script>

<div class="w-full" {...machine.getRootProps()}>
 <div class="mb-3 flex items-center justify-between gap-2">
  <span class="type-label">Onboarding</span>
  <span
   class="type-caption text-muted">Step {machine.value + 1} of {machine.count}</span>
 </div>

 <ol class="flow-list flex flex-col items-stretch gap-1" {...machine.getListProps()}>
  <template for={machine.getItems()} as={row} key={row}>
   <li class="relative flex min-w-0 flex-col items-start"
    {...machine.getItemProps(row)}>
    <button
     class="bare flex shrink-0 items-center gap-3 bg-transparent text-left"
     {...machine.getTriggerProps(row)}
    ><span
      class="relative grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 border-solid type-label"
      {...machine.getIndicatorProps(row)}
     ><span aria-hidden="true" show={machine.getItemState(row).completed}><span class="i-lucide-check type-code"></span></span><span aria-hidden="true" show={machine.getItemState(row).completed === false && row === 0}><span class="i-lucide-user type-code"></span></span><span aria-hidden="true" show={machine.getItemState(row).completed === false && row === 1}><span class="i-lucide-settings type-code"></span></span><span aria-hidden="true" show={machine.getItemState(row).completed === false && row === 2}><span class="i-lucide-refresh-cw type-code"></span></span><span aria-hidden="true" show={machine.getItemState(row).completed === false && row === 3}><span class="i-lucide-check type-code"></span></span></span><span class="flex flex-col"><span class="type-label">{machine.getItemTitle(row)}</span><span class="type-caption text-muted" show={row === 0}>Personal details</span><span class="type-caption text-muted" show={row === 1}>Account prefs</span><span class="type-caption text-muted" show={row === 2}>Sync data</span><span class="type-caption text-muted" show={row === 3}>All done</span></span></button><span show={row < machine.count - 1} aria-hidden="true" class="ml-4 my-1 h-6 w-1 rounded-full bg-border" {...machine.getSeparatorProps(row)}></span>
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

 <div class="mt-3" {...machine.getContentProps(machine.value)}>
  <p
   class="rounded-md border bg-surface-raised p-3">{machine.getItemTitle(machine.value)}</p>
 </div>

 <div class="mt-3 flex items-center gap-2">
  <button
   class="secondary s-sm disabled:opacity-50"
   {...machine.getPrevTriggerProps()}
  >Back</button>
  <button
   class="s-sm disabled:opacity-50"
   {...machine.getNextTriggerProps()}
  >Next</button>
 </div>
</div>

<style>
[data-part="indicator"][data-state="upcoming"] {
  @apply border bg-surface-raised text-muted;
}

[data-part="indicator"][data-state="complete"] {
  @apply border-primary bg-primary text-on-primary;
}

[data-part="indicator"][data-state="current"] {
  @apply border-primary bg-surface text-primary;
}

[data-part="separator"][data-state="complete"] {
  @apply bg-primary;
}
</style>