<script lang="ts">
import { ratingGroup } from "../rating-group.presentation.ts";

const machine = ratingGroup({ value: "4", count: 5 });
</script>

<div
  class="mx-auto w-full max-w-sm rounded-lg border bg-surface-raised p-4 shadow-sm"
  {...machine.getRootProps()}>
  <div class="mb-3 flex items-center justify-between">
    <div>
      <strong
        {...machine.getLabelProps()}>Support Quality</strong>
      <p
        class="text-muted">How was your recent support interaction?</p>
    </div>
    <span
      class="rounded-full bg-surface px-3 py-1 type-code">{machine.value} / {machine.count}</span>
  </div>
  <div class="inline-flex gap-1" {...machine.getControlProps()}>
    <template for={machine.getItems()} as={row} key={row}>
      <span
        class="bare"
        {...machine.getItemProps(row)}
      >
        <span class="relative" aria-hidden="true">★︎</span>
      </span>
    </template>
  </div>
  <input {...machine.getHiddenInputProps()} />
</div>

<style>
[data-part="item"] {
  @apply grid h-8 w-8 cursor-pointer place-items-center rounded-md text-border-strong transition-all;
}

[data-part="item"][data-highlighted] {
  @apply scale-110 text-semantic-info;
}

[data-part="item"][data-disabled] {
  @apply cursor-not-allowed opacity-50;
}
</style>
