<script lang="ts">
import { pagination } from "../pagination.presentation.ts";

const machine = pagination({ count: 100, pageSize: 10, siblingCount: 1 });
</script>

<nav class="flex w-full flex-wrap items-center gap-6"
  {...machine.getRootProps()}>
  <div class="flex items-center gap-2 type-body text-muted">
    <label for="pg-size">Rows per page</label>
    <div class="flex items-center gap-1">
      <button class="s-sm" aria-pressed={machine.pageSize === 10} on:click={() => machine.setPageSize(10)}>10</button>
      <button class="s-sm" aria-pressed={machine.pageSize === 20} on:click={() => machine.setPageSize(20)}>20</button>
      <button class="s-sm" aria-pressed={machine.pageSize === 50} on:click={() => machine.setPageSize(50)}>50</button>
    </div>
  </div>
  <div class="type-body text-muted"
    data-range="">{machine.pageRange.start + 1}-{machine.pageRange.end} of {machine.count}</div>
  <div class="flex items-center gap-1">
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
  </div>
</nav>

<style>
[aria-pressed="false"] {
  @apply bg-secondary text-on-secondary border-control;
}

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
