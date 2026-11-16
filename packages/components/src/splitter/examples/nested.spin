<script lang="ts">
import { splitter } from "../splitter.presentation.ts";

const outer = splitter({
 panels: '[{"id":"nav"},{"id":"middle"},{"id":"inspector"}]',
 size: "[25, 50, 25]",
});
const inner = splitter({
 panels: '[{"id":"top"},{"id":"bottom"}]',
 size: "[50, 50]",
 orientation: "vertical",
});
</script>

<div class="h-60 w-full">
 <div class="gap-2" {...outer.getRootProps()}>
  <template for={outer.getItems()} as={row} key={row.id}>
   <div
    {...outer.getItemProps(row)}
   ><span class="p-2 type-caption text-muted" {...outer.getItemLabelProps(row)}>{row.id}</span><span
   class="rounded-full bg-border-strong transition-all duration-fast ease-decelerate"
   {...outer.getItemIndicatorProps(row)}
  ></span><div
    class="h-full w-full gap-2"
    {...inner.getRootProps()}
    show={row.id === "middle"}
   >
    <template for={inner.getItems()} as={cell} key={cell.id}>
     <div
      {...inner.getItemProps(cell)}
     ><span class="p-2 type-caption text-muted" {...inner.getItemLabelProps(cell)}>{cell.id}</span><span
     class="rounded-full bg-border-strong transition-all duration-fast ease-decelerate"
     {...inner.getItemIndicatorProps(cell)}
    ></span></div>
    </template>
   </div></div>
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

[data-part="item"][data-id="middle"] [data-part="itemLabel"] {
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
