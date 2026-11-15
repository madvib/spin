<script lang="ts">
import { carousel } from "../carousel.presentation.ts";

const machine = carousel({
  allowMouseDrag: true,
  slidesPerPage: 2,
  items: [
    { value: "mtn", tag: "Elevation", label: "Mountain Adventure", content: "Thin air, steep lines." },
    { value: "ocean", tag: "Pacific", label: "Ocean Views", content: "Salt, fog, gulls." },
    { value: "forest", tag: "Redwoods", label: "Forest Escape", content: "Tall trees, soft light." },
    { value: "urban", tag: "Downtown", label: "Urban Explorer", content: "Vibrant city culture." },
  ],
});
</script>

<div
  class="relative mx-auto w-full max-w-sm rounded-lg border bg-surface-raised p-4"
  {...machine.getRootProps()}>
  <div class="carousel-viewport" {...machine.getItemGroupProps()}>
    <template for={machine.getItemIndexes()} as={row} key={row.value}>
      <div class="carousel-slide-cards" {...machine.getItemProps(row)}>
        <div
          class="flex min-h-[8rem] flex-col justify-between rounded-md border bg-surface p-4">
          <span class="type-code text-primary">{row.tag}</span>
          <div class="mt-3">
            <div class="type-label">{row.label}</div>
            <div class="mt-1 type-caption text-muted">{row.content}</div>
          </div>
        </div>
      </div>
    </template>
  </div>

  <div class="carousel-progress" {...machine.getAutoplayProgressProps()}>
    <div class="carousel-progress-fill" {...machine.getAutoplayProgressFillProps()}></div>
  </div>

  <div class="flex items-center gap-2 pt-4" {...machine.getControlProps()}>
    <button
      class="ghost icon s-sm carousel-nav"
      {...machine.getPrevTriggerProps()}>‹</button>
    <div class="flex flex-1 items-center justify-center gap-1"
      {...machine.getIndicatorGroupProps()}>
      <template for={machine.getItemIndexes()} as={row} key={row.value}>
        <button
          class="bare carousel-indicator"
          {...machine.getIndicatorProps(row)}></button>
      </template>
    </div>
    <button
      class="ghost icon s-sm carousel-autoplay"
      {...machine.getAutoplayTriggerProps()}>▶</button>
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

.carousel-slide-cards {
  @apply w-[calc((100%_-_0.5rem)/2)] shrink-0 min-w-0 snap-start transition-opacity duration-base ease-standard opacity-50;
}

.carousel-slide-cards[data-inview] {
  @apply opacity-100;
}

.carousel-progress {
  @apply mt-2 h-1 overflow-hidden rounded-full bg-surface-raised opacity-0 transition-opacity duration-fast ease-standard pointer-events-none;
}

.carousel-progress[data-state="playing"] {
  @apply opacity-100;
}

.carousel-progress-fill {
  @apply h-full w-full rounded-full bg-primary origin-left scale-x-0 transition-transform duration-fast ease-standard;
}

.carousel-progress-fill[data-state="playing"] {
  @apply scale-x-100;
}

.carousel-indicator {
  @apply h-2 w-2 rounded-full border bg-surface-raised transition-all duration-base ease-standard;
}

.carousel-indicator[aria-current="true"] {
  @apply w-4 bg-primary border-transparent;
}

.carousel-indicator[data-focus] {
  @apply ring-2 ring-border-strong;
}

.carousel-autoplay[data-playing] {
  @apply text-primary;
}

.carousel-autoplay[data-focus] {
  @apply ring-2 ring-border-strong;
}

.carousel-nav[data-focus] {
  @apply ring-2 ring-border-strong;
}
</style>
