<script lang="ts">
  import { datePicker } from "../date-picker.presentation.ts";

  const machine = datePicker({});
</script>
<div class="relative w-full max-w-[20rem]">
  <label class="block transition-opacity duration-fast ease-decelerate" for={machine.getTriggerProps()["id"]}>Date</label>

  <button class="secondary s-sm w-full items-center justify-between gap-2" {...machine.getTriggerProps()}>
    <span class="flex min-w-0 items-center gap-1">
      <template for={machine.getValueTextRows()} as={row} key={row.value}>
        <span show={!row.first} aria-hidden="true">–</span>
        <span class="truncate">{row.text}</span>
      </template>
    </span>
    <span class="i-lucide-chevron-down shrink-0 type-caption transition-transform duration-fast ease-decelerate" aria-hidden="true"></span>
  </button>

  <div class="absolute left-0 top-full z-dropdown mt-1 w-full origin-top-left transition duration-fast ease-decelerate" {...machine.getContentProps()}>
    <div class="rounded-lg border bg-surface-raised p-3 shadow-lg">
      <div class="mb-2 flex items-center justify-between gap-2">
        <button class="ghost icon s-sm" {...machine.getPrevTriggerProps()}>
          <span class="i-lucide-chevron-left type-code" aria-hidden="true"></span>
        </button>
        <button class="ghost s-sm" {...machine.getViewControlProps()}>
          <template for={machine.getViewTextRows()} as={row} key={row.value}>
            <span>{row.text}</span>
          </template>
        </button>
        <button class="ghost icon s-sm" {...machine.getNextTriggerProps()}>
          <span class="i-lucide-chevron-right type-code" aria-hidden="true"></span>
        </button>
      </div>

      <div {...machine.getGridProps()}>
        <template for={machine.getWeekdayLabels()} as={day_}>
          <span class="text-center type-caption-emphasized text-muted">{day_}</span>
        </template>
        <template for={machine.getCells()} as={cell} key={cell.key}>
          <button class="bare h-7 rounded-sm tabular-nums transition-colors duration-fast ease-decelerate hover:bg-surface focus-visible:outline-none" {...machine.getCellProps(cell)}>{machine.getCellProps(cell).text}</button>
        </template>
      </div>

      <div class="mt-2 flex justify-end">
        <button class="ghost s-sm" {...machine.getClearTriggerProps()}>Clear</button>
      </div>
    </div>
  </div>
</div>

<style>
[data-part="trigger"][data-state="open"] {
  @apply border-primary;
}

[data-part="trigger"][data-state="open"] > [aria-hidden="true"] {
  @apply rotate-180;
}

[data-part="content"]:not([data-state="open"]) {
  @apply pointer-events-none invisible scale-95 opacity-0;
}

[data-part="cell"][data-selected] {
  @apply bg-selected text-on-selected;
}

[data-part="cell"][data-in-range] {
  @apply bg-surface-sunken;
}

[data-part="cell"][aria-disabled="true"] {
  @apply pointer-events-none opacity-40;
}

[data-part="cell"][data-outside] {
  @apply opacity-60;
}
</style>
