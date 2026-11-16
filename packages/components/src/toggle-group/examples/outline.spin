<script lang="ts">
import { toggleGroup } from "../toggle-group.presentation.ts";

const machine = toggleGroup({
  items: [
    { "value": "day", "label": "Day" },
    { "value": "week", "label": "Week" },
    { "value": "month", "label": "Month" },
    { "value": "year", "label": "Year" },
  ],
  defaultValue: ["month"],
});
</script>

<div class="mx-auto flex w-full max-w-md justify-center">
  <div class="inline-flex overflow-hidden border rounded-lg"
    {...machine.getRootProps()}>
    <template for={machine.getItems()} as={row} key={row.value}>
      <button
        class="bare border-r px-4 py-2 transition-all last:border-r-0 hover:bg-surface"
        {...machine.getItemProps(row)}
      >{row.label}</button>
    </template>
  </div>
</div>

<style>
[data-part="item"][data-state="on"] {
  @apply bg-surface-raised;
}

[data-part="item"][data-state="off"] {
  @apply text-muted;
}
</style>
