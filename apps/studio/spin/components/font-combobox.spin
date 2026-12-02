<script lang="ts">
import { combobox } from "@spinjs/components/combobox";

const s = combobox({});
</script>

<div {...s.Root({ base: "relative w-full min-w-0" })}>
  <div {...s.Control({ base: "relative min-w-0" })}>
    <input
      data-testid="font-combobox-input"
      style={'font-family: "' + s.inputValue + '", ui-sans-serif, system-ui, sans-serif'}
      {...s.Input({ base: "w-full min-w-0 placeholder:text-muted" })}
    />
    <div class="absolute inset-y-0 right-0 flex items-center gap-1 pr-1">
      <button {...s.ClearTrigger({ base: "ghost icon s-sm" })}><span aria-hidden="true"><span class="inline-block icon-sm i-lucide-x" aria-hidden="true"></span></span></button>
      <button {...s.Trigger({ base: "ghost icon s-sm" })}><span {...s.TriggerIndicator()}><span class="inline-block icon-sm i-lucide-chevron-down" aria-hidden="true"></span></span></button>
    </div>
    <div {...s.Positioner({
      base: "absolute left-0 top-full z-dropdown mt-1 w-full origin-top transition duration-fast ease-decelerate",
      closed: "pointer-events-none invisible scale-95 opacity-0",
    })}>
      <div {...s.Content({ base: "overflow-hidden rounded-lg border bg-surface-raised shadow-lg" })}>
        <div {...s.List({ base: "max-h-[15rem] overflow-y-auto p-1" })}>
          <template for={s.getBlocks()} as={block} key={block.id}>
            <div {...s.ItemGroup(block, { base: "py-1" })}>
              <span {...s.ItemGroupLabel(block, { base: "block px-2 py-1 type-caption-emphasized text-muted" })}>{block.label}</span>
              <template for={s.getRows(block)} as={row} key={row.value}>
                <div {...s.Item(row, { base: "relative flex cursor-default select-none items-center gap-2 rounded-md px-2 py-1 type-body" })}>
                  <span style={'font-family: "' + row.label + '", ui-sans-serif, system-ui, sans-serif'} {...s.ItemText(row, { base: "min-w-0 flex-1 truncate" })}>{row.label}</span>
                  <span {...s.ItemIndicator(row, { base: "shrink-0 type-caption text-primary" })}><span class="inline-block icon-sm i-lucide-check" aria-hidden="true"></span></span>
                </div>
              </template>
            </div>
          </template>
        </div>
      </div>
    </div>
  </div>
</div>
