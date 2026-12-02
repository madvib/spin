<script lang="ts">
import { carousel } from "../carousel.presentation.ts";

const s = carousel({
  allowMouseDrag: true,
  items: [
    { value: "sarah", initials: "SJ", role: "Marketing Director", label: "Sarah Johnson", content: "Ships on time with zero visual drift across themes." },
    { value: "michael", initials: "MC", role: "Engineering Lead", label: "Michael Chen", content: "Deterministic state machines and zero flaky selectors." },
    { value: "emily", initials: "ER", role: "Design Systems", label: "Emily Rodriguez", content: "Every token lands cleanly without one-off overrides." },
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
