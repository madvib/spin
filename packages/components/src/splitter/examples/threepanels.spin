<script lang="ts">
import { splitter } from "../splitter.presentation.ts";

const machine = splitter({
 panels:
  '[{"id":"explorer","minSize":15},{"id":"editor","minSize":30},{"id":"inspector","minSize":15}]',
 size: "[25, 50, 25]",
});
</script>

<div class="h-60 w-full">
 <div class="gap-2" {...machine.getRootProps()}>
  <template for={machine.getItems()} as={row} key={row.id}>
   <div
    {...machine.getItemProps(row)}
   ><span class="p-3 type-caption-emphasized text-muted" {...machine.getItemLabelProps(row)}>{row.id}</span><span
    class="rounded-full bg-border-strong transition-all duration-fast ease-decelerate"
    {...machine.getItemIndicatorProps(row)}
   ></span></div>
  </template>
 </div>
</div>

<style>
[data-part="item"] {
  @apply min-h-0 min-w-0 rounded-md border bg-surface-raised transition-colors duration-fast ease-decelerate;
}

[data-part="item"][data-type="handle"] {
  @apply grid shrink-0 place-items-center border-transparent bg-transparent hover:bg-surface-sunken focus:bg-surface-sunken;
}

[data-part="item"][data-type="handle"][data-orientation="horizontal"] {
  @apply w-2 cursor-col-resize;
}

[data-part="item"][data-type="handle"][data-orientation="vertical"] {
  @apply h-2 cursor-row-resize;
}

[data-part="itemLabel"] {
  @apply block;
}

[data-part="itemLabel"][data-type="handle"] {
  @apply hidden;
}

[data-part="itemIndicator"] {
  @apply hidden;
}

[data-part="itemIndicator"][data-type="handle"] {
  @apply block;
}

[data-part="itemIndicator"][data-orientation="horizontal"] {
  @apply h-8 w-1;
}

[data-part="itemIndicator"][data-orientation="vertical"] {
  @apply h-1 w-8;
}
</style>
