<script lang="ts">
import { steps } from "../steps.presentation.ts";

const s = steps({
 count: 4,
 titles: ["Profile", "Settings", "Sync", "Complete"],
 step: 1,
 orientation: "vertical",
});
</script>

<div {...s.Root({ base: "w-full" })}>
 <div class="mb-3 flex items-center justify-between gap-2">
  <span class="type-label">Onboarding</span>
  <span
   class="type-caption text-muted">Step {s.value + 1} of {s.count}</span>
 </div>

 <ol {...s.List({ base: "flow-list flex flex-col items-stretch gap-1" })}>
  <template for={s.getItems()} as={row} key={row}>
   <li {...s.Item(row, { base: "relative flex min-w-0 flex-col items-start" })}>
    <button {...s.Trigger(row, { base: "bare flex shrink-0 items-center gap-3 bg-transparent text-left" })}><span {...s.Indicator(row, {
      base: "relative grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 border-solid type-label",
      upcoming: "border bg-surface-raised text-muted",
      complete: "border-primary bg-primary text-on-primary",
      current: "border-primary bg-surface text-primary",
    })}><span aria-hidden="true" show={s.getItemState(row).completed}><span class="i-lucide-check type-code"></span></span><span aria-hidden="true" show={s.getItemState(row).completed === false && row === 0}><span class="i-lucide-user type-code"></span></span><span aria-hidden="true" show={s.getItemState(row).completed === false && row === 1}><span class="i-lucide-settings type-code"></span></span><span aria-hidden="true" show={s.getItemState(row).completed === false && row === 2}><span class="i-lucide-refresh-cw type-code"></span></span><span aria-hidden="true" show={s.getItemState(row).completed === false && row === 3}><span class="i-lucide-check type-code"></span></span></span><span class="flex flex-col"><span class="type-label">{s.getItemTitle(row)}</span><span class="type-caption text-muted" show={row === 0}>Personal details</span><span class="type-caption text-muted" show={row === 1}>Account prefs</span><span class="type-caption text-muted" show={row === 2}>Sync data</span><span class="type-caption text-muted" show={row === 3}>All done</span></span></button><span show={row < s.count - 1} aria-hidden="true" {...s.Separator(row, {
      base: "ml-4 my-1 h-6 w-1 rounded-full bg-border",
      complete: "bg-primary",
    })}></span>
   </li>
  </template>
 </ol>

 <div {...s.Progress({ base: "mt-3 h-2 w-full overflow-hidden rounded-full bg-surface-sunken" })}>
  <div {...s.ProgressFill({ base: "h-full rounded-full bg-primary transition-all duration-fast ease-decelerate" })}></div>
 </div>

 <template for={s.getItems()} as={row} key={row}>
  <div {...s.Content(row, { base: "mt-3" })}>
   <p class="rounded-md border bg-surface-raised p-3">{s.getItemTitle(row)}</p>
  </div>
 </template>

 <div class="mt-3 flex items-center gap-2">
  <button {...s.PrevTrigger({ base: "secondary s-sm disabled:opacity-50" })}>Back</button>
  <button {...s.NextTrigger({ base: "s-sm disabled:opacity-50" })}>Next</button>
 </div>
</div>
