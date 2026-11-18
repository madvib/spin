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

<div {...s.Root({ base: "grid w-full grid-cols-2 gap-3" })}>
  <template for={s.getItems()} as={row} key={row.value}>
    <button
      {...s.Item(row, {
        base: "bare flex flex-col items-stretch justify-between gap-0 p-0 overflow-hidden rounded-lg border bg-surface text-left transition-all",
        selected: "border-primary ring-1 ring-primary",
      })}
    >
      <span {...s.ItemSwatch(row, { base: "block w-full bg-surface px-3 py-2" })}>
        <span {...s.ItemLabel(row, { base: "block type-label" })}>{row.label}</span>
        <span class="mt-1 inline-block rounded-sm bg-primary px-2 py-1 type-caption text-on-primary">Aa</span>
      </span>
      <span class="flex w-full items-center justify-between bg-surface-raised px-3 py-1 type-caption text-muted">
        <span>{row.value}</span>
        <span show={s.getItemState(row).selected} {...s.ItemIndicator(row, { base: "inline-block i-lucide-check h-3 w-3 text-primary" })}></span>
      </span>
    </button>
  </template>
</div>
