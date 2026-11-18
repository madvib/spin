<script lang="ts">
import { combobox } from "@spinjs/components/combobox";

const s = combobox({});
</script>

<div {...s.Root({ base: "relative w-full" })}>
  <div {...s.Control({ base: "relative" })}>
    <button
      data-testid="token-combobox-trigger"
      {...s.Trigger({ focusable: true }, {
        base: "bare flex w-full cursor-pointer items-center gap-2 rounded-md border border-dashed bg-surface px-2 py-1 text-left shadow-none hover:border-primary",
      })}
    >
      <span show={!s.inputValue} class="i-lucide-swatch-book inline-block shrink-0 icon-sm" aria-hidden="true"></span>
      <span class={["min-w-0 flex-1 truncate", { "text-muted": !s.inputValue }]}>{s.inputValue || "Search theme colors…"}</span>
      <span {...s.TriggerIndicator()}><span class="inline-block icon-sm i-lucide-chevron-down" aria-hidden="true"></span></span>
    </button>
    <div {...s.Positioner({
      base: "absolute left-0 top-full z-dropdown mt-1 w-max min-w-[16rem] max-w-[24rem] origin-top transition duration-fast ease-decelerate",
      closed: "pointer-events-none invisible scale-95 opacity-0",
    })}>
      <div {...s.Content({ base: "overflow-hidden rounded-lg border bg-surface-raised shadow-lg" })}>
        <div class="border-b p-1">
          <input
            data-testid="token-combobox-input"
            placeholder="Search the palette…"
            {...s.Input({ base: "w-full placeholder:text-muted" })}
          />
        </div>
        <div {...s.List({ base: "max-h-[15rem] overflow-y-auto p-1" })}>
          <template for={s.getBlocks()} as={block} key={block.id}>
            <div {...s.ItemGroup(block, { base: "py-1" })}>
              <span {...s.ItemGroupLabel(block, { base: "block px-2 py-1 type-caption-emphasized text-muted" })}>{block.label}</span>
              <template for={s.getRows(block)} as={row} key={row.value}>
                <div {...s.Item(row, { base: "relative flex cursor-pointer select-none items-center gap-3 rounded-md px-2 py-1 type-body hover:bg-surface-sunken" })}>
                  <swatch show={!row.meta?.kind || row.meta?.kind === "color"} class="shrink-0" aria-hidden="true" style={'--swatch: ' + (row.meta?.swatch ?? 'transparent')}></swatch>
                  <span show={row.meta?.kind === "family"} class="shrink-0 type-body" aria-hidden="true" style={'font-family: ' + (row.meta?.sample ?? 'inherit')}>Ag</span>
                  <span show={row.meta?.kind === "size"} class="shrink-0" aria-hidden="true" style={'font-size: ' + (row.meta?.sample ?? 'inherit')}>Ag</span>
                  <span show={row.meta?.kind === "weight"} class="shrink-0 type-body" aria-hidden="true" style={'font-weight: ' + (row.meta?.sample ?? 'inherit')}>Ag</span>
                  <span show={row.meta?.kind === "tracking"} class="shrink-0 type-body" aria-hidden="true" style={'letter-spacing: ' + (row.meta?.sample ?? 'normal')}>Ag</span>
                  <span show={row.meta?.kind === "leading"} class="shrink-0 type-body" aria-hidden="true" style={'line-height: ' + (row.meta?.sample ?? 'normal')}>Ag</span>
                  <span show={row.meta?.kind === "value"} class="shrink-0 type-code text-muted" aria-hidden="true">{row.meta?.sample}</span>
                  <span {...s.ItemText(row, { base: "min-w-0 flex-1 break-all" })}>{row.label}</span>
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
