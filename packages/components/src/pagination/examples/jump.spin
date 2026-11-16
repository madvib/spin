<script lang="ts">
import { pagination } from "../pagination.presentation.ts";

const machine = pagination({ count: 100, pageSize: 10, siblingCount: 1 });
</script>

<nav class="flex w-full flex-wrap items-center gap-3"
  {...machine.getRootProps()}>
  <button
    class="secondary icon s-sm disabled:opacity-40"
    {...machine.getFirstTriggerProps()}
  ><span aria-hidden="true">«</span></button>
  <button
    class="secondary icon s-sm disabled:opacity-40"
    {...machine.getPrevTriggerProps()}
  ><span aria-hidden="true">‹</span></button>
  <template for={machine.getItems()} as={row} key={row.key}>
    <button
      class="min-w-7 s-sm"
      {...machine.getItemProps(row)}
    >{row.label}</button><span
      {...machine.getEllipsisProps(row)}
    >{row.label}</span>
  </template>
  <button
    class="secondary icon s-sm disabled:opacity-40"
    {...machine.getNextTriggerProps()}
  ><span aria-hidden="true">›</span></button>
  <button
    class="secondary icon s-sm disabled:opacity-40"
    {...machine.getLastTriggerProps()}
  ><span aria-hidden="true">»</span></button>
  <div class="flex items-center gap-1" data-jump="">
    <input type="number" class="w-16 tabular-nums" min="1" value="1" aria-label="Go to page" />
    <button type="button" class="secondary s-sm" data-go="">Go</button>
  </div>
</nav>

<style>
[data-part="item"]:not([aria-current="page"]) {
  @apply bg-secondary text-on-secondary border-control;
}

[data-part="item"][hidden] {
  @apply hidden;
}

[data-part="ellipsis"] {
  @apply grid h-7 min-w-7 place-items-center px-1 type-caption text-muted;
}

[data-part="ellipsis"][hidden] {
  @apply hidden;
}
</style>
