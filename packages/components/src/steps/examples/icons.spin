<script lang="ts">
import { steps } from "../steps.presentation.ts";

const s = steps({
 count: 4,
 titles: ["Profile", "Settings", "Sync", "Complete"],
 step: 1,
});
</script>

<div {...s.Root({ base: "w-full" })}>
 <ol {...s.List({ base: "row-list items-start gap-1" })}>
  <template for={s.getItems()} as={row} key={row}>
   <li {...s.Item(row, { base: "relative flex min-w-0 items-center not-last:flex-1" })}>
    <button {...s.Trigger(row, { base: "bare flex shrink-0 items-center gap-3 bg-transparent text-left" })}><span {...s.Indicator(row, {
      base: "relative grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 border-solid type-label",
      upcoming: "border bg-surface-raised text-muted",
      complete: "border-primary bg-primary text-on-primary",
      current: "border-primary bg-primary text-on-primary",
    })}><span class="i-lucide-user type-code" aria-hidden="true" show={row === 0}></span><span class="i-lucide-settings type-code" aria-hidden="true" show={row === 1}></span><span class="i-lucide-refresh-cw type-code" aria-hidden="true" show={row === 2}></span><span class="i-lucide-check type-code" aria-hidden="true" show={row === 3}></span></span><span class="type-label">{s.getItemTitle(row)}</span></button><span show={row < s.count - 1} aria-hidden="true" {...s.Separator(row, {
      base: "mx-3 h-1 flex-1 bg-border",
      complete: "bg-primary",
    })}></span>
   </li>
  </template>
 </ol>
 <template for={s.getItems()} as={row} key={row}>
  <div {...s.Content(row)}></div>
 </template>
</div>
