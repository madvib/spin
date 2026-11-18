<script lang="ts">
import { carousel } from "../carousel.presentation.ts";

const s = carousel({
  allowMouseDrag: true,
  autoplay: true,
  autoplayDelay: 2000,
  items: [
    { value: "a", tag: "01 · Peak", label: "Alpine", content: "Thin air, steep lines." },
    { value: "b", tag: "02 · Coast", label: "Bay", content: "Salt, fog, gulls." },
    { value: "c", tag: "03 · Mesa", label: "Canyon", content: "Red rock, deep time." },
  ],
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
          class="flex min-h-[8rem] flex-col items-center justify-center rounded-md border bg-surface p-6 text-center">
          <span class="type-code text-primary">{row.tag}</span>
          <div class="mt-1 type-body-emphasized">{row.label}</div>
          <div class="mt-1 type-caption text-muted">{row.content}</div>
        </div>
      </div>
    </template>
  </div>

  <div {...s.AutoplayProgress({
    base: "mt-2 h-1 overflow-hidden rounded-full bg-surface-raised opacity-0 transition-opacity duration-fast ease-standard pointer-events-none",
    playing: "opacity-100",
  })}>
    <div {...s.AutoplayProgressFill({
      base: "h-full w-full rounded-full bg-primary origin-left scale-x-0 transition-transform duration-fast ease-standard",
      playing: "scale-x-100",
    })}></div>
  </div>

  <div {...s.Control({ base: "flex items-center gap-2 pt-4" })}>
    <button {...s.PrevTrigger({
      base: "ghost icon s-sm",
      focused: "ring-2 ring-border-strong",
    })}>‹</button>
    <div {...s.IndicatorGroup({ base: "flex flex-1 items-center justify-center gap-1" })}>
      <template for={s.getItemIndexes()} as={row} key={row.value}>
        <button {...s.Indicator(row, {
          base: "bare h-2 w-2 rounded-full border bg-surface-raised transition-all duration-base ease-standard",
          current: "w-4 bg-primary border-transparent",
          focused: "ring-2 ring-border-strong",
        })}></button>
      </template>
    </div>
    <button {...s.AutoplayTrigger({
      base: "ghost icon s-sm",
      playing: "text-primary",
      focused: "ring-2 ring-border-strong",
    })}>▶</button>
    <template for={s.getProgressRows()} as={row} key={row.value}>
      <span {...s.ProgressText({ base: "type-caption text-muted" })}>{row.value}</span>
    </template>
    <button {...s.NextTrigger({
      base: "ghost icon s-sm",
      focused: "ring-2 ring-border-strong",
    })}>›</button>
  </div>
</div>
