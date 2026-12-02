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
 <div {...outer.Root({ base: "gap-2" })}>
  <template for={outer.getItems()} as={row} key={row.id}>
   <div {...outer.Item(row, {
     base: "min-h-0 min-w-0 rounded-md border bg-surface-raised transition-colors duration-fast ease-decelerate",
     handle: "grid shrink-0 place-items-center border-transparent bg-transparent hover:bg-surface-sunken focus:bg-surface-sunken",
     handleHorizontal: "w-2 cursor-col-resize",
     handleVertical: "h-2 cursor-row-resize",
   })}>
    <span
      show={row.id !== "middle"}
      {...outer.ItemLabel(row, { base: "block p-2 type-caption text-muted", handle: "hidden" })}
    >{row.id}</span>
    <span {...outer.ItemIndicator(row, {
      base: "hidden rounded-full bg-border-strong transition-all duration-fast ease-decelerate",
      handle: "block",
      horizontal: "h-8 w-1",
      vertical: "h-1 w-8",
    })}></span>
    <div
      {...inner.Root({ base: "h-full w-full gap-2" })}
      show={row.id === "middle"}
    >
     <template for={inner.getItems()} as={cell} key={cell.id}>
      <div {...inner.Item(cell, {
        base: "min-h-0 min-w-0 rounded-md border bg-surface-raised transition-colors duration-fast ease-decelerate",
        handle: "grid shrink-0 place-items-center border-transparent bg-transparent hover:bg-surface-sunken focus:bg-surface-sunken",
        handleHorizontal: "w-2 cursor-col-resize",
        handleVertical: "h-2 cursor-row-resize",
      })}>
       <span {...inner.ItemLabel(cell, { base: "block p-2 type-caption text-muted", handle: "hidden" })}>{cell.id}</span>
       <span {...inner.ItemIndicator(cell, {
         base: "hidden rounded-full bg-border-strong transition-all duration-fast ease-decelerate",
         handle: "block",
         horizontal: "h-8 w-1",
         vertical: "h-1 w-8",
       })}></span>
      </div>
     </template>
    </div>
   </div>
  </template>
 </div>
</div>
