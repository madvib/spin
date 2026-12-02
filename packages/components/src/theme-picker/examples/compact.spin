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

<div {...s.Root({ base: "relative inline-flex" })}>
  <button
    {...s.Trigger({
      base: "bare inline-flex items-center gap-1 rounded-md px-2 py-1 text-muted transition-colors hover:bg-surface",
    })}
  >
    <span class="inline-block i-lucide-palette h-4 w-4"></span>
    <span {...s.TriggerLabel()}>{s.value}</span>
  </button>
  <div {...s.Positioner({ base: "absolute z-dropdown" })}>
    <div {...s.Content({ base: "rounded-lg border bg-surface p-1 shadow-lg" })}>
      <div {...s.List()}>
        <template for={s.getItems()} as={row} key={row.value}>
          <div
            {...s.Item(row, {
              base: "bare flex w-full cursor-default items-center gap-2 rounded-md px-2 py-1 type-body transition-colors hover:bg-surface-raised",
            })}
          >
            <span {...s.ItemLabel(row, { base: "flex-1" })}>{row.label}</span>
            <span show={s.getItemState(row).selected} {...s.ItemIndicator(row, { base: "inline-block i-lucide-check h-3 w-3 text-primary" })}></span>
          </div>
        </template>
      </div>
    </div>
  </div>
</div>
