<script lang="ts">
import { steps } from "../steps.presentation.ts";

const s = steps({
 count: 3,
 titles: ["Build", "Rollout", "Verify"],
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
    })}><span aria-hidden="true" show={s.getItemState(row).completed}><span class="i-lucide-check type-code"></span></span><span aria-hidden="true" show={s.getItemState(row).completed === false}>{row + 1}</span></span><span class="flex flex-col"><span class="type-label">{s.getItemTitle(row)}</span><span class="type-caption text-muted" show={row === 0}>Image &amp; tags</span><span class="type-caption text-muted" show={row === 1}>Canary &amp; regions</span><span class="type-caption text-muted" show={row === 2}>Health &amp; rollback</span></span></button><span show={row < s.count - 1} aria-hidden="true" {...s.Separator(row, {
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
