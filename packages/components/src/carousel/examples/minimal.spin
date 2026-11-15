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
  <div class="carousel-viewport" {...machine.getItemGroupProps()}>
    <template for={machine.getItemIndexes()} as={row} key={row.value}>
      <div class="carousel-slide" {...machine.getItemProps(row)}>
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
      class="ghost icon s-sm carousel-nav"
      {...machine.getPrevTriggerProps()}>‹</button>
    <template for={machine.getProgressRows()} as={row} key={row.value}>
      <span class="type-caption text-muted"
        {...machine.getProgressTextProps()}>{row.value}</span>
    </template>
    <button
      class="ghost icon s-sm carousel-nav"
      {...machine.getNextTriggerProps()}>›</button>
  </div>
</div>

<style>
.carousel-viewport {
  @apply flex gap-2 py-1 snap-x snap-mandatory overflow-x-auto scroll-smooth cursor-grab select-none;
}

.carousel-viewport[data-dragging] {
  @apply cursor-grabbing snap-none scroll-auto;
}

.carousel-slide {
  @apply w-full shrink-0 min-w-0 snap-start transition-opacity duration-base ease-standard opacity-50;
}

.carousel-slide[data-inview] {
  @apply opacity-100;
}

.carousel-nav[data-focus] {
  @apply ring-2 ring-border-strong;
}
</style>
