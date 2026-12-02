<script lang="ts">
import { listbox } from "@spinjs/components/listbox";

const s = listbox({});
</script>
<div {...s.Content()}>
  <template for={s.getBlocks()} as={block} key={block.id}>
    <template for={s.getRows(block)} as={row} key={row.value}>
      <div {...s.Item(row, {
        base: "flex min-h-0 w-full items-center justify-start gap-2 rounded-md border border-transparent bg-transparent px-2 py-1 text-left text-muted hover:bg-surface-sunken",
        highlighted: "bg-surface-sunken",
        selected: "bg-surface-sunken",
      })}>
        <span {...s.ItemText(row, { base: "truncate" })}>{row.label}</span>
        <span class="ms-auto truncate type-caption text-muted">{row.value}</span>
      </div>
    </template>
  </template>
</div>
