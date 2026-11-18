<script lang="ts">
import { combobox } from "@spinjs/components/combobox";

const s = combobox({
  placeholder: "Search Brand, Tokens, Components, Diagnostics…",
});
</script>

<div {...s.Root({ base: "w-full" })}>
  <div {...s.Control({ base: "flex items-center gap-2 border-b px-3 py-2" })}>
    <span class="pointer-events-none flex shrink-0 items-center text-muted" aria-hidden="true">
      <span class="inline-block icon-sm i-lucide-search"></span>
    </span>
    <input
      data-testid="command-palette-input"
      placeholder="Search Brand, Tokens, Components, Diagnostics…"
      {...s.Input({ base: "bare w-full placeholder:text-muted" })}
    />
    <kbd class="shrink-0">esc</kbd>
  </div>
  <div {...s.Positioner()}>
    <div {...s.Content()}>
      <div {...s.List({ base: "max-h-64 overflow-y-auto p-2" })}>
        <template for={s.getBlocks()} as={block} key={block.id}>
          <div {...s.ItemGroup(block, { base: "py-1" })}>
            <span {...s.ItemGroupLabel(block, { base: "block px-2 py-1 type-caption-emphasized text-muted" })}>{block.label}</span>
            <template for={s.getRows(block)} as={row} key={row.value}>
              <div
                data-command={row.value}
                {...s.Item(row, {
                  base: "relative flex cursor-pointer select-none items-center gap-2 rounded-md px-2 py-2 type-body transition-colors duration-fast",
                  highlighted: "bg-surface-sunken text-primary",
                })}
              >
                <span {...s.ItemText(row, { base: "min-w-0 flex-1 truncate" })}>{row.label}</span>
                <span {...s.ItemIndicator(row, { base: "shrink-0 type-caption text-muted" })}><span class="inline-block icon-sm i-lucide-corner-down-left" aria-hidden="true"></span></span>
              </div>
            </template>
          </div>
        </template>
      </div>
      <div class="flex items-center justify-between border-t bg-surface px-3 py-2 type-caption text-muted">
        <span>↑↓ to navigate · ↵ to select · esc to close</span>
        <span>⌘K</span>
      </div>
    </div>
  </div>
</div>
