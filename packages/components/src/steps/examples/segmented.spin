<script lang="ts">
import { steps } from "../steps.presentation.ts";

const s = steps({
 count: 4,
 titles: ["Build", "Test", "Rollout", "Verify"],
 step: 1,
});
</script>

<div {...s.Root({ base: "w-full" })}>
 <div class="mb-3 flex items-center justify-between gap-2">
  <span class="type-label">Deploy #4821</span>
  <span
   class="type-caption text-muted">Step {s.value + 1} of {s.count}</span>
 </div>

 <div class="flex items-center gap-4">
  <button {...s.PrevTrigger({ base: "secondary icon s-sm disabled:opacity-50" })}><span class="i-lucide-chevron-left"></span></button>
  <ol {...s.List({ base: "row-list flex-1 items-start gap-1" })}>
   <template for={s.getItems()} as={row} key={row}>
    <li {...s.Item(row, { base: "relative flex min-w-0 items-center not-last:flex-1" })}>
    <button {...s.Trigger(row, { base: "bare flex shrink-0 items-center gap-3 bg-transparent text-left" })}><span {...s.Indicator(row, {
      base: "relative grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 border-solid type-label",
      upcoming: "border bg-surface-raised text-muted",
      complete: "border-primary bg-primary text-on-primary",
      current: "border-primary bg-primary text-on-primary",
    })}></span><span class="type-label">{s.getItemTitle(row)}</span></button><span show={row < s.count - 1} aria-hidden="true" {...s.Separator(row, {
      base: "mx-3 h-1 flex-1 bg-primary/20",
      complete: "bg-primary",
    })}></span>
    </li>
   </template>
  </ol>
  <button {...s.NextTrigger({ base: "secondary icon s-sm disabled:opacity-50" })}><span class="i-lucide-chevron-right"></span></button>
 </div>

 <template for={s.getItems()} as={row} key={row}>
  <div {...s.Content(row)}></div>
 </template>
</div>
