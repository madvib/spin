<script lang="ts">
import { tags } from "../tags.presentation.ts";

const t = tags({
 defaultValue: '["TypeScript","React","CSS"]',
 placeholder: "Add a skill…",
});
</script>
<div {...t.Root({ base: "w-full" })}>
 <label {...t.Label({
  base: "mb-1 block transition-opacity duration-fast ease-decelerate",
  disabled: "opacity-50",
 })}>Skills</label>
 <div {...t.Control({
  base: "flex flex-wrap items-center gap-1 rounded-md border bg-surface-raised p-1 transition-shadow duration-fast ease-decelerate",
  focused: "ring-2 ring-border-strong",
 })}>
  <template for={t.getTags()} as={row}
   key={row.value + ":" + row.occurrence}>
   <span {...t.Item(row, {
    base: "inline-flex items-center gap-1 rounded-sm border bg-surface py-1 pl-2 pr-1 type-caption transition-colors duration-fast ease-decelerate",
    highlighted: "border-primary text-primary",
   })}>
    <span {...t.ItemPreview(row, { base: "inline-flex items-center gap-1" })}>
     <span {...t.ItemText(row, { base: "truncate" })}>{row.value}</span>
     <button {...t.ItemDeleteTrigger(row, {
      base: "bare ghost icon s-sm",
      highlighted: "text-primary",
     })}><span class="i-lucide-x type-caption" aria-hidden="true"></span></button>
    </span>
    <input {...t.ItemInput(row, { base: "bare w-20 rounded-sm px-1 py-1" })}>
   </span>
  </template>
  <input {...t.Input({
   base: "bare min-w-16 flex-1 bg-transparent py-1 outline-none",
  })}>
  <button aria-label="Clear tags" {...t.ClearTrigger({ base: "ghost icon s-sm" })}><span class="i-lucide-x type-caption" aria-hidden="true"></span></button>
 </div>
 <input {...t.HiddenInput()} />
 <div {...t.LiveRegion({ base: "visually-hidden" })}></div>
</div>
