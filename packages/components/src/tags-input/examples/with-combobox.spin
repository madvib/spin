<script lang="ts">
import { tags } from "../tags.presentation.ts";
import { combobox } from "../../combobox/combobox.presentation.ts";

const machine_tags = tags({});
const machine_combobox = combobox({items: [{"value":"react","label":"React"},{"value":"solid","label":"Solid"},{"value":"svelte","label":"Svelte"},{"value":"vue","label":"Vue"}]});
</script>
<div class="w-full">
 <label class="mb-1 block"
  {...machine_tags.getLabelProps()}>Frameworks</label>
 <div
  class="flex flex-wrap items-center gap-1 rounded-md border bg-surface-raised p-1"
  {...machine_tags.getControlProps()}>
  <template for={machine_tags.getTags()} as={row}
   key={row.value + ":" + row.occurrence}>
   <span
    class="inline-flex items-center gap-1 rounded-sm border bg-surface py-1 pl-2 pr-1 type-caption"
    {...machine_tags.getItemProps(row)}>
    <span class="inline-flex items-center gap-1"
     {...machine_tags.getItemPreviewProps(row)}>
     <span class="truncate"
      {...machine_tags.getItemTextProps(row)}>{row.value}</span>
     <button
      class="bare inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-sm text-muted"
      {...machine_tags.getItemDeleteTriggerProps(row)}><span class="i-lucide-x type-caption" aria-hidden="true"></span></button>
    </span>
    <input
   class="bare w-20 rounded-sm px-1 py-1"
   {...machine_tags.getItemInputProps(row)}>
   </span>
  </template>
  <div class="relative flex min-w-16 flex-1" {...machine_combobox.getRootProps()}>
   <input
  class="bare min-w-16 flex-1"
  {...machine_combobox.getInputProps()}>
   <button aria-hidden="true" tabindex="-1" class="hidden"
    {...machine_combobox.getClearTriggerProps()}></button>
   <div class="absolute left-0 top-full z-dropdown mt-1 w-full origin-top"
    {...machine_combobox.getPositionerProps()}>
    <div
     class="overflow-hidden rounded-lg border bg-surface-raised shadow-lg"
     {...machine_combobox.getContentProps()}>
     <div class="max-h-60 overflow-y-auto p-1"
      {...machine_combobox.getListProps()}>
      <template for={machine_combobox.getBlocks()} as={block}
       key={block.id}>
       <template for={machine_combobox.getRows(block)} as={brow}
        key={brow.value}>
        <div
         class="relative flex cursor-default select-none items-center gap-2 rounded-md px-2 py-1 type-body"
         show={brow.label.toLowerCase().indexOf(machine_combobox.inputValue.toLowerCase()) !== -1}
         {...machine_combobox.getItemProps(brow)}>{brow.label}</div>
       </template>
      </template>
     </div>
    </div>
   </div>
  </div>
  <button aria-label="Clear tags"
   class="bare inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-sm text-muted"
   {...machine_tags.getClearTriggerProps()}><span class="i-lucide-x type-caption" aria-hidden="true"></span></button>
 </div>
 <input {...machine_tags.getHiddenInputProps()} />
</div>

<style>
[data-scope="tags-input"][data-part="item"][data-highlighted] {
  @apply border-primary text-primary;
}

[data-scope="combobox"][data-part="item"][data-highlighted] {
  @apply bg-surface;
}
</style>
