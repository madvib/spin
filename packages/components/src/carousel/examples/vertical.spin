<script lang="ts">
import { carousel } from "../carousel.presentation.ts";

const machine = carousel({
  items: [
    { value: "a", tag: "01 · Peak", label: "Alpine", content: "Thin air, steep lines." },
    { value: "b", tag: "02 · Coast", label: "Bay", content: "Salt, fog, gulls." },
    { value: "c", tag: "03 · Mesa", label: "Canyon", content: "Red rock, deep time." },
  ],
  orientation: "vertical",
});
</script>

<div
  class="relative mx-auto w-full max-w-[32rem] rounded-lg border bg-surface-raised p-4"
  {...machine.getRootProps()}>
  <div class="carousel-viewport-vertical" {...machine.getItemGroupProps()}>
    <template for={machine.getItemIndexes()} as={row} key={row.value}>
      <div class="carousel-slide-vertical" {...machine.getItemProps(row)}>
        <div
          class="flex h-full flex-col items-center justify-center rounded-md border bg-surface p-4 text-center">
          <span class="type-code text-primary">{row.tag}</span>
          <div class="mt-1 type-body-emphasized">{row.label}</div>
          <div class="mt-1 type-caption text-muted">{row.content}</div>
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
      {...machine.getPrevTriggerProps()}>˄</button>
    <div class="flex flex-1 items-center justify-center gap-1"
      {...machine.getIndicatorGroupProps()}>
      <template for={machine.getItemIndexes()} as={row} key={row.value}>
        <button
          class="bare carousel-indicator-vertical"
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
      {...machine.getNextTriggerProps()}>˅</button>
  </div>
</div>

<style>
.carousel-viewport-vertical {
  @apply flex flex-col h-40 snap-y snap-mandatory overflow-y-auto scroll-smooth select-none;
}

.carousel-viewport-vertical[data-dragging] {
  @apply snap-none scroll-auto;
}

.carousel-slide-vertical {
  @apply h-full w-full shrink-0 min-w-0 snap-start transition-opacity duration-base ease-standard opacity-50;
}

.carousel-slide-vertical[data-inview] {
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

.carousel-indicator-vertical {
  @apply h-2 w-2 rounded-full border bg-surface-raised transition-all duration-base ease-standard;
}

.carousel-indicator-vertical[aria-current="true"] {
  @apply h-4 w-2 bg-primary border-transparent;
}

.carousel-indicator-vertical[data-focus] {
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
