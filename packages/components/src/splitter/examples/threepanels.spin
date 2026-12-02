<script lang="ts">
import { splitter } from "../splitter.presentation.ts";

const s = splitter({
 panels:
  '[{"id":"explorer","minSize":15},{"id":"editor","minSize":30},{"id":"inspector","minSize":15}]',
 size: "[25, 50, 25]",
});
</script>

<div class="h-60 w-full">
 <div {...s.Root({ base: "gap-2" })}>
  <template for={s.getItems()} as={row} key={row.id}>
   <div {...s.Item(row, {
     base: "min-h-0 min-w-0 rounded-md border bg-surface-raised transition-colors duration-fast ease-decelerate",
     handle: "grid shrink-0 place-items-center border-transparent bg-transparent hover:bg-surface-sunken focus:bg-surface-sunken",
     handleHorizontal: "w-2 cursor-col-resize",
     handleVertical: "h-2 cursor-row-resize",
   })}>
    <span {...s.ItemLabel(row, { base: "block p-3 type-caption-emphasized text-muted", handle: "hidden" })}>{row.id}</span>
    <span {...s.ItemIndicator(row, {
      base: "hidden rounded-full bg-border-strong transition-all duration-fast ease-decelerate",
      handle: "block",
      horizontal: "h-8 w-1",
      vertical: "h-1 w-8",
    })}></span>
   </div>
  </template>
 </div>
</div>
