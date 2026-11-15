<script lang="ts">
import { carousel } from "../carousel.presentation.ts";

const machine = carousel({
  allowMouseDrag: true,
  items: [
    { value: "h1", tag: "Featured Release", label: "Discover Amazing Places", content: "Explore the world's most beautiful destinations." },
    { value: "h2", tag: "Expedition", label: "Adventure Awaits", content: "Peaks, trails, and thin air." },
    { value: "h3", tag: "Deep Time", label: "Journey Beyond", content: "Red rock canyons and quiet horizons." },
  ],
});
</script>

<div
  class="relative mx-auto w-full max-w-sm rounded-lg border bg-surface-raised p-4"
  {...machine.getRootProps()}>
  <div class="carousel-viewport" {...machine.getItemGroupProps()}>
    <template for={machine.getItemIndexes()} as={row} key={row.value}>
      <div class="carousel-slide" {...machine.getItemProps(row)}>
        <div
          class="relative flex min-h-[10rem] flex-col justify-between rounded-md border bg-surface p-6">
          <span class="w-fit rounded-full bg-surface-sunken px-2 py-1 type-code text-primary">{row.tag}</span>
          <div class="mt-4">
            <div class="type-lead">{row.label}</div>
            <div class="mt-1 type-body text-muted">{row.content}</div>
          </div>
        </div>
      </div>
    </template>
  </div>

  <div class="flex items-center gap-2 pt-4" {...machine.getControlProps()}>
    <button
      class="ghost icon s-sm carousel-nav"
      {...machine.getPrevTriggerProps()}>‹</button>
    <div class="flex flex-1 items-center justify-center gap-1"
      {...machine.getIndicatorGroupProps()}>
      <template for={machine.getItemIndexes()} as={row} key={row.value}>
        <button
          class="bare carousel-indicator-hero"
          {...machine.getIndicatorProps(row)}></button>
      </template>
    </div>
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

.carousel-indicator-hero {
  @apply h-2 w-2 rounded-full p-0 border bg-surface transition-all duration-base ease-standard;
}

.carousel-indicator-hero[aria-current="true"] {
  @apply w-4 bg-primary border-transparent;
}

.carousel-indicator-hero[data-focus] {
  @apply ring-2 ring-border-strong;
}

.carousel-nav[data-focus] {
  @apply ring-2 ring-border-strong;
}
</style>
