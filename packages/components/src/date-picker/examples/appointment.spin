<script lang="ts">
  import { datePicker } from "../date-picker.presentation.ts";

  const s = datePicker({});
</script>
<div class="relative w-full max-w-[20rem]">
  <label class="block transition-opacity duration-fast ease-decelerate" for={s.Trigger()["id"]}>Date</label>

  <button {...s.Trigger({
    base: "secondary s-sm w-full items-center justify-between gap-2",
    open: "border-primary",
  })}>
    <span class="flex min-w-0 items-center gap-1">
      <template for={s.getValueTextRows()} as={row} key={row.value}>
        <span show={!row.first} aria-hidden="true">–</span>
        <span class="truncate">{row.text}</span>
      </template>
    </span>
    <span {...s.TriggerIndicator({
      base: "i-lucide-chevron-down shrink-0 type-caption transition-transform duration-fast ease-decelerate",
      open: "rotate-180",
    })}></span>
  </button>

  <div {...s.Content({
    base: "absolute left-0 top-full z-dropdown mt-1 w-full origin-top-left transition duration-fast ease-decelerate",
    closed: "pointer-events-none invisible scale-95 opacity-0",
  })}>
    <div class="rounded-lg border bg-surface-raised p-3 shadow-lg">
      <div class="mb-2 flex items-center justify-between gap-2">
        <button {...s.PrevTrigger({ base: "ghost icon s-sm" })}>
          <span class="i-lucide-chevron-left type-code" aria-hidden="true"></span>
        </button>
        <button {...s.ViewControl({ base: "ghost s-sm" })}>
          <template for={s.getViewTextRows()} as={row} key={row.value}>
            <span>{row.text}</span>
          </template>
        </button>
        <button {...s.NextTrigger({ base: "ghost icon s-sm" })}>
          <span class="i-lucide-chevron-right type-code" aria-hidden="true"></span>
        </button>
      </div>

      <div {...s.Grid()}>
        <template for={s.getWeekdayLabels()} as={day_}>
          <span class="text-center type-caption-emphasized text-muted">{day_}</span>
        </template>
        <template for={s.getCells()} as={cell} key={cell.key}>
          <button {...s.Cell(cell, {
            base: "bare h-7 rounded-sm tabular-nums transition-colors duration-fast ease-decelerate hover:bg-surface focus-visible:outline-none",
            selected: "bg-selected text-on-selected",
            inRange: "bg-surface-sunken",
            disabled: "pointer-events-none opacity-40",
            outside: "opacity-60",
          })}>{s.Cell(cell).text}</button>
        </template>
      </div>

      <div class="mt-2 flex justify-end">
        <button {...s.ClearTrigger({ base: "ghost s-sm" })}>Clear</button>
      </div>
    </div>
  </div>
</div>
