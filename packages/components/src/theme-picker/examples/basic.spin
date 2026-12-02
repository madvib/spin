<script lang="ts">
import { themePicker } from "../theme-picker.presentation.ts";

const s = themePicker({
  syncDocument: false,
  defaultValue: "silk",
  themes: [
    { value: "silk", label: "Silk" },
    { value: "neobrut", label: "Neobrut", modes: ["light"] },
    { value: "nord", label: "Nord" },
    { value: "synthwave", label: "Synthwave", modes: ["dark"] },
  ],
});
</script>

<div {...s.Root({ base: "relative inline-block" })}>
  <button
    {...s.Trigger({
      base: "bare inline-flex items-center gap-2 rounded-lg border bg-surface px-2 py-1 transition-colors hover:bg-surface-raised",
    })}
  >
    <span {...s.TriggerSwatch({ base: "inline-flex h-4 items-center gap-1" })}>
      <span class="h-2 w-2 shrink-0 rounded-full border bg-surface"></span>
      <span class="h-2 w-2 shrink-0 rounded-full bg-primary"></span>
      <span class="h-2 w-2 shrink-0 rounded-full bg-text"></span>
    </span>
    <span {...s.TriggerLabel()}>{s.value}</span>
    <span {...s.TriggerIndicator({ base: "inline-block i-lucide-chevron-down icon-sm text-muted" })}></span>
  </button>
  <div {...s.Positioner({ base: "absolute z-dropdown" })}>
    <div {...s.Content({ base: "panel" })}>
      <div {...s.List({ base: "panel-list" })}>
        <template for={s.getItems()} as={row} key={row.value}>
          <div
            {...s.Item(row, {
              base: "bare flex w-full cursor-default items-center gap-2 rounded-md px-2 py-1 type-body transition-colors",
            })}
          >
            <span {...s.ItemSwatch(row, { base: "inline-flex h-4 items-center gap-1" })}>
              <span class="h-3 w-3 shrink-0 rounded-full border bg-surface"></span>
              <span class="h-3 w-3 shrink-0 rounded-full bg-primary"></span>
              <span class="h-3 w-3 shrink-0 rounded-full bg-text"></span>
            </span>
            <span {...s.ItemLabel(row, { base: "flex-1" })}>{row.label}</span>
            <span class="inline-block i-lucide-sun h-3 w-3 text-muted" show={s.getItemState(row).dualMode}></span>
            <span show={s.getItemState(row).selected} {...s.ItemIndicator(row, { base: "inline-block i-lucide-check h-4 w-4 text-primary" })}></span>
          </div>
        </template>
      </div>
    </div>
  </div>
</div>
