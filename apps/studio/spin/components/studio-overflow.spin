<script lang="ts">
import { menu } from "@spinjs/components/menu";

const s = menu({});
</script>

<div class="relative shrink-0">
  <button
    aria-label="Studio options"
    data-testid="studio-overflow"
    {...s.Trigger({ base: "bare inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md p-0 text-muted hover:bg-surface" })}
  >
    <span class="inline-block h-4 w-4 icon-md i-lucide-ellipsis-vertical" aria-hidden="true"></span>
  </button>
  <div {...s.Positioner({ base: "absolute right-0 z-dropdown w-max" })}>
    <div {...s.Content({ base: "rounded-lg border bg-surface-raised p-1 shadow-lg" })}>
      <template for={s.getBlocks()} as={block} key={block.id}>
        <div {...s.ItemGroup(block, { base: "py-1" })}>
          <span show={block.label !== null} {...s.ItemGroupLabel(block, { base: "block px-2 pb-1 type-caption-emphasized text-muted" })}>{block.label}</span>
          <template for={s.getRows(block)} as={row} key={row.value}>
            <div {...s.Item(row, { base: "bare relative flex items-center gap-2 rounded-md px-2 py-1 type-body transition-colors duration-fast cursor-default hover:bg-surface-sunken" })}>
              <span {...s.ItemText(row, { base: "min-w-0 flex-1 truncate" })}>{row.label}</span>
            </div>
          </template>
        </div>
        <hr show={block.separator} {...s.Separator(block)} />
      </template>
    </div>
  </div>
</div>
