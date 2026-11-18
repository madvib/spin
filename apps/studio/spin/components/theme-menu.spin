<script lang="ts">
import { menu } from "@spinjs/components/menu";

const s = menu({});
</script>

<div class="relative shrink-0">
  <button
    aria-label="Theme actions"
    data-testid="theme-menu"
    {...s.Trigger({ base: "bare inline-flex h-8 w-8 items-center justify-center rounded-md p-0 opacity-70 transition-opacity hover:opacity-100" })}
  >
    <span class="inline-block h-4 w-4 icon-md i-lucide-ellipsis-vertical" aria-hidden="true"></span>
  </button>
  <div {...s.Positioner({ base: "absolute right-0 z-dropdown w-max" })}>
    <div {...s.Content({ base: "rounded-lg border bg-surface-raised p-1 shadow-lg" })}>
      <template for={s.getBlocks()} as={block} key={block.id}>
        <div {...s.ItemGroup(block, { base: "py-1" })}>
          <template for={s.getRows(block)} as={row} key={row.value}>
            <div {...s.Item(row, { base: "bare relative flex items-center gap-2 rounded-md px-2 py-1 type-body transition-colors duration-fast cursor-default hover:bg-surface-sunken" })}>
              <span class="shrink-0 text-muted" aria-hidden="true"><span class="inline-block h-4 w-4 icon-md i-lucide-copy" aria-hidden="true" show={row.value === "duplicate"}></span><span class="inline-block h-4 w-4 icon-md i-lucide-rotate-cw" aria-hidden="true" show={row.value === "reload"}></span><span class="inline-block h-4 w-4 icon-md i-lucide-sun" aria-hidden="true" show={row.value === "add-light" || row.value === "remove-light"}></span><span class="inline-block h-4 w-4 icon-md i-lucide-moon" aria-hidden="true" show={row.value === "add-dark" || row.value === "remove-dark"}></span><span class="inline-block h-4 w-4 icon-md i-lucide-eraser" aria-hidden="true" show={row.value === "discard"}></span><span class="inline-block h-4 w-4 icon-md i-lucide-trash" aria-hidden="true" show={row.value === "delete"}></span></span>
              <span {...s.ItemText(row, { base: "min-w-0 flex-1 truncate" })}>{row.label}</span>
              <span {...s.ItemShortcut(row, { base: "shrink-0 type-caption text-muted" })}>{row.shortcut}</span>
            </div>
          </template>
        </div>
        <hr {...s.Separator(block)} />
      </template>
    </div>
  </div>
</div>