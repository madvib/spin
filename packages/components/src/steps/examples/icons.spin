<script lang="ts">
import { steps } from "../steps.presentation.ts";

const machine = steps({
 count: 4,
 titles: ["Profile", "Settings", "Sync", "Complete"],
 step: 1,
});
</script>

<div class="w-full" {...machine.getRootProps()}>
 <ol class="row-list items-start gap-1" {...machine.getListProps()}>
  <template for={machine.getItems()} as={row} key={row}>
   <li class="relative flex min-w-0 items-center not-last:flex-1"
    {...machine.getItemProps(row)}>
    <button
     class="bare flex shrink-0 items-center gap-3 bg-transparent text-left"
     {...machine.getTriggerProps(row)}
    ><span
      class="relative grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 border-solid type-label"
      {...machine.getIndicatorProps(row)}
     ><span class="i-lucide-user type-code" aria-hidden="true" show={row === 0}></span><span class="i-lucide-settings type-code" aria-hidden="true" show={row === 1}></span><span class="i-lucide-refresh-cw type-code" aria-hidden="true" show={row === 2}></span><span class="i-lucide-check type-code" aria-hidden="true" show={row === 3}></span></span><span class="type-label">{machine.getItemTitle(row)}</span></button><span show={row < machine.count - 1} aria-hidden="true" class="mx-3 h-1 flex-1 bg-border" {...machine.getSeparatorProps(row)}></span>
   </li>
  </template>
 </ol>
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
