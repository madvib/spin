<script lang="ts">
import { carousel } from "../carousel.presentation.ts";

const machine = carousel({
  allowMouseDrag: true,
  items: [{ "value": "one", "label": "One", "content": "First." }, {
    "value": "two",
    "label": "Two",
    "content": "Second.",
  }],
});
</script>

<div
  class="relative mx-auto w-full max-w-[32rem] rounded-lg border bg-surface-raised p-4"
  {...machine.getRootProps()}>
  <div {...machine.getItemGroupProps()}>
    <template for={machine.getItemIndexes()} as={row} key={row.value}>
      <div {...machine.getItemProps(row)}>
        <div
          class="flex min-h-[6rem] flex-col items-center justify-center rounded-md border bg-surface p-4 text-center">
          <div class="type-label">{row.label}</div>
          <div class="type-caption text-muted mt-1">{row.content}</div>
        </div>
      </div>
    </template>
  </div>

  <div class="flex items-center justify-between gap-2 pt-3" {...machine.getControlProps()}>
    <button
      class="ghost icon s-sm"
      {...machine.getPrevTriggerProps()}>‹</button>
    <template for={machine.getProgressRows()} as={row} key={row.value}>
      <span class="type-caption text-muted"
        {...machine.getProgressTextProps()}>{row.value}</span>
    </template>
    <button
      class="ghost icon s-sm"
      {...machine.getNextTriggerProps()}>›</button>
  </div>
</div>

<style>
[data-part="item-group"] {
  @apply flex gap-2 py-1 snap-x snap-mandatory overflow-x-auto scroll-smooth cursor-grab select-none;
}

[data-part="item-group"][data-dragging] {
  @apply cursor-grabbing snap-none scroll-auto;
}

[data-part="item"] {
  @apply w-full shrink-0 min-w-0 snap-start transition-opacity duration-base ease-standard opacity-50;
}

[data-part="item"][data-inview] {
  @apply opacity-100;
}

[data-part="prev-trigger"][data-focus], [data-part="next-trigger"][data-focus] {
  @apply ring-2 ring-border-strong;
}
</style>
