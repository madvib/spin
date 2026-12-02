<script lang="ts">
import { tags } from "../tags.presentation.ts";
import { combobox } from "../../combobox/combobox.presentation.ts";

const t = tags({});
const c = combobox({items: [{"value":"react","label":"React"},{"value":"solid","label":"Solid"},{"value":"svelte","label":"Svelte"},{"value":"vue","label":"Vue"}]});
</script>
<div class="w-full">
 <label {...t.Label({ base: "mb-1 block" })}>Frameworks</label>
 <div {...t.Control({
  base: "flex flex-wrap items-center gap-1 rounded-md border bg-surface-raised p-1",
  focused: "ring-2 ring-border-strong",
 })}>
  <template for={t.getTags()} as={row}
   key={row.value + ":" + row.occurrence}>
   <span {...t.Item(row, {
    base: "inline-flex items-center gap-1 rounded-sm border bg-surface py-1 pl-2 pr-1 type-caption",
    highlighted: "border-primary text-primary",
   })}>
    <span {...t.ItemPreview(row, { base: "inline-flex items-center gap-1" })}>
     <span {...t.ItemText(row, { base: "truncate" })}>{row.value}</span>
     <button {...t.ItemDeleteTrigger(row, {
      base: "bare inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-sm text-muted",
      highlighted: "text-primary",
     })}><span class="i-lucide-x type-caption" aria-hidden="true"></span></button>
    </span>
    <input {...t.ItemInput(row, { base: "bare w-20 rounded-sm px-1 py-1" })}>
   </span>
  </template>
  <div {...c.Root({ base: "relative flex min-w-16 flex-1" })}>
   <input {...c.Input({ base: "bare min-w-16 flex-1" })}>
   <button aria-hidden="true" tabindex="-1" {...c.ClearTrigger({ base: "hidden" })}></button>
   <div {...c.Positioner({
    base: "absolute left-0 top-full z-dropdown mt-1 w-full origin-top",
    closed: "pointer-events-none invisible scale-95 opacity-0",
   })}>
    <div {...c.Content({ base: "overflow-hidden rounded-lg border bg-surface-raised shadow-lg" })}>
     <div {...c.List({ base: "max-h-60 overflow-y-auto p-1", empty: "hidden" })}>
      <template for={c.getBlocks()} as={block} key={block.id}>
       <template for={c.getRows(block)} as={brow} key={brow.value}>
        <div {...c.Item(brow, {
         base: "relative flex cursor-default select-none items-center gap-2 rounded-md px-2 py-1 type-body",
         highlighted: "bg-surface",
        })}
         show={brow.label.toLowerCase().indexOf(c.inputValue.toLowerCase()) !== -1}
        >{brow.label}</div>
       </template>
      </template>
     </div>
    </div>
   </div>
  </div>
  <button aria-label="Clear tags" {...t.ClearTrigger({
   base: "bare inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-sm text-muted",
  })}><span class="i-lucide-x type-caption" aria-hidden="true"></span></button>
 </div>
 <input {...t.HiddenInput()} />
</div>
