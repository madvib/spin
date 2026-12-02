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

<div {...s.Root({ base: "flex flex-wrap items-center gap-2" })}>
  <template for={s.getItems()} as={row} key={row.value}>
    <button
      {...s.Item(row, {
        base: "bare inline-flex items-center gap-2 rounded-full border bg-surface px-3 py-1 transition-colors",
        selected: "border-primary ring-1 ring-primary",
      })}
    >
      <span {...s.ItemSwatch(row, { base: "inline-flex h-3 items-center gap-1" })}>
        <span class="h-2 w-2 shrink-0 rounded-full border bg-surface"></span>
        <span class="h-2 w-2 shrink-0 rounded-full bg-primary"></span>
        <span class="h-2 w-2 shrink-0 rounded-full bg-text"></span>
      </span>
      <span {...s.ItemLabel(row)}>{row.label}</span>
      <span show={s.getItemState(row).selected} {...s.ItemIndicator(row, { base: "inline-block i-lucide-check h-3 w-3 text-primary" })}></span>
    </button>
  </template>
</div>
