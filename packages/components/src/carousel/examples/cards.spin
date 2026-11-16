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
  <div {...machine.getItemGroupProps()}>
    <template for={machine.getItemIndexes()} as={row} key={row.value}>
      <div {...machine.getItemProps(row)}>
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

  <div {...machine.getAutoplayProgressProps()}>
    <div {...machine.getAutoplayProgressFillProps()}></div>
  </div>

  <div class="flex items-center gap-2 pt-4" {...machine.getControlProps()}>
    <button
      class="ghost icon s-sm"
      {...machine.getPrevTriggerProps()}>‹</button>
    <div class="flex flex-1 items-center justify-center gap-1"
      {...machine.getIndicatorGroupProps()}>
      <template for={machine.getItemIndexes()} as={row} key={row.value}>
        <button
          class="bare"
          {...machine.getIndicatorProps(row)}></button>
      </template>
    </div>
    <button
      class="ghost icon s-sm"
      {...machine.getAutoplayTriggerProps()}>▶</button>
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
  @apply w-[calc((100%_-_0.5rem)/2)] shrink-0 min-w-0 snap-start transition-opacity duration-base ease-standard opacity-50;
}

[data-part="item"][data-inview] {
  @apply opacity-100;
}

[data-part="autoplay-progress"] {
  @apply mt-2 h-1 overflow-hidden rounded-full bg-surface-raised opacity-0 transition-opacity duration-fast ease-standard pointer-events-none;
}

[data-part="autoplay-progress"][data-state="playing"] {
  @apply opacity-100;
}

[data-part="autoplay-progress-fill"] {
  @apply h-full w-full rounded-full bg-primary origin-left scale-x-0 transition-transform duration-fast ease-standard;
}

[data-part="autoplay-progress-fill"][data-state="playing"] {
  @apply scale-x-100;
}

[data-part="indicator"] {
  @apply h-2 w-2 rounded-full border bg-surface-raised transition-all duration-base ease-standard;
}

[data-part="indicator"][aria-current="true"] {
  @apply w-4 bg-primary border-transparent;
}

[data-part="indicator"][data-focus] {
  @apply ring-2 ring-border-strong;
}

[data-part="autoplay-trigger"][data-playing] {
  @apply text-primary;
}

[data-part="autoplay-trigger"][data-focus] {
  @apply ring-2 ring-border-strong;
}

[data-part="prev-trigger"][data-focus], [data-part="next-trigger"][data-focus] {
  @apply ring-2 ring-border-strong;
}
</style>
