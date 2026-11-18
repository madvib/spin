<script lang="ts">
import { carousel } from "../carousel.presentation.ts";

const s = carousel({
  allowMouseDrag: true,
  items: [{ "value": "one", "label": "One", "content": "First." }, {
    "value": "two",
    "label": "Two",
    "content": "Second.",
  }],
});
</script>

<div {...s.Root({ base: "relative mx-auto w-full max-w-[32rem] rounded-lg border bg-surface-raised p-4" })}>
  <div {...s.ItemGroup({
    base: "flex gap-2 py-1 snap-x snap-mandatory overflow-x-auto scroll-smooth cursor-grab select-none",
    dragging: "cursor-grabbing snap-none scroll-auto",
  })}>
    <template for={s.getItemIndexes()} as={row} key={row.value}>
      <div {...s.Item(row, {
        base: "w-full shrink-0 min-w-0 snap-start transition-opacity duration-base ease-standard opacity-50",
        inView: "opacity-100",
      })}>
        <div
          class="flex min-h-[6rem] flex-col items-center justify-center rounded-md border bg-surface p-4 text-center">
          <div class="type-label">{row.label}</div>
          <div class="type-caption text-muted mt-1">{row.content}</div>
        </div>
      </div>
    </template>
  </div>

  <div {...s.Control({ base: "flex items-center justify-between gap-2 pt-3" })}>
    <button {...s.PrevTrigger({
      base: "ghost icon s-sm",
      focused: "ring-2 ring-border-strong",
    })}>‹</button>
    <template for={s.getProgressRows()} as={row} key={row.value}>
      <span {...s.ProgressText({ base: "type-caption text-muted" })}>{row.value}</span>
    </template>
    <button {...s.NextTrigger({
      base: "ghost icon s-sm",
      focused: "ring-2 ring-border-strong",
    })}>›</button>
  </div>
</div>
