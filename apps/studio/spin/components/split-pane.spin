<script lang="ts">
import { splitter } from "@spinjs/components/splitter";

const s = splitter({
  panels: '[{"id":"primary","minSize":25},{"id":"secondary","minSize":25}]',
  size: "[56, 44]",
});
</script>

<div {...s.Root({ base: "flex h-full min-h-0 flex-1 w-full gap-2" })}>
  <template for={s.getItems()} as={row} key={row.id}>
    <div
      show={row.type === "panel"}
      {...s.Item(row, { base: "flex h-full min-h-0 min-w-0 flex-col" })}
    >
      <slot name={row.id}></slot>
    </div>
    <div
      show={row.type === "handle"}
      {...s.Item(row, {
        base: "grid w-2 shrink-0 cursor-col-resize place-items-center rounded-md border border-solid border-transparent bg-transparent transition-colors hover:bg-surface-sunken",
      })}
    >
      <span {...s.ItemIndicator(row, { base: "block h-8 w-1 rounded-full bg-border-strong" })}></span>
    </div>
  </template>
</div>
