<script lang="ts">
import { carousel } from "../carousel.presentation.ts";

const machine = carousel({
  allowMouseDrag: true,
  items: [
    { value: "sarah", initials: "SJ", role: "Marketing Director", label: "Sarah Johnson", content: "Ships on time with zero visual drift across themes." },
    { value: "michael", initials: "MC", role: "Engineering Lead", label: "Michael Chen", content: "Deterministic state machines and zero flaky selectors." },
    { value: "emily", initials: "ER", role: "Design Systems", label: "Emily Rodriguez", content: "Every token lands cleanly without one-off overrides." },
  ],
});
</script>

<div
  class="relative mx-auto w-full max-w-[32rem] rounded-lg border bg-surface-raised p-4"
  {...machine.getRootProps()}>
  <div class="carousel-viewport" {...machine.getItemGroupProps()}>
    <template for={machine.getItemIndexes()} as={row} key={row.value}>
      <div class="carousel-slide" {...machine.getItemProps(row)}>
        <div
          class="flex min-h-[8rem] flex-col items-center justify-center rounded-md border bg-surface p-6 text-center">
          <span class="i-lucide-quote icon-lg text-primary"
            aria-hidden="true"></span>
          <p class="italic">"{row.content}"</p>
          <div class="mt-3 flex items-center justify-center gap-1"
            aria-hidden="true">
            <span class="i-lucide-star type-code text-semantic-warning"></span><span class="i-lucide-star type-code text-semantic-warning"></span><span class="i-lucide-star type-code text-semantic-warning"></span><span class="i-lucide-star type-code text-semantic-warning"></span><span class="i-lucide-star type-code text-semantic-warning"></span>
          </div>
          <div class="mt-3 flex items-center gap-2">
            <span class="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-primary type-caption-emphasized text-on-primary">{row.initials}</span>
            <div class="text-left">
              <div class="type-label">{row.label}</div>
              <div class="type-caption text-muted">{row.role}</div>
            </div>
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

.carousel-slide {
  @apply w-full shrink-0 min-w-0 snap-start transition-opacity duration-base ease-standard opacity-50;
}

.carousel-slide[data-inview] {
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
