<script lang="ts">
import { tags } from "../tags.presentation.ts";

const machine = tags({
 defaultValue: '["TypeScript","React","CSS"]',
 placeholder: "Add a skill…",
});
</script>
<div class="w-full" {...machine.getRootProps()}>
 <label
  class="mb-1 block transition-opacity duration-fast ease-decelerate"
  {...machine.getLabelProps()}>Skills</label>
 <div
  class="flex flex-wrap items-center gap-1 rounded-md border bg-surface-raised p-1 transition-shadow duration-fast ease-decelerate"
  {...machine.getControlProps()}>
  <template for={machine.getTags()} as={row}
   key={row.value + ":" + row.occurrence}>
   <span
    class="inline-flex items-center gap-1 rounded-sm border bg-surface py-1 pl-2 pr-1 type-caption transition-colors duration-fast ease-decelerate"
    {...machine.getItemProps(row)}>
    <span class="inline-flex items-center gap-1"
     {...machine.getItemPreviewProps(row)}>
     <span class="truncate"
      {...machine.getItemTextProps(row)}>{row.value}</span>
     <button
      class="bare ghost icon s-sm"
      {...machine.getItemDeleteTriggerProps(row)}><span class="i-lucide-x type-caption" aria-hidden="true"></span></button>
    </span>
    <input
   class="bare w-20 rounded-sm px-1 py-1"
   {...machine.getItemInputProps(row)}>
   </span>
  </template>
  <input
  class="bare min-w-16 flex-1 bg-transparent py-1 outline-none "
  {...machine.getInputProps()}>
  <button aria-label="Clear tags"
   class="ghost icon s-sm"
   {...machine.getClearTriggerProps()}><span class="i-lucide-x type-caption" aria-hidden="true"></span></button>
 </div>
 <input {...machine.getHiddenInputProps()} />
 <div class="visually-hidden" {...machine.getLiveRegionProps()}></div>
</div>

<style>
[data-part="label"][data-disabled] {
  @apply opacity-50;
}

[data-part="control"][data-focus] {
  @apply ring-2 ring-border-strong;
}

[data-part="item"][data-highlighted] {
  @apply border-primary text-primary;
}

[data-part="delete-btn"][data-highlighted] {
  @apply text-primary;
}
</style>
